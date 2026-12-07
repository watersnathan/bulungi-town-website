import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.replace(/\D/g, '')
const supabase = url && anonKey ? createClient(url, anonKey) : null
export const backendConfigured = Boolean(supabase)
export type AdminEnquiry = { id: string; kind: string; details: Record<string, unknown>; created_at: string }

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
export async function hasManagerSession() {
  if (!supabase) return false
  const { data } = await supabase.auth.getSession()
  return data.session?.user.app_metadata?.role === 'manager'
}
export async function signOutManager() { if (supabase) await supabase.auth.signOut() }

export async function submitEnquiry(kind: 'contact' | 'party' | 'newsletter', values: Record<string, FormDataEntryValue | string>) {
  if (whatsappNumber && kind !== 'newsletter') {
    const heading = kind === 'party' ? 'Birthday or group enquiry' : 'Website enquiry'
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
  const subject = kind === 'party' ? 'Party / group enquiry' : kind === 'newsletter' ? 'Newsletter sign-up' : 'Website enquiry'
  const body = Object.entries(values).map(([key, value]) => `${key}: ${String(value)}`).join('\n')
  const url = `mailto:support@bulungitown.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  window.location.href = url
  return { ok: true, message: 'Your email app should open with the enquiry ready to send. If it doesn’t, email support@bulungitown.com.' }
}
