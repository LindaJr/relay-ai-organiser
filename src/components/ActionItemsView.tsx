"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Circle,
  Edit3,
  FileText,
  Folder,
  Quote,
  Trash2,
  User,
  X,
} from "lucide-react";
import { formatDueDate, isOverdue } from "@/lib/date-utils";
import type { ActionItem, Priority } from "@/types/tracker";

export type EdgeFilter = "all" | "overdue" | "due-soon" | "needs-review" | "missing-owner" | "no-date";
export type StatusFilter = "open" | "done" | "all";

interface ActionItemsViewProps {
  items: ActionItem[];
  clients: string[];
  statusFilter: StatusFilter;
  clientFilter: string;
  edgeFilter: EdgeFilter;
  searchQuery: string;
  onStatusFilterChange: (v: StatusFilter) => void;
  onClientFilterChange: (v: string) => void;
  onEdgeFilterChange: (v: EdgeFilter) => void;
  onToggleDone: (id: string) => void;
  onUpdateItem: (id: string, patch: Partial<ActionItem>) => void;
  onDeleteItem: (id: string) => void;
  onJumpToNote: (noteId: string) => void;
}

const PRIORITY_STYLES: Record<Priority, string> = {
  high: "bg-rose-50 text-rose-700 border-rose-200",
  medium: "bg-indigo-50 text-indigo-700 border-indigo-200",
  low: "bg-slate-100 text-slate-600 border-slate-200",
};

export function ActionItemsView({
  items,
  clients,
  statusFilter,
  clientFilter,
  edgeFilter,
  searchQuery,
  onStatusFilterChange,
  onClientFilterChange,
  onEdgeFilterChange,
  onToggleDone,
  onUpdateItem,
  onDeleteItem,
  onJumpToNote,
}: ActionItemsViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftOwner, setDraftOwner] = useState("");
  const [draftDueDate, setDraftDueDate] = useState("");
  const [draftPriority, setDraftPriority] = useState<Priority>("medium");
  const [draftTitle, setDraftTitle] = useState("");

  function startEdit(item: ActionItem) {
    setEditingId(item.id);
    setDraftTitle(item.title);
    setDraftOwner(item.owner ?? "");
    setDraftDueDate(item.dueDate ?? "");
    setDraftPriority(item.priority);
  }

  function saveEdit(id: string) {
    const owner = draftOwner.trim() || null;
    const dueDate = draftDueDate.trim() || null;
    onUpdateItem(id, {
      title: draftTitle.trim() || "Untitled task",
      owner,
      dueDate,
      priority: draftPriority,
      confidence: owner && dueDate ? "high" : "needs-review",
    });
    setEditingId(null);
  }

  const edgeChips: Array<{ key: EdgeFilter; label: string }> = [
    { key: "all", label: "All" },
    { key: "overdue", label: "Overdue" },
    { key: "due-soon", label: "Due in 7d" },
    { key: "needs-review", label: "Needs review" },
    { key: "missing-owner", label: "No owner" },
    { key: "no-date", label: "No due date" },
  ];

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status tabs */}
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
            {(["open", "done", "all"] as StatusFilter[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onStatusFilterChange(s)}
                className={`px-3 py-1.5 rounded-md capitalize transition ${
                  statusFilter === s
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Client filter */}
          <div className="flex items-center gap-2">
            <label htmlFor="client-filter" className="text-xs font-medium text-slate-500">
              Client:
            </label>
            <select
              id="client-filter"
              value={clientFilter}
              onChange={(e) => onClientFilterChange(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All clients ({clients.length})</option>
              {clients.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Edge-case chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {edgeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => onEdgeFilterChange(chip.key)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border transition ${
                edgeFilter === chip.key
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              {chip.label}
            </button>
          ))}
          {(clientFilter !== "all" || edgeFilter !== "all" || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                onClientFilterChange("all");
                onEdgeFilterChange("all");
              }}
              className="text-xs text-indigo-600 hover:text-indigo-700 font-medium ml-auto"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* List */}
      {items.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <p className="text-sm font-medium text-slate-700">No action items match these filters.</p>
          <p className="text-xs text-slate-500 mt-1">
            Try switching to &ldquo;All&rdquo;, clearing a filter, or pasting a new note above.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const overdue = isOverdue(item.dueDate, item.done);
            const isEditing = editingId === item.id;

            return (
              <div
                key={item.id}
                className={`bg-white rounded-xl border transition shadow-sm ${
                  item.done
                    ? "border-slate-200 opacity-75"
                    : overdue
                    ? "border-rose-200 bg-rose-50/20"
                    : item.confidence === "needs-review"
                    ? "border-amber-200/80"
                    : "border-slate-200"
                }`}
              >
                {isEditing ? (
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">Edit action item</span>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-1 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={draftOwner}
                        onChange={(e) => setDraftOwner(e.target.value)}
                        placeholder="Owner (leave blank if unassigned)"
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <input
                        type="date"
                        value={draftDueDate}
                        onChange={(e) => setDraftDueDate(e.target.value)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <select
                        value={draftPriority}
                        onChange={(e) => setDraftPriority(e.target.value as Priority)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="high">High priority</option>
                        <option value="medium">Medium priority</option>
                        <option value="low">Low priority</option>
                      </select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(item.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700"
                      >
                        Save changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleDone(item.id)}
                      className="mt-0.5 shrink-0 text-slate-400 hover:text-indigo-600 transition"
                      aria-label={item.done ? "Mark as open" : "Mark as done"}
                    >
                      {item.done ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p
                          className={`text-sm font-medium leading-snug ${
                            item.done ? "line-through text-slate-400" : "text-slate-900"
                          }`}
                        >
                          {item.title}
                        </p>
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-full border capitalize shrink-0 ${
                            PRIORITY_STYLES[item.priority]
                          }`}
                        >
                          {item.priority}
                        </span>
                      </div>

                      {/* Metadata pills */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                          <Folder className="w-3 h-3 text-slate-500" />
                          {item.client}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${
                            item.owner
                              ? "bg-slate-100 text-slate-700"
                              : "bg-amber-100 text-amber-800 font-medium"
                          }`}
                        >
                          <User className="w-3 h-3" />
                          {item.owner ?? "Unassigned"}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${
                            overdue
                              ? "bg-rose-100 text-rose-800 font-medium"
                              : item.dueDate
                              ? "bg-slate-100 text-slate-700"
                              : "bg-amber-100 text-amber-800 font-medium"
                          }`}
                        >
                          <Calendar className="w-3 h-3" />
                          {item.dueDate
                            ? formatDueDate(item.dueDate)
                            : item.dueDateNote
                            ? `No date ("${item.dueDateNote}")`
                            : "No due date"}
                        </span>

                        {!item.done && item.confidence === "needs-review" && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 font-medium">
                            <AlertTriangle className="w-3 h-3" />
                            Needs review
                          </span>
                        )}
                      </div>

                      {/* Source quote */}
                      {item.sourceQuote && (
                        <div className="flex items-start gap-1.5 text-xs text-slate-500 pt-0.5">
                          <Quote className="w-3 h-3 mt-0.5 shrink-0 text-slate-400" />
                          <span className="italic line-clamp-2">&ldquo;{item.sourceQuote}&rdquo;</span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onJumpToNote(item.noteId)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
                        title="View source note"
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                        title="Edit item"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                        title="Delete item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
