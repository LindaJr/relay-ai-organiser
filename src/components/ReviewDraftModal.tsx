"use client";

import { useState } from "react";
import { AlertTriangle, Check, Plus, Quote, ShieldCheck, Trash2, X } from "lucide-react";
import type { DraftActionItem, ExtractionResult, Priority } from "@/types/tracker";

interface ReviewDraftModalProps {
  result: ExtractionResult;
  rawText: string;
  referenceDate: string;
  onSave: (payload: {
    noteTitle: string;
    client: string;
    summary: string;
    riskFlag: string | null;
    rawText: string;
    referenceDate: string;
    items: DraftActionItem[];
  }) => void;
  onDiscard: () => void;
}

export function ReviewDraftModal({
  result,
  rawText,
  referenceDate,
  onSave,
  onDiscard,
}: ReviewDraftModalProps) {
  const [noteTitle, setNoteTitle] = useState(result.noteTitle);
  const [client, setClient] = useState(result.suggestedClient);
  const [summary, setSummary] = useState(result.summary);
  const [riskFlag, setRiskFlag] = useState(result.riskFlag ?? "");
  const [items, setItems] = useState<DraftActionItem[]>(result.actionItems);

  function updateItem(id: string, patch: Partial<DraftActionItem>) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, ...patch };
        // If user supplied both owner and dueDate, mark confidence as reviewed/high
        if (updated.owner && updated.dueDate && patch.confidence === undefined) {
          updated.confidence = "high";
        }
        return updated;
      })
    );
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  function addBlankItem() {
    setItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        title: "",
        owner: null,
        dueDate: null,
        dueDateNote: null,
        priority: "medium",
        confidence: "needs-review",
        sourceQuote: "Added manually during review",
      },
    ]);
  }

  function handleConfirm() {
    const cleanItems = items
      .map((item) => ({
        ...item,
        title: item.title.trim(),
        owner: item.owner?.trim() || null,
        dueDate: item.dueDate?.trim() || null,
        dueDateNote: item.dueDateNote?.trim() || null,
      }))
      .filter((item) => item.title.length > 0);

    onSave({
      noteTitle: noteTitle.trim() || "Untitled client note",
      client: client.trim() || "Unassigned",
      summary: summary.trim(),
      riskFlag: riskFlag.trim() || null,
      rawText,
      referenceDate,
      items: cleanItems,
    });
  }

  const flaggedCount = items.filter((i) => i.confidence === "needs-review" || !i.owner || !i.dueDate).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between bg-slate-50/80">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Review AI extraction before saving
              </h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                {result.modelUsed}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Check owners, dates, and source quotes below. Edit or remove anything the AI got wrong.
            </p>
          </div>
          <button
            type="button"
            onClick={onDiscard}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/70 transition"
            aria-label="Discard draft"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-6 space-y-5 overflow-y-auto scrollbar-thin flex-1">
          {/* Note metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Note title</label>
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Client / Project</label>
              <input
                type="text"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">AI summary</label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Risk / blocker flag <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={riskFlag}
              onChange={(e) => setRiskFlag(e.target.value)}
              placeholder="No blocker detected"
              className="w-full rounded-lg border border-amber-200 bg-amber-50/40 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {/* Action items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Action items ({items.length})
                </h3>
                {flaggedCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    <AlertTriangle className="w-3 h-3" />
                    {flaggedCount} need review
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={addBlankItem}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add missed item
              </button>
            </div>

            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                No action items extracted. You can save just the summary or add an item manually.
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item) => {
                  const needsCheck =
                    item.confidence === "needs-review" || !item.owner || !item.dueDate;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-4 space-y-3 transition ${
                        needsCheck
                          ? "border-amber-200 bg-amber-50/30"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => updateItem(item.id, { title: e.target.value })}
                          placeholder="Describe the action item..."
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                            Owner {!item.owner && <span className="text-amber-700">(missing)</span>}
                          </label>
                          <input
                            type="text"
                            value={item.owner ?? ""}
                            onChange={(e) =>
                              updateItem(item.id, { owner: e.target.value || null })
                            }
                            placeholder="Unassigned"
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                            Due date{" "}
                            {!item.dueDate && item.dueDateNote && (
                              <span className="text-amber-700">(&ldquo;{item.dueDateNote}&rdquo;)</span>
                            )}
                          </label>
                          <input
                            type="date"
                            value={item.dueDate ?? ""}
                            onChange={(e) =>
                              updateItem(item.id, { dueDate: e.target.value || null })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                            Priority
                          </label>
                          <select
                            value={item.priority}
                            onChange={(e) =>
                              updateItem(item.id, { priority: e.target.value as Priority })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                          >
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                          </select>
                        </div>
                      </div>

                      {item.sourceQuote && (
                        <div className="flex items-start gap-1.5 text-xs text-slate-500 bg-slate-100/80 rounded-lg px-2.5 py-1.5">
                          <Quote className="w-3 h-3 mt-0.5 shrink-0 text-slate-400" />
                          <span className="italic">&ldquo;{item.sourceQuote}&rdquo;</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between">
          <button
            type="button"
            onClick={onDiscard}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-200/70 transition"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition shadow-sm"
          >
            <Check className="w-4 h-4" />
            Save to tracker
          </button>
        </div>
      </div>
    </div>
  );
}
