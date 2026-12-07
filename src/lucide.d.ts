declare module 'lucide-react' {
  import type { ComponentType, SVGProps } from 'react'
  type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: string | number; absoluteStrokeWidth?: boolean }>
  export const ArrowDown: Icon
  export const ArrowDownRight: Icon
  export const ArrowRight: Icon
  export const ArrowUpRight: Icon
  export const CalendarDays: Icon
  export const Check: Icon
  export const Clock3: Icon
  export const Gamepad2: Icon
  export const MapPin: Icon
  export const Menu: Icon
  export const Play: Icon
  export const Plus: Icon
  export const Sparkles: Icon
  export const Ticket: Icon
  export const Utensils: Icon
  export const X: Icon
}
