import { getCustomers } from "@/api/billing"
import {
  createPrescription,
  deletePrescription,
  getPrescriptions,
  setPrescriptionStatus,
} from "@/api/prescriptions"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate } from "@/lib/format"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FileText, Plus, Trash2, X } from "lucide-react"
import { useState } from "react"
import toast from "react-hot-toast"

export default function PrescriptionsPage() {
  const queryClient = useQueryClient()
  const limit = 10
  const [addOpen, setAddOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const { data, isLoading } = useQuery({
    queryKey: ["prescriptions", statusFilter, page],
    queryFn: async () => {
      const res = await getPrescriptions({
        status: statusFilter || undefined,
        page,
        limit,
      })
      setTotalPages(res.data.meta?.totalPages ?? 1)
      setTotal(res.data.meta?.total ?? 0)
      return res.data.data ?? []
    },
  })
  const list = data ?? []

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["prescriptions"] })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      setPrescriptionStatus(id, status),
    onSuccess: () => {
      invalidate()
      toast.success("Prescription updated")
    },
    onError: () => toast.error("Failed to update"),
  })

  const deleteMutation = useMutation({
    mutationFn: deletePrescription,
    onSuccess: () => {
      invalidate()
      toast.success("Prescription deleted")
    },
    onError: () => toast.error("Failed to delete"),
  })

  const handleDelete = (id: number) => {
    if (!window.confirm("Delete this prescription record?")) return
    deleteMutation.mutate(id)
  }

  return (
    <div className="flex flex-col gap-1 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display flex items-center gap-2 text-2xl font-bold">
            <FileText className="h-6 w-6 text-primary" />
            Prescriptions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {total} records · Rx sales require a valid prescription (DDA rule)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="archived">Archived</option>
          </select>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add prescription
          </Button>
        </div>
      </div>

      <Card className="mt-5">
        <CardContent className="p-5">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Valid till</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Added</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}>
                      <Skeleton className="h-8 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : list.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No prescriptions yet. Upload one to dispense Rx medicines.
                  </TableCell>
                </TableRow>
              ) : (
                list.map((rx: any) => (
                  <TableRow key={rx.id}>
                    <TableCell className="font-medium">
                      {rx.customer?.name ?? "Walk-in"}
                      {rx.imageUrl && (
                        <a
                          href={rx.imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-2 text-xs text-primary underline"
                        >
                          View scan
                        </a>
                      )}
                    </TableCell>
                    <TableCell>{rx.doctorName ?? "—"}</TableCell>
                    <TableCell>
                      {rx.validTill ? formatDate(rx.validTill) : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          rx.status === "active" ? "outline" : "secondary"
                        }
                      >
                        {rx.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {rx.createdAt ? formatDate(rx.createdAt) : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-center gap-1">
                        {rx.status === "active" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              statusMutation.mutate({
                                id: rx.id,
                                status: "archived",
                              })
                            }
                          >
                            Archive
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              statusMutation.mutate({
                                id: rx.id,
                                status: "active",
                              })
                            }
                          >
                            Activate
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500"
                          onClick={() => handleDelete(rx.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <PaginationBar page={page} totalPages={totalPages} onChange={setPage} />
        </CardContent>
      </Card>

      {addOpen && (
        <AddPrescriptionDialog
          onClose={() => setAddOpen(false)}
          onDone={() => {
            setAddOpen(false)
            invalidate()
          }}
        />
      )}
    </div>
  )
}

function AddPrescriptionDialog({
  onClose,
  onDone,
}: {
  onClose: () => void
  onDone: () => void
}) {
  const [customerId, setCustomerId] = useState("")
  const [doctorName, setDoctorName] = useState("")
  const [validTill, setValidTill] = useState("")
  const [note, setNote] = useState("")
  const [image, setImage] = useState<File | null>(null)
  const [search, setSearch] = useState("")
  const [saving, setSaving] = useState(false)

  const { data } = useQuery({
    queryKey: ["customers-for-rx", search],
    queryFn: async () => {
      const res = await getCustomers({ search: search || undefined, limit: 50 })
      return res.data.data ?? res.data ?? []
    },
  })
  const customers = data ?? []

  const submit = async () => {
    setSaving(true)
    try {
      await createPrescription(
        {
          customerId: customerId ? Number(customerId) : undefined,
          doctorName: doctorName || undefined,
          validTill: validTill || undefined,
          note: note || undefined,
        },
        image || undefined
      )
      toast.success("Prescription saved")
      onDone()
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Failed to save")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-background p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Add prescription</h2>
          <button onClick={onClose}>
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Search patient</Label>
            <Input
              placeholder="Type name or phone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Patient (optional)</Label>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              <option value="">Walk-in (no patient)</option>
              {customers.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.phone ? `· ${c.phone}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Doctor name</Label>
              <Input
                placeholder="Dr. …"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Valid till</Label>
              <Input
                type="date"
                value={validTill}
                onChange={(e) => setValidTill(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Prescription photo / scan</Label>
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Note</Label>
            <Input
              placeholder="e.g. Monthly refill — diabetes"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={submit} disabled={saving}>
              {saving ? "Saving…" : "Save prescription"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
