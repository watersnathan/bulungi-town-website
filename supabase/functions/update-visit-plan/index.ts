import { createClient } from 'npm:@supabase/supabase-js@2'
import { escapeHtml, sendEmail } from '../_shared/email.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: corsHeaders })
const allowed = ['pending', 'needs_info', 'confirmed', 'declined']

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ ok: false, message: 'Use POST to update a visit plan.' }, 405)
  try {
    const authorization = request.headers.get('Authorization') || ''
    const token = authorization.replace(/^Bearer\s+/i, '')
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceKey || !token) return json({ ok: false, message: 'Management authentication is required.' }, 401)

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: authData, error: authError } = await admin.auth.getUser(token)
    if (authError || authData.user?.app_metadata?.role !== 'manager') return json({ ok: false, message: 'Manager access is required.' }, 403)

    const body = await request.json()
    const id = typeof body?.id === 'string' ? body.id : ''
    const status = typeof body?.status === 'string' ? body.status : ''
    const managerNote = typeof body?.managerNote === 'string' ? body.managerNote.trim().slice(0, 2000) : ''
    if (!id || !allowed.includes(status)) return json({ ok: false, message: 'Choose a valid booking status.' }, 400)

    const { data: plan, error } = await admin.from('visit_plans').update({ status, manager_note: managerNote, updated_at: new Date().toISOString() })
      .eq('id', id).select('id,reference,customer_name,customer_email,status').single()
    if (error || !plan) return json({ ok: false, message: 'The visit plan could not be updated.' }, 500)

    const from = Deno.env.get('EMAIL_FROM')
    let customerEmailSent = false
    if (from && Deno.env.get('RESEND_API_KEY')) {
      const labels: Record<string, string> = { pending: 'pending review', needs_info: 'waiting for more information', confirmed: 'confirmed by management', declined: 'unable to be accepted' }
      const noteHtml = managerNote ? `<p><strong>Message from the Bulungi Town team:</strong><br>${escapeHtml(managerNote).replace(/\n/g, '<br>')}</p>` : ''
      const result = await sendEmail({
        from, to: [plan.customer_email],
        subject: `Update for your Bulungi Town plan ${plan.reference}`,
        html: `<h2>Update on your visit plan</h2><p>Hello ${escapeHtml(plan.customer_name)}, your plan <strong>${escapeHtml(plan.reference)}</strong> is now ${labels[status]}.</p>${noteHtml}<p>Contact <a href="mailto:support@bulungitown.com">support@bulungitown.com</a> if you have questions.</p>`,
      })
      customerEmailSent = result.sent
      await admin.from('visit_plans').update({ customer_email_status: result.sent ? 'sent' : 'failed' }).eq('id', id)
    }
    return json({ ok: true, customerEmailSent, message: customerEmailSent ? 'Status updated and the customer was emailed.' : 'Status updated. Customer email is not configured or did not send.' })
  } catch {
    return json({ ok: false, message: 'The visit plan could not be updated.' }, 500)
  }
})
