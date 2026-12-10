export type VisitPlanPdfData = {
  reference: string
  visitDate: string
  customerName: string
  customerEmail: string
  customerPhone: string
  arcadeGuests: number
  softPlayChildren: number
  activities: string[]
  restaurantItems: Array<{ name: string; category: string; quantity: number }>
  customerNote: string
  status: string
}

function clean(value: string) {
  return value.normalize('NFKD').replace(/[^\x20-\x7e]/g, ' ').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function wrapped(value: string, width = 82) {
  const words = value.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    if (line && `${line} ${word}`.length > width) {
      lines.push(line)
      line = word
    } else line = line ? `${line} ${word}` : word
  }
  if (line) lines.push(line)
  return lines
}

export function planPdfBytes(plan: VisitPlanPdfData) {
  const lines = [
    { text: 'BULUNGI TOWN | PLAN MY VISIT', size: 18 },
    { text: `Booking enquiry ${plan.reference}`, size: 12 },
    { text: `Status: ${plan.status.toUpperCase()} - not yet confirmed`, size: 11 },
    { text: `Requested visit date: ${plan.visitDate || 'Not specified'}`, size: 10 },
    { text: '', size: 10 },
    { text: 'CUSTOMER', size: 12 },
    { text: `Name: ${plan.customerName}`, size: 10 },
    { text: `Email: ${plan.customerEmail}`, size: 10 },
    { text: `Telephone: ${plan.customerPhone || 'Not supplied'}`, size: 10 },
    { text: '', size: 10 },
    { text: 'GAMES & PLAY', size: 12 },
    { text: `Arcade games: ${plan.arcadeGuests} guest(s)`, size: 10 },
    { text: `Soft play: ${plan.softPlayChildren} child(ren)`, size: 10 },
    ...plan.activities.map((activity) => ({ text: `Activity interest: ${activity}`, size: 10 })),
    { text: '', size: 10 },
    { text: 'RESTAURANT', size: 12 },
    ...(plan.restaurantItems.length
      ? plan.restaurantItems.map((item) => ({ text: `${item.category}: ${item.name} x ${item.quantity}`, size: 10 }))
      : [{ text: 'No restaurant items selected.', size: 10 }]),
    { text: '', size: 10 },
    { text: 'CUSTOMER NOTES', size: 12 },
    ...wrapped(plan.customerNote || 'No additional requirements supplied.').map((text) => ({ text, size: 10 })),
    { text: '', size: 10 },
    { text: 'Prices, availability and all bookings require management confirmation.', size: 10 },
  ]
  const commands: string[] = []
  let y = 790
  for (const line of lines) {
    if (y < 48) break
    if (line.text) commands.push(`/F1 ${line.size} Tf 1 0 0 1 52 ${y} Tm (${clean(line.text)}) Tj`)
    y -= line.size >= 16 ? 30 : line.size >= 12 ? 24 : 18
  }
  const stream = `BT\n${commands.join('\n')}\nET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`,
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  objects.forEach((object, index) => {
    offsets.push(pdf.length)
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const xrefOffset = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  return new TextEncoder().encode(pdf)
}

export function bytesToBase64(bytes: Uint8Array) {
  let binary = ''
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000))
  }
  return btoa(binary)
}
