import { Cross } from "lucide-react"

const SIZES = {
  sm: "h-8 w-8 rounded-lg",
  md: "h-10 w-10 rounded-2xl",
  lg: "h-12 w-12 rounded-2xl",
} as const

const ICON_SIZES = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
} as const

export function PharmacyMark({ size = "md" }: { size?: keyof typeof SIZES }) {
  return (
    <div
      className={`bg-gradient-primary shadow-glow flex items-center justify-center text-primary-foreground ${SIZES[size]}`}
    >
      <Cross className={ICON_SIZES[size]} strokeWidth={3} />
    </div>
  )
}
