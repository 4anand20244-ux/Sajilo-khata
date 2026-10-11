import { expenseApi } from "@/api/expenses";
import { Button } from "@/components/ui/button";
import {
  Building2,
  Droplets,
  MoreHorizontal,
  ScrollText,
  Truck,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import { useState } from "react";

const CATEGORIES = [
  { label: "Rent", icon: Building2 },
  { label: "Electricity", icon: Zap },
  { label: "Water", icon: Droplets },
  { label: "Salary", icon: Users },
  { label: "License & Renewal", icon: ScrollText },
  { label: "Distributor Payment", icon: Truck },
  { label: "Equipment", icon: Wrench },
  { label: "Other", icon: MoreHorizontal },
];

export default function ExpenseForm({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ title: "", amount: "", category: "", note: "", date: "" });
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!form.title || !form.amount) return alert("Fill required fields");
    setLoading(true);
    await expenseApi.create({
      title: form.title,
      amount: Number(form.amount),
      category: form.category,
      note: form.note,
      date: form.date,
    });
    setLoading(false);
    onClose();
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between border-b px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">New Expense</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Add a pharmacy expense record</p>
        </div>
        <button onClick={onClose} className="rounded-lg border p-1 text-muted-foreground hover:text-foreground">✕</button>
      </div>

      {/* Body */}
      <div className="space-y-4 px-5 py-4">
        <Field label="Title">
          <input
            className="input-base"
            placeholder="e.g. Shop rent, NEA bill, DDA renewal…"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount (NPR)">
            <input
              type="number"
              className="input-base"
              placeholder="0"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </Field>
          <Field label="Date">
            <input
              type="date"
              className="input-base"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </Field>
        </div>

        <Field label="Category">
          <div className="flex flex-wrap gap-2 pt-1">
            {CATEGORIES.map(({ label, icon: Icon }) => {
              const isActive = form.category === label;
              return (
                <button
                  key={label}
                  onClick={() => setForm({ ...form, category: label })}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    isActive
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              );
            })}
          </div>
        </Field>

        <Field label="Note (optional)">
          <textarea
            className="input-base resize-none"
            rows={2}
            placeholder="Any extra details…"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
        </Field>
      </div>

      {/* Footer */}
      <div className="flex gap-2 border-t px-5 py-4">
        <Button variant="outline" onClick={onClose} className="flex-1">
          Cancel
        </Button>
        <Button
          onClick={submit}
          disabled={loading}
          className="bg-gradient-primary flex-1 text-primary-foreground"
        >
          {loading ? "Saving…" : "Save Expense"}
        </Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}
