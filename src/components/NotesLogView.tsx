"use client";

import { useState } from "react";
import { AlertTriangle, ChevronDown, ChevronUp, FileText, Folder, Trash2 } from "lucide-react";
import { formatDateShort } from "@/lib/date-utils";
import type { ActionItem, NoteRecord } from "@/types/tracker";

interface NotesLogViewProps {
  notes: NoteRecord[];
  actionItems: ActionItem[];
  highlightedNoteId: string | null;
  onDeleteNote: (noteId: string) => void;
}

export function NotesLogView({
  notes,
  actionItems,
  highlightedNoteId,
  onDeleteNote,
}: NotesLogViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(highlightedNoteId);

  const sorted = [...notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (sorted.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center">
        <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-700">No saved notes yet.</p>
        <p className="text-xs text-slate-500 mt-1">
          Every processed note is archived here with its original text and summary.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sorted.map((note) => {
        const linked = actionItems.filter((i) => i.noteId === note.id);
        const doneCount = linked.filter((i) => i.done).length;
        const isOpen = expandedId === note.id || highlightedNoteId === note.id;

        return (
          <article
            key={note.id}
            className={`bg-white rounded-2xl border shadow-sm transition overflow-hidden ${
              highlightedNoteId === note.id
                ? "border-indigo-400 ring-2 ring-indigo-500/20"
                : "border-slate-200"
            }`}
          >
            <div className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">{note.title}</h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
                      <Folder className="w-3 h-3 text-slate-500" />
                      {note.client}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Processed {formatDateShort(note.createdAt)} · Reference date {note.referenceDate} ·{" "}
                    {doneCount}/{linked.length} tasks done
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteNote(note.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                  title="Delete note and its linked action items"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{note.summary}</p>

              {note.riskFlag && (
                <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{note.riskFlag}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : note.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                {isOpen ? (
                  <>
                    Hide original note <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    View original raw note <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>

            {isOpen && (
              <div className="px-5 py-4 bg-slate-50 border-t border-slate-100">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Original source text
                </p>
                <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 leading-relaxed">
                  {note.rawText}
                </pre>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
