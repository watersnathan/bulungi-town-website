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

type RGB = [number, number, number]
const PAGE_W = 595
const PAGE_H = 842
const INK: RGB = [28, 68, 140]
const BLUE: RGB = [44, 100, 204]
const CYAN: RGB = [68, 180, 228]
const YELLOW: RGB = [250, 206, 23]
const TEXT: RGB = [42, 58, 82]
const MUTED: RGB = [101, 119, 145]
const PALE: RGB = [242, 248, 255]
const LINE: RGB = [215, 228, 243]
const WHITE: RGB = [255, 255, 255]

function clean(value: string) {
  return value.normalize('NFKD').replace(/[^\x20-\x7e]/g, ' ').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function wrap(value: string, maxChars: number) {
  const words = clean(value).split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    // Split an unusually long token instead of allowing it to run off the page.
    if (word.length > maxChars) {
      if (line) lines.push(line)
      line = ''
      for (let index = 0; index < word.length; index += maxChars) lines.push(word.slice(index, index + maxChars))
      continue
    }
    if (line && `${line} ${word}`.length > maxChars) {
      lines.push(line)
      line = word
    } else line = line ? `${line} ${word}` : word
  }
  if (line) lines.push(line)
  return lines.length ? lines : ['-']
}

function color(rgb: RGB, stroke = false) {
  const values = rgb.map((part) => (part / 255).toFixed(3)).join(' ')
  return `${values} ${stroke ? 'RG' : 'rg'}`
}

function planLayout(plan: VisitPlanPdfData, fontSize: number) {
  const leading = fontSize + 2.5
  const gameChars = Math.floor(235 / (fontSize * 0.5))
  const foodChars = Math.floor(235 / (fontSize * 0.5))
  const noteChars = Math.floor(505 / (fontSize * 0.5))
  const gameRows = [
    ...wrap(`Arcade games: ${plan.arcadeGuests} guest(s)`, gameChars),
    ...wrap(`Soft play: ${plan.softPlayChildren} child(ren)`, gameChars),
    ...(plan.activities.length
      ? plan.activities.flatMap((activity) => wrap(`Interest: ${activity}`, gameChars))
      : wrap('Activity interests: not specified', gameChars)),
  ]
  const foodRows = plan.restaurantItems.length
    ? plan.restaurantItems.flatMap((item) => wrap(`${item.quantity} x ${item.name} - ${item.category}`, foodChars))
    : wrap('No restaurant selections supplied', foodChars)
  const noteRows = wrap(plan.customerNote || 'No additional requirements supplied.', noteChars)
  const cardHeight = (rows: number) => 31 + rows * leading + 14
  const cardsHeight = Math.max(138, cardHeight(gameRows.length), cardHeight(foodRows.length))
  const notesHeight = Math.max(85, 30 + noteRows.length * leading + 14)
  const nextStepsHeight = 128
  // Space from the booking summary to the fixed confirmation footer.
  const needed = 25 + 10 + 67 + 13 + cardsHeight + 13 + notesHeight + 12 + nextStepsHeight + 47
  return { leading, gameRows, foodRows, noteRows, cardsHeight, notesHeight, nextStepsHeight, needed }
}

