import {
  activateLicense,
  downloadBackup,
  getLicenseStatus,
  restoreBackup,
  type LicenseStatus,
} from "@/api/license"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { getRoleFromToken } from "@/utils/auth"
import { BadgeCheck, Copy, DatabaseBackup, KeyRound, Upload } from "lucide-react"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"

export default function LicensePage() {
  const [status, setStatus] = useState<LicenseStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [key, setKey] = useState("")
  const [activating, setActivating] = useState(false)
  const [restoreFile, setRestoreFile] = useState<File | null>(null)
  const [restoring, setRestoring] = useState(false)
  const isOwner = getRoleFromToken() === "owner"

  const load = async () => {
    try {
      const res = await getLicenseStatus()
      setStatus(res.data.data ?? res.data)
    } catch {
      toast.error("Could not reach the local server")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const copyMachineId = async () => {
    if (!status) return
    try {
      await navigator.clipboard.writeText(status.machineId)
      toast.success("Machine ID copied — send it to your seller")
    } catch {
      toast.error("Copy failed — write it down manually")
    }
  }

  const handleActivate = async () => {
    if (!key.trim()) {
      toast.error("Paste your license key first")
      return
    }
    setActivating(true)
    try {
      const res = await activateLicense(key.trim())
      toast.success(res.data.data?.message ?? "Activated — lifetime license")
      setKey("")
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Activation failed")
    } finally {
      setActivating(false)
    }
  }

  const handleBackup = async () => {
    try {
      const res = await downloadBackup()
      const blob = new Blob([res.data], { type: "application/x-sqlite3" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `sajilo-pharmacy-backup-${new Date().toISOString().split("T")[0]}.db`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 30_000)
      toast.success("Backup downloaded — keep it on a pen drive")
    } catch {
      toast.error("Backup failed")
    }
  }

  const handleRestore = async () => {
    if (!restoreFile) {
      toast.error("Choose a backup file first")
      return
    }
    if (!window.confirm("Replace ALL current data with this backup? The app will restart automatically.")) return
    setRestoring(true)
    try {
      await restoreBackup(restoreFile)
      if (window.pharmacy?.isDesktop) {
        toast.success("Backup restored — restarting Sajilo Pharmacy…", { duration: 3000 })
        // Desktop: relaunch so the swapped SQLite file is picked up.
        setTimeout(() => window.pharmacy!.restart(), 1200)
      } else {
        toast.success("Backup restored — please close and reopen the app", { duration: 6000 })
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Restore failed")
    } finally {
      setRestoring(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-6">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <div>
        <h1 className="font-display flex items-center gap-2 text-2xl font-bold">
          <KeyRound className="h-6 w-6 text-primary" />
          License & Backup
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          One-time purchase · lifetime use · works fully offline
        </p>
      </div>

      {/* License status */}
      <Card className={status?.activated ? "border-success/40" : ""}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            {status?.activated ? (
              <>
                <BadgeCheck className="h-5 w-5 text-success" />
                Lifetime license active
              </>
            ) : status?.trialExpired ? (
              <>Trial ended — activation required</>
            ) : (
              <>Free trial — {status?.trialDaysLeft} day(s) left</>
            )}
          </CardTitle>
          {!status?.activated && !status?.trialExpired && (
            <CardDescription>
              Everything works during the trial. Activate anytime with your
              lifetime key — no data is lost.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>This computer's Machine ID</Label>
            <div className="flex gap-2">
              <Input value={status?.machineId ?? ""} readOnly className="font-mono text-xs" />
              <Button variant="outline" size="icon" onClick={copyMachineId} title="Copy">
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Send this ID to your seller once — they will make a key locked to this computer.
            </p>
          </div>

          {!status?.activated && (
            <div className="space-y-1.5">
              <Label>Paste lifetime license key</Label>
              <textarea
                className="input-base min-h-20 font-mono text-xs"
                placeholder="xxxx.xxxx.xxxx…"
                value={key}
                onChange={(e) => setKey(e.target.value)}
              />
              <Button className="bg-gradient-primary w-full text-primary-foreground" onClick={handleActivate} disabled={activating}>
                {activating ? "Verifying…" : "Activate lifetime license"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Backup */}
      {isOwner && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <DatabaseBackup className="h-5 w-5 text-primary" />
              Backup & restore
            </CardTitle>
            <CardDescription>
              Your data lives on this computer. Download a backup regularly to a pen drive.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button variant="outline" className="w-full" onClick={handleBackup}>
              Download backup (today's data)
            </Button>
            <div className="space-y-1.5">
              <Label>Restore from backup file</Label>
              <div className="flex gap-2">
                <Input
                  type="file"
                  accept=".db"
                  onChange={(e) => setRestoreFile(e.target.files?.[0] ?? null)}
                />
                <Button variant="outline" onClick={handleRestore} disabled={restoring || !restoreFile}>
                  <Upload className="mr-2 h-4 w-4" />
                  {restoring ? "…" : "Restore"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Restoring replaces all current data. Close and reopen the app afterwards.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
