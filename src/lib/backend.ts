import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.replace(/\D/g, '')
const supabase = url && anonKey ? createClient(url, anonKey) : null
export const backendConfigured = Boolean(supabase)
export type AdminEnquiry = { id: string; kind: string; details: Record<string, unknown>; created_at: string }
export type VisitPlanStatus = 'pending' | 'needs_info' | 'confirmed' | 'declined'
export type AdminVisitPlan = {
  id: string
  reference: string
  created_at: string
  updated_at: string
  visit_date: string | null
  customer_name: string
  customer_email: string
  customer_phone: string
  arcade_guests: number
  soft_play_children: number
  activities: string[]
  games_and_play: { arcadeGuests: number; softPlayChildren: number; activities: string[] }
  restaurant_items: Array<{ id: string; name: string; category: string; quantity: number }>
  customer_note: string
  status: VisitPlanStatus
  manager_note: string
  management_email_status: string
  customer_email_status: string
}

export async function signInManager(email: string, password: string) {
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { ok: false, message: 'Sign-in failed. Check your details or ask the project administrator.' }
  if (data.user.app_metadata?.role !== 'manager') {
    await supabase.auth.signOut()
    return { ok: false, message: 'This account does not have the manager role.' }
  }
  return { ok: true, message: 'Signed in.' }
}

export async function getAdminEnquiries() {
  if (!supabase) return { rows: [] as AdminEnquiry[], message: 'Supabase is not configured.' }
  const { data, error } = await supabase.from('enquiries').select('id,kind,details,created_at').order('created_at', { ascending: false }).limit(100)
  return error ? { rows: [] as AdminEnquiry[], message: 'Could not load enquiries. Confirm manager access and database policies.' } : { rows: (data || []) as AdminEnquiry[], message: '' }
}

export async function getAdminVisitPlans() {
  if (!supabase) return { rows: [] as AdminVisitPlan[], message: 'Supabase is not configured.' }
  const { data, error } = await supabase.from('visit_plans').select('*').order('created_at', { ascending: false }).limit(200)
  return error
    ? { rows: [] as AdminVisitPlan[], message: 'Could not load booking enquiries. Apply the visit-plans database setup and confirm manager access.' }
    : { rows: (data || []) as AdminVisitPlan[], message: '' }
}

export async function submitVisitPlan(values: Record<string, unknown>) {
  if (!supabase) return { ok: false, message: 'Live booking storage is not configured. This request was not sent.' }
  const { data, error } = await supabase.functions.invoke('submit-visit-plan', { body: values })
  if (error) return { ok: false, message: error.message || 'We couldn’t save your plan. Please email support@bulungitown.com.' }
  return data as { ok: boolean; reference?: string; message: string; managementEmailSent?: boolean; customerEmailSent?: boolean }
}

export async function updateVisitPlan(id: string, status: VisitPlanStatus, managerNote: string) {
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' }
  const { data, error } = await supabase.functions.invoke('update-visit-plan', { body: { id, status, managerNote } })
  if (error) return { ok: false, message: error.message || 'The booking status could not be updated.' }
  return data as { ok: boolean; message: string; customerEmailSent?: boolean }
}
export async function hasManagerSession() {
  if (!supabase) return false
  const { data } = await supabase.auth.getSession()
  return data.session?.user.app_metadata?.role === 'manager'
}
export async function signOutManager() { if (supabase) await supabase.auth.signOut() }

export async function submitEnquiry(kind: 'contact' | 'party' | 'visit' | 'newsletter', values: Record<string, FormDataEntryValue | string>) {
  if (whatsappNumber && kind !== 'newsletter') {
    const heading = kind === 'party' ? 'Birthday or group enquiry' : kind === 'visit' ? 'Plan My Visit enquiry' : 'Website enquiry'
    const body = Object.entries(values).map(([key, value]) => `${key}: ${String(value)}`).join('\n')
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hello Bulungi Town,\n\n${heading}\n\n${body}\n\nI understand this is an enquiry and any booking is subject to management confirmation.`)}`
    // Open a draft only. The visitor reviews it and taps Send in WhatsApp.
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer')
    return { ok: true, message: 'Your message is ready in WhatsApp. Review it and tap Send there.', whatsappUrl }
  }
  if (supabase) {
    const { error } = await supabase.from('enquiries').insert({ kind, details: values })
    if (error) return { ok: false, message: 'We couldn’t send that just now. Please email support@bulungitown.com.' }
    return { ok: true, message: kind === 'newsletter' ? 'Thanks for joining the list!' : 'Thanks! Your enquiry has been sent to the team. This is a request only; arrangements need management confirmation.' }
  }
  // No backend is configured in this proposal. Use the visitor's mail app as a transparent fallback.
  const subject = kind === 'party' ? 'Party / group enquiry' : kind === 'visit' ? 'Plan My Visit enquiry' : kind === 'newsletter' ? 'Newsletter sign-up' : 'Website enquiry'
  const body = Object.entries(values).map(([key, value]) => `${key}: ${String(value)}`).join('\n')
  const url = `mailto:support@bulungitown.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  window.location.href = url
  return { ok: true, message: 'Your email app should open with the enquiry ready to send. If it doesn’t, email support@bulungitown.com.' }
}
