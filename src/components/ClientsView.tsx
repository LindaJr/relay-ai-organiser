"use client";

import { AlertTriangle, ArrowRight, CheckCircle2, FolderKanban } from "lucide-react";
import { isOverdue } from "@/lib/date-utils";
import type { ActionItem, NoteRecord } from "@/types/tracker";

interface ClientsViewProps {
  notes: NoteRecord[];
  actionItems: ActionItem[];
  onOpenClient: (clientName: string) => void;
}

export function ClientsView({ notes, actionItems, onOpenClient }: ClientsViewProps) {
  const clientNames = Array.from(
    new Set([...notes.map((n) => n.client), ...actionItems.map((i) => i.client)])
  ).sort((a, b) => a.localeCompare(b));

  if (clientNames.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center">
        <FolderKanban className="w-8 h-8 text-slate-300 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-700">No client projects yet.</p>
        <p className="text-xs text-slate-500 mt-1">
          Extract a note or load the demo workspace to see projects grouped by client.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {clientNames.map((client) => {
        const items = actionItems.filter((i) => i.client === client);
        const clientNotes = notes
          .filter((n) => n.client === client)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        const latestNote = clientNotes[0];

        const total = items.length;
        const done = items.filter((i) => i.done).length;
        const open = total - done;
        const overdue = items.filter((i) => isOverdue(i.dueDate, i.done)).length;
        const review = items.filter((i) => !i.done && i.confidence === "needs-review").length;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;

        return (
          <div
            key={client}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow hover:border-indigo-200 transition flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">{client}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {clientNotes.length} {clientNotes.length === 1 ? "note" : "notes"} · {open} open
                </p>
              </div>
              {overdue > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                  {overdue} overdue
                </span>
              )}
            </div>

            {/* Progress */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {done} of {total} done
                </span>
                <span className="font-medium text-slate-700 tabular-nums">{pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            {/* Latest note summary */}
            {latestNote && (
              <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 bg-slate-50 rounded-lg p-3 border border-slate-100">
                {latestNote.summary}
              </p>
            )}

            {/* Risk callout */}
            {latestNote?.riskFlag && (
              <div className="flex items-start gap-1.5 text-xs text-amber-800 bg-amber-50 rounded-lg px-2.5 py-2 border border-amber-200/80">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span className="line-clamp-2">{latestNote.riskFlag}</span>
              </div>
            )}

            <div className="mt-auto pt-1 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                {review > 0 ? `${review} need review` : "All items clear"}
              </span>
              <button
                type="button"
                onClick={() => onOpenClient(client)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                View tasks
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
