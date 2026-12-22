"use client";

import { AlertCircle, CalendarClock, CheckCircle2, Eye } from "lucide-react";

interface StatsBarProps {
  overdueCount: number;
  dueSoonCount: number;
  needsReviewCount: number;
  doneCount: number;
  totalCount: number;
  onQuickFilter: (filter: "overdue" | "due-soon" | "needs-review" | "done") => void;
}

export function StatsBar({
  overdueCount,
  dueSoonCount,
  needsReviewCount,
  doneCount,
  totalCount,
  onQuickFilter,
}: StatsBarProps) {
  const cards = [
    {
      key: "overdue" as const,
      label: "Overdue",
      value: overdueCount,
      sub: overdueCount === 1 ? "Needs attention" : "Past due date",
      icon: AlertCircle,
      accent: overdueCount > 0 ? "text-rose-600 bg-rose-50" : "text-slate-500 bg-slate-100",
      border: overdueCount > 0 ? "hover:border-rose-300" : "hover:border-slate-300",
    },
    {
      key: "due-soon" as const,
      label: "Due in 7 days",
      value: dueSoonCount,
      sub: "Upcoming deadlines",
      icon: CalendarClock,
      accent: dueSoonCount > 0 ? "text-indigo-600 bg-indigo-50" : "text-slate-500 bg-slate-100",
      border: "hover:border-indigo-300",
    },
    {
      key: "needs-review" as const,
      label: "Needs review",
      value: needsReviewCount,
      sub: "Missing owner / vague date",
      icon: Eye,
      accent: needsReviewCount > 0 ? "text-amber-600 bg-amber-50" : "text-slate-500 bg-slate-100",
      border: needsReviewCount > 0 ? "hover:border-amber-300" : "hover:border-slate-300",
    },
    {
      key: "done" as const,
      label: "Completed",
      value: doneCount,
      sub: totalCount > 0 ? `${Math.round((doneCount / totalCount) * 100)}% of ${totalCount} tasks` : "No tasks yet",
      icon: CheckCircle2,
      accent: "text-emerald-600 bg-emerald-50",
      border: "hover:border-emerald-300",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onQuickFilter(card.key)}
            className={`text-left bg-white rounded-xl border border-slate-200 p-4 transition-all shadow-sm hover:shadow ${card.border}`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {card.label}
              </span>
              <span className={`p-1.5 rounded-lg ${card.accent}`}>
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-semibold text-slate-900 tabular-nums">{card.value}</div>
            <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
          </button>
        );
      })}
    </div>
  );
}
