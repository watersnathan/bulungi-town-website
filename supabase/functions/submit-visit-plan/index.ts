import { createClient } from 'npm:@supabase/supabase-js@2'
import { bytesToBase64, planPdfBytes, type VisitPlanPdfData } from '../_shared/planPdf.ts'
import { escapeHtml, sendEmail } from '../_shared/email.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: corsHeaders })
const text = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : ''
const count = (value: unknown) => Number.isInteger(Number(value)) ? Math.max(0, Math.min(100, Number(value))) : 0

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ ok: false, message: 'Use POST to submit a visit plan.' }, 405)

  try {
    const body = await request.json()
    const customer = body?.customer ?? {}
    const games = body?.gamesAndPlay ?? {}
    const name = text(customer.name, 100)
    const email = text(customer.email, 180)
    const phone = text(customer.phone, 40)
    const note = text(customer.note, 2000)
    const visitDate = text(customer.visitDate, 10)
    const arcadeGuests = count(games.arcadeGuests)
    const softPlayChildren = count(games.softPlayChildren)
    const activities = Array.isArray(games.activities)
      ? games.activities.filter((item: unknown) => typeof item === 'string' && ['Arcade games', 'Soft play zone', 'Dining experience'].includes(item)).slice(0, 10)
      : []
    const restaurantItems = Array.isArray(body?.restaurantItems)
      ? body.restaurantItems.slice(0, 20).map((item: Record<string, unknown>) => ({
        id: text(item.id, 80), name: text(item.name, 100), category: text(item.category, 60), quantity: count(item.quantity),
      })).filter((item: { name: string; quantity: number }) => item.name && item.quantity > 0)
      : []

    // Hidden anti-spam field. Legitimate visitors leave it blank.
    if (text(customer.companyWebsite, 200)) return json({ ok: false, message: 'The request could not be accepted.' }, 400)
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ ok: false, message: 'Enter your name and a valid email address.' }, 400)
    }
    if (visitDate && !/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) return json({ ok: false, message: 'Choose a valid visit date.' }, 400)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceKey) return json({ ok: false, message: 'Booking storage is not configured yet.' }, 503)

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const reference = `BT-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`
    const { data: inserted, error: insertError } = await admin.from('visit_plans').insert({
      reference,
      visit_date: visitDate || null,
      customer_name: name,
      customer_email: email,
      customer_phone: phone,
      arcade_guests: arcadeGuests,
      soft_play_children: softPlayChildren,
      activities,
      games_and_play: { arcadeGuests, softPlayChildren, activities },
      restaurant_items: restaurantItems,
      customer_note: note,
      status: 'pending',
    }).select('id,reference,created_at').single()
    if (insertError || !inserted) return json({ ok: false, message: 'Your plan could not be saved. Please email support@bulungitown.com.' }, 500)

    const planPdf: VisitPlanPdfData = {
      reference, visitDate, customerName: name, customerEmail: email, customerPhone: phone,
      arcadeGuests, softPlayChildren, activities, restaurantItems, customerNote: note, status: 'pending',
    }
    const pdf = bytesToBase64(planPdfBytes(planPdf))
    const from = Deno.env.get('EMAIL_FROM')
    const bookingsEmail = Deno.env.get('BOOKINGS_EMAIL') || 'support@bulungitown.com'
    let managementEmailSent = false
    let customerEmailSent = false
    let managementEmailStatus = 'not_configured'
    let customerEmailStatus = 'not_configured'

    if (Deno.env.get('RESEND_API_KEY') && from) {
      const managementResult = await sendEmail({
        from, to: [bookingsEmail], reply_to: email,
        subject: `Pending visit plan ${reference}`,
        html: `<h2>New Plan My Visit enquiry</h2><p><strong>${escapeHtml(reference)}</strong> has been saved as pending.</p><p>Customer: ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p><p>Games and play and restaurant selections are separated in the attached plan. No booking or pricing has been confirmed.</p>`,
        attachments: [{ filename: `${reference}-visit-plan.pdf`, content: pdf }],
      })
      managementEmailSent = managementResult.sent
      managementEmailStatus = managementResult.sent ? 'sent' : 'failed'

      if (managementResult.sent) {
        const customerResult = await sendEmail({
          from, to: [email],
          subject: `We received your Bulungi Town visit plan (${reference})`,
          html: `<h2>Thanks for your visit plan</h2><p>Hello ${escapeHtml(name)}, we received your request <strong>${escapeHtml(reference)}</strong>. It is pending management review; your visit is not booked yet.</p><p>The team will follow up to confirm current prices, availability and your restaurant selections.</p>`,
          attachments: [{ filename: `${reference}-visit-plan.pdf`, content: pdf }],
        })
        customerEmailSent = customerResult.sent
        customerEmailStatus = customerResult.sent ? 'sent' : 'failed'
      }
    }

    await admin.from('visit_plans').update({ management_email_status: managementEmailStatus, customer_email_status: customerEmailStatus }).eq('id', inserted.id)
    const message = managementEmailSent
      ? `Your plan ${reference} was sent to the team and is pending confirmation. We also emailed you a copy.`
      : `Your plan ${reference} is saved as pending, but email delivery is not configured or did not complete. Please email support@bulungitown.com and include your reference.`
    return json({ ok: true, reference, status: 'pending', managementEmailSent, customerEmailSent, message })
  } catch {
    return json({ ok: false, message: 'We could not process your visit plan. Please email support@bulungitown.com.' }, 500)
  }
})
