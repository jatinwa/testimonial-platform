import { useEffect, useState, useCallback } from "react";
import StarRating from "../components/StarRating.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { LoadingState, EmptyState, ErrorState } from "../components/States.jsx";
import { listTestimonials, moderateTestimonial } from "../api.js";

const TABS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

// What each tab lets you do next — pending needs a decision either way,
// approved/rejected can only be reversed (there's no reason to "approve" an
// already-approved item again).
const ACTIONS = {
  pending: [
    { status: "approved", label: "Approve", className: "bg-emerald-600 hover:bg-emerald-700" },
    { status: "rejected", label: "Reject", className: "bg-zinc-700 hover:bg-zinc-800" },
  ],
  approved: [{ status: "rejected", label: "Reject", className: "bg-zinc-700 hover:bg-zinc-800" }],
  rejected: [{ status: "approved", label: "Approve", className: "bg-emerald-600 hover:bg-emerald-700" }],
};

export default function DashboardPage() {
  const [tab, setTab] = useState("pending");
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | loaded | error
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async (targetTab) => {
    setStatus("loading");
    try {
      const data = await listTestimonials(targetTab);
      setItems(data);
      setStatus("loaded");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    load(tab);
  }, [tab, load]);

  async function handleAction(id, newStatus) {
    setUpdatingId(id);
    try {
      await moderateTestimonial(id, newStatus);
      setItems((prev) => prev.filter((t) => t.id !== id));
    } catch {
      // Simplest honest failure mode for a take-home: leave the row in place
      // and let the moderator retry — a full toast/undo system is overkill here.
      alert("Couldn't update that testimonial. Please try again.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Moderation dashboard</h1>
      <p className="mt-1 text-sm text-zinc-500">Review incoming testimonials before they go live on the wall.</p>

      <div className="mt-6 flex gap-1 rounded-full bg-zinc-100 p-1 text-sm w-fit">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-full px-4 py-1.5 font-medium transition-colors ${
              tab === key ? "bg-white text-brand-700 shadow-sm" : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {status === "loading" && <LoadingState label="Loading submissions…" />}
        {status === "error" && <ErrorState message="Couldn't load submissions." onRetry={() => load(tab)} />}
        {status === "loaded" && items.length === 0 && (
          <EmptyState
            title={`No ${tab} testimonials`}
            description={tab === "pending" ? "New submissions will show up here for review." : undefined}
          />
        )}
        {status === "loaded" && items.length > 0 && (
          <ul className="flex flex-col gap-3">
            {items.map((t) => (
              <li key={t.id} className="rounded-2xl border border-zinc-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-zinc-900">{t.name}</p>
                      {t.company && <p className="text-sm text-zinc-500">· {t.company}</p>}
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="text-xs text-zinc-400">{t.email}</p>
                  </div>
                  <StarRating value={t.rating} />
                </div>

                <p className="mt-3 text-sm text-zinc-700">{t.text}</p>

                <div className="mt-4 flex items-center gap-2">
                  {ACTIONS[tab].map((action) => (
                    <button
                      key={action.status}
                      disabled={updatingId === t.id}
                      onClick={() => handleAction(t.id, action.status)}
                      className={`rounded-full px-4 py-1.5 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${action.className}`}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
