"use client";

import { AlertCircle, Calendar, CheckCircle2, Circle, Eye, Flame, Folder, User } from "lucide-react";
import { daysFromToday, formatDueDate } from "@/lib/date-utils";
import type { ActionItem } from "@/types/tracker";

interface FocusViewProps {
  actionItems: ActionItem[];
  onToggleDone: (id: string) => void;
  onOpenNeedsReview: () => void;
}

export function FocusView({ actionItems, onToggleDone, onOpenNeedsReview }: FocusViewProps) {
  const openItems = actionItems.filter((i) => !i.done);

  const overdue = openItems
    .filter((i) => {
      const diff = daysFromToday(i.dueDate);
      return diff !== null && diff < 0;
    })
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));

  const urgentTodaySoon = openItems
    .filter((i) => {
      const diff = daysFromToday(i.dueDate);
      return diff !== null && diff >= 0 && diff <= 2;
    })
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));

  const highPriorityNoDate = openItems.filter(
    (i) => i.priority === "high" && !overdue.includes(i) && !urgentTodaySoon.includes(i)
  );

  const needsClarification = openItems.filter(
    (i) => (!i.owner || !i.dueDate) && !overdue.includes(i) && !urgentTodaySoon.includes(i)
  );

  if (openItems.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
        <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-800">You&apos;re all caught up.</p>
        <p className="text-xs text-slate-500 mt-1">
          Paste a new client note above to extract tasks and build your next focus list.
        </p>
      </div>
    );
  }

  function renderBucket(
    title: string,
    subtitle: string,
    icon: React.ReactNode,
    items: ActionItem[],
    tone: "rose" | "indigo" | "amber"
  ) {
    if (items.length === 0) return null;
    const badge =
      tone === "rose"
        ? "bg-rose-100 text-rose-700"
        : tone === "amber"
        ? "bg-amber-100 text-amber-800"
        : "bg-indigo-100 text-indigo-700";

    return (
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {icon}
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
              <p className="text-xs text-slate-500">{subtitle}</p>
            </div>
          </div>
          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full tabular-nums ${badge}`}>
            {items.length}
          </span>
        </div>
        <ul className="divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.id} className="px-5 py-3.5 flex items-start gap-3 hover:bg-slate-50/60 transition">
              <button
                type="button"
                onClick={() => onToggleDone(item.id)}
                className="mt-0.5 text-slate-400 hover:text-indigo-600 transition shrink-0"
                aria-label="Mark done"
              >
                <Circle className="w-5 h-5" />
              </button>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900">{item.title}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Folder className="w-3 h-3 text-slate-400" />
                    {item.client}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      item.owner ? "text-slate-600" : "text-amber-700 font-medium"
                    }`}
                  >
                    <User className="w-3 h-3" />
                    {item.owner ?? "Unassigned"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      tone === "rose"
                        ? "text-rose-700 font-medium"
                        : item.dueDate
                        ? "text-slate-600"
                        : "text-amber-700 font-medium"
                    }`}
                  >
                    <Calendar className="w-3 h-3" />
                    {item.dueDate
                      ? formatDueDate(item.dueDate)
                      : item.dueDateNote
                      ? `No date ("${item.dueDateNote}")`
                      : "No due date"}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {renderBucket(
        "Overdue — act first",
        "Past their target date and still open across clients.",
        <AlertCircle className="w-5 h-5 text-rose-600" />,
        overdue,
        "rose"
      )}
      {renderBucket(
        "Due today or within 48 hours",
        "Upcoming commitments you should lock down now.",
        <Calendar className="w-5 h-5 text-indigo-600" />,
        urgentTodaySoon,
        "indigo"
      )}
      {renderBucket(
        "High priority (no immediate date)",
        "Important client work flagged high impact — consider assigning dates.",
        <Flame className="w-5 h-5 text-amber-600" />,
        highPriorityNoDate,
        "amber"
      )}
      {needsClarification.length > 0 && (
        <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Eye className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-amber-950">
                {needsClarification.length} open{" "}
                {needsClarification.length === 1 ? "item is" : "items are"} missing an owner or due date
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                Relay never guesses missing details. Review and assign them before they slip.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenNeedsReview}
            className="px-3.5 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-medium hover:bg-amber-800 transition"
          >
            Review items
          </button>
        </div>
      )}
    </div>
  );
}
