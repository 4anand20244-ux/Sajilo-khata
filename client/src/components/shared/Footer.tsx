import { PharmacyMark } from "./PharmacyMark"

export default function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
        <div className="flex items-center gap-2">
          <PharmacyMark size="sm" />

          <span className="font-semibold text-foreground">Sajilo Pharmacy</span>
        </div>

        <div>© 2026 Sajilo Pharmacy. All rights reserved.</div>
      </div>
    </footer>
  )
}