export function planPdfBytes(plan: VisitPlanPdfData) {
  // Fit every submitted field on a single A4 page. Typical plans use 8-9 pt text;
  // the size only tightens for unusually long notes or unusually many selections.
  let fontSize = 8.8
  let layout = planLayout(plan, fontSize)
  while (layout.needed > 672 && fontSize > 5.2) {
    fontSize = Math.max(5.2, fontSize - 0.2)
    layout = planLayout(plan, fontSize)
  }
  const { leading, gameRows, foodRows, noteRows, cardsHeight, notesHeight, nextStepsHeight } = layout
  const commands: string[] = []
  const rect = (x: number, y: number, width: number, height: number, fill: RGB, stroke?: RGB) => {
    commands.push('q', color(fill), `${x} ${y} ${width} ${height} re f`)
    if (stroke) commands.push(color(stroke, true), '0.8 w', `${x} ${y} ${width} ${height} re S`)
    commands.push('Q')
  }
  const line = (x1: number, y1: number, x2: number, y2: number, stroke: RGB, width = 0.7) => {
    commands.push('q', color(stroke, true), `${width} w`, `${x1} ${y1} m ${x2} ${y2} l S`, 'Q')
  }
  const text = (x: number, y: number, value: string, size: number, fill: RGB, bold = false) => {
    commands.push('BT', color(fill), `/${bold ? 'F2' : 'F1'} ${size.toFixed(1)} Tf 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${clean(value)}) Tj`, 'ET')
  }
  const panel = (x: number, top: number, width: number, height: number, title: string, accent: RGB) => {
    rect(x, top - height, width, height, WHITE, LINE)
    rect(x, top - 27, width, 27, PALE)
    rect(x, top - 27, 3, 27, accent)
    text(x + 12, top - 18, title.toUpperCase(), 9, INK, true)
  }
  const row = (x: number, y: number, value: string, size: number) => {
    text(x, y, value, size, TEXT)
  }

  // Branded masthead in Bulungi Town's official blue/cyan/yellow palette.
  rect(0, 0, PAGE_W, PAGE_H, WHITE)
  rect(0, PAGE_H - 7, PAGE_W, 7, YELLOW)
  rect(0, PAGE_H - 99, PAGE_W, 92, INK)
  rect(0, PAGE_H - 99, PAGE_W, 3, CYAN)
  text(42, 805, 'BULUNGI TOWN', 22, WHITE, true)
  text(43, 787, 'PLAY, LAUGH, AND ENJOY!', 8.5, [210, 229, 249], true)
  text(43, 766, 'YK Lugogo Mall  |  2nd Floor, Eastern Wing  |  Kampala, Uganda', 8, WHITE)
  rect(420, 778, 133, 38, BLUE)
  text(433, 801, 'VISIT PLAN', 8, [216, 237, 252], true)
  text(433, 785, 'BOOKING ENQUIRY', 10, WHITE, true)

  // Reference, status, and requested date.
  text(42, 720, 'PLAN REFERENCE', 7.2, MUTED, true)
  text(42, 703, plan.reference, 12, INK, true)
  const status = `${plan.status.toUpperCase()} - NOT CONFIRMED`
  rect(354, 695, 199, 25, [255, 249, 220])
  rect(354, 695, 3, 25, YELLOW)
  text(365, 705, status, 8, INK, true)
  text(42, 683, `Requested visit date: ${plan.visitDate || 'Not specified'}`, 8.2, TEXT)

  // Customer details in two compact columns.
  const customerTop = 668
  panel(42, customerTop, 511, 67, 'Customer details', CYAN)
  const small = Math.max(6.2, fontSize - 0.2)
  text(55, 632, 'NAME', 6.3, MUTED, true)
  text(55, 619, plan.customerName || 'Not supplied', small, TEXT, true)
  text(305, 632, 'EMAIL', 6.3, MUTED, true)
  text(305, 619, plan.customerEmail || 'Not supplied', small, TEXT)
  text(55, 609, `TELEPHONE: ${plan.customerPhone || 'Not supplied'}`, small, TEXT)

  // Separate games/play and restaurant panels for a clear management handoff.
  const cardsTop = 588
  const halfWidth = 250
  const rightX = 303
  panel(42, cardsTop, halfWidth, cardsHeight, 'Games & play', BLUE)
  panel(rightX, cardsTop, halfWidth, cardsHeight, 'Restaurant', CYAN)
  let y = cardsTop - 43
  for (const value of gameRows) { row(54, y, value, fontSize); y -= leading }
  y = cardsTop - 43
  for (const value of foodRows) { row(rightX + 12, y, value, fontSize); y -= leading }

  // Full-width notes box wraps rather than truncating long customer requirements.
  const notesTop = cardsTop - cardsHeight - 13
  panel(42, notesTop, 511, notesHeight, 'Additional requirements', YELLOW)
  y = notesTop - 43
  for (const value of noteRows) { row(54, y, value, fontSize); y -= leading }

  // A simple, reassuring three-step explanation makes this a useful customer document.
  const stepsTop = notesTop - notesHeight - 12
  panel(42, stepsTop, 511, nextStepsHeight, 'What happens next', BLUE)
  const stepFont = Math.max(6.1, fontSize - 0.5)
  text(55, stepsTop - 45, '01', 8, BLUE, true)
  text(82, stepsTop - 45, 'Your request is received as pending; no date is booked yet.', stepFont, TEXT)
  text(55, stepsTop - 68, '02', 8, BLUE, true)
  text(82, stepsTop - 68, 'The team reviews availability, current prices and restaurant selections.', stepFont, TEXT)
  text(55, stepsTop - 91, '03', 8, BLUE, true)
  text(82, stepsTop - 91, 'Bulungi Town contacts you to confirm or discuss any changes.', stepFont, TEXT)

  // Confirmation and contact details remain visible at the foot of the single page.
  line(42, 62, 553, 62, LINE, 0.8)
  text(42, 48, 'Prices, availability and all bookings require management confirmation.', 7, INK, true)
  text(42, 34, 'Questions? support@bulungitown.com  |  YK Lugogo Mall, Kampala, Uganda', 6.8, MUTED)

  const stream = commands.join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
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
