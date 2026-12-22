"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Database,
  Download,
  FileText,
  FolderKanban,
  ListChecks,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { isDueSoon, isOverdue } from "@/lib/date-utils";
import { buildDemoWorkspaceData } from "@/lib/samples";
import {
  emptyTrackerData,
  exportTrackerDataJSON,
  loadTrackerData,
  saveTrackerData,
} from "@/lib/storage";
import type {
  ActionItem,
  AppView,
  DraftActionItem,
  ExtractionResult,
  NoteRecord,
  TrackerData,
} from "@/types/tracker";
import { ActionItemsView, type EdgeFilter, type StatusFilter } from "./ActionItemsView";
import { ClientsView } from "./ClientsView";
import { FocusView } from "./FocusView";
import { NoteComposer } from "./NoteComposer";
import { NotesLogView } from "./NotesLogView";
import { ReviewDraftModal } from "./ReviewDraftModal";
import { StatsBar } from "./StatsBar";

interface PendingDraft {
  result: ExtractionResult;
  rawText: string;
  referenceDate: string;
}

export function RelayApp() {
  const [data, setData] = useState<TrackerData>(emptyTrackerData);
  const [hydrated, setHydrated] = useState(false);

  const [view, setView] = useState<AppView>("focus");
  const [composerOpen, setComposerOpen] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<PendingDraft | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("open");
  const [clientFilter, setClientFilter] = useState("all");
  const [edgeFilter, setEdgeFilter] = useState<EdgeFilter>("all");
  const [highlightedNoteId, setHighlightedNoteId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setData(loadTrackerData());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveTrackerData(data);
  }, [data, hydrated]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }

  const existingClients = useMemo(
    () =>
      Array.from(
        new Set([
          ...data.notes.map((n) => n.client),
          ...data.actionItems.map((i) => i.client),
        ])
      ).sort((a, b) => a.localeCompare(b)),
    [data]
  );

  const stats = useMemo(() => {
    const overdueCount = data.actionItems.filter((i) => isOverdue(i.dueDate, i.done)).length;
    const dueSoonCount = data.actionItems.filter((i) => isDueSoon(i.dueDate, i.done)).length;
    const needsReviewCount = data.actionItems.filter(
      (i) => !i.done && (i.confidence === "needs-review" || !i.owner || !i.dueDate)
    ).length;
    const doneCount = data.actionItems.filter((i) => i.done).length;
    return { overdueCount, dueSoonCount, needsReviewCount, doneCount, totalCount: data.actionItems.length };
  }, [data.actionItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.actionItems
      .filter((item) => {
        if (statusFilter === "open" && item.done) return false;
        if (statusFilter === "done" && !item.done) return false;
        if (clientFilter !== "all" && item.client !== clientFilter) return false;

        if (edgeFilter === "overdue" && !isOverdue(item.dueDate, item.done)) return false;
        if (edgeFilter === "due-soon" && !isDueSoon(item.dueDate, item.done)) return false;
        if (
          edgeFilter === "needs-review" &&
          !(item.confidence === "needs-review" || !item.owner || !item.dueDate)
        )
          return false;
        if (edgeFilter === "missing-owner" && item.owner !== null) return false;
        if (edgeFilter === "no-date" && item.dueDate !== null) return false;

        if (q) {
          const hay = `${item.title} ${item.client} ${item.owner ?? ""} ${item.sourceQuote}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        const pRank = { high: 0, medium: 1, low: 2 };
        return pRank[a.priority] - pRank[b.priority];
      });
  }, [data.actionItems, statusFilter, clientFilter, edgeFilter, searchQuery]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.notes;
    return data.notes.filter((n) =>
      `${n.title} ${n.client} ${n.summary} ${n.rawText}`.toLowerCase().includes(q)
    );
  }, [data.notes, searchQuery]);

  function handleSaveDraft(payload: {
    noteTitle: string;
    client: string;
    summary: string;
    riskFlag: string | null;
    rawText: string;
    referenceDate: string;
    items: DraftActionItem[];
  }) {
    const now = new Date().toISOString();
    const noteId = crypto.randomUUID();
    const newNote: NoteRecord = {
      id: noteId,
      title: payload.noteTitle,
      client: payload.client,
      rawText: payload.rawText,
      summary: payload.summary,
      riskFlag: payload.riskFlag,
      referenceDate: payload.referenceDate,
      createdAt: now,
    };

    const newItems: ActionItem[] = payload.items.map((item) => ({
      id: crypto.randomUUID(),
      noteId,
      client: payload.client,
      title: item.title,
      owner: item.owner,
      dueDate: item.dueDate,
      dueDateNote: item.dueDateNote,
      priority: item.priority,
      confidence: !item.owner || !item.dueDate ? "needs-review" : item.confidence,
      sourceQuote: item.sourceQuote,
      done: false,
      createdAt: now,
      completedAt: null,
    }));

    setData((prev) => ({
      ...prev,
      notes: [newNote, ...prev.notes],
      actionItems: [...newItems, ...prev.actionItems],
    }));

    setPendingDraft(null);
    setComposerOpen(false);
    setView("actions");
    setClientFilter(payload.client);
    setStatusFilter("open");
    setEdgeFilter("all");
    showToast(`Saved "${payload.noteTitle}" with ${newItems.length} action item(s).`);
  }

  function toggleDone(id: string) {
    setData((prev) => ({
      ...prev,
      actionItems: prev.actionItems.map((item) =>
        item.id === id
          ? {
              ...item,
              done: !item.done,
              completedAt: !item.done ? new Date().toISOString() : null,
            }
          : item
      ),
    }));
  }

  function updateItem(id: string, patch: Partial<ActionItem>) {
    setData((prev) => ({
      ...prev,
      actionItems: prev.actionItems.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
    showToast("Action item updated.");
  }

  function deleteItem(id: string) {
    setData((prev) => ({
      ...prev,
      actionItems: prev.actionItems.filter((item) => item.id !== id),
    }));
    showToast("Action item deleted.");
  }

  function deleteNote(noteId: string) {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== noteId),
      actionItems: prev.actionItems.filter((i) => i.noteId !== noteId),
    }));
    showToast("Note and its linked tasks deleted.");
  }

  function loadDemoData() {
    setData(buildDemoWorkspaceData());
    setView("focus");
    setClientFilter("all");
    setEdgeFilter("all");
    setStatusFilter("open");
    showToast("Loaded 3 sample client projects into your workspace.");
  }

  function clearWorkspace() {
    if (!window.confirm("Clear all notes and action items from local storage?")) return;
    setData(emptyTrackerData());
    setClientFilter("all");
    setEdgeFilter("all");
    showToast("Workspace cleared.");
  }

  function handleQuickFilter(filter: "overdue" | "due-soon" | "needs-review" | "done") {
    setView("actions");
    setClientFilter("all");
    if (filter === "done") {
      setStatusFilter("done");
      setEdgeFilter("all");
    } else {
      setStatusFilter("open");
      setEdgeFilter(filter);
    }
  }

  const navTabs: Array<{ key: AppView; label: string; icon: typeof Target; count?: number }> = [
    { key: "focus", label: "Focus Today", icon: Target },
    {
      key: "actions",
      label: "All Actions",
      icon: ListChecks,
      count: data.actionItems.filter((i) => !i.done).length,
    },
    { key: "clients", label: "By Client", icon: FolderKanban, count: existingClients.length },
    { key: "notes", label: "Notes Log", icon: FileText, count: data.notes.length },
  ];

  const isEmpty = data.notes.length === 0 && data.actionItems.length === 0;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4 text-indigo-300" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-slate-900 leading-tight">Relay</h1>
              <p className="text-[11px] text-slate-500">AI client-project organiser</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-1 sm:flex-none justify-end">
            <div className="relative hidden md:block w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks, clients, notes..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {!isEmpty && (
              <>
                <button
                  type="button"
                  onClick={() => exportTrackerDataJSON(data)}
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition"
                  title="Export workspace JSON"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={clearWorkspace}
                  className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition"
                  title="Clear workspace"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setComposerOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs sm:text-sm font-medium hover:bg-indigo-700 transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              New note
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6 flex-1">
        {/* Composer */}
        {(composerOpen || isEmpty) && (
          <NoteComposer
            existingClients={existingClients}
            onExtracted={(result, rawText, referenceDate) =>
              setPendingDraft({ result, rawText, referenceDate })
            }
            onCancel={!isEmpty ? () => setComposerOpen(false) : undefined}
          />
        )}

        {/* First-run demo helper */}
        {hydrated && isEmpty && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-slate-100 text-slate-600">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Want to explore the tracker before adding an API key?
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 max-w-xl">
                  Load 3 pre-built client projects (kickoff transcript, messy voice note, and status email)
                  to test filtering, overdue triage, and client progress views. Data stays in your browser&apos;s
                  localStorage.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadDemoData}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-slate-50 text-slate-800 text-xs font-medium hover:bg-slate-100 transition"
            >
              Load demo workspace
            </button>
          </div>
        )}

        {!isEmpty && (
          <>
            <StatsBar
              overdueCount={stats.overdueCount}
              dueSoonCount={stats.dueSoonCount}
              needsReviewCount={stats.needsReviewCount}
              doneCount={stats.doneCount}
              totalCount={stats.totalCount}
              onQuickFilter={handleQuickFilter}
            />

            {/* View tabs */}
            <nav className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto">
              {navTabs.map((tab) => {
                const Icon = tab.icon;
                const active = view === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setView(tab.key);
                      if (tab.key !== "notes") setHighlightedNoteId(null);
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition whitespace-nowrap ${
                      active
                        ? "border-indigo-600 text-indigo-700"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                    {typeof tab.count === "number" && (
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${
                          active ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Active View */}
            {view === "focus" && (
              <FocusView
                actionItems={data.actionItems}
                onToggleDone={toggleDone}
                onOpenNeedsReview={() => {
                  setView("actions");
                  setStatusFilter("open");
                  setEdgeFilter("needs-review");
                  setClientFilter("all");
                }}
              />
            )}

            {view === "actions" && (
              <ActionItemsView
                items={filteredItems}
                clients={existingClients}
                statusFilter={statusFilter}
                clientFilter={clientFilter}
                edgeFilter={edgeFilter}
                searchQuery={searchQuery}
                onStatusFilterChange={setStatusFilter}
                onClientFilterChange={setClientFilter}
                onEdgeFilterChange={setEdgeFilter}
                onToggleDone={toggleDone}
                onUpdateItem={updateItem}
                onDeleteItem={deleteItem}
                onJumpToNote={(noteId) => {
                  setHighlightedNoteId(noteId);
                  setView("notes");
                }}
              />
            )}

            {view === "clients" && (
              <ClientsView
                notes={data.notes}
                actionItems={data.actionItems}
                onOpenClient={(client) => {
                  setClientFilter(client);
                  setStatusFilter("open");
                  setEdgeFilter("all");
                  setView("actions");
                }}
              />
            )}

            {view === "notes" && (
              <NotesLogView
                notes={filteredNotes}
                actionItems={data.actionItems}
                highlightedNoteId={highlightedNoteId}
                onDeleteNote={deleteNote}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white/60 py-4 px-4 text-center text-[11px] text-slate-500">
        Relay stores your workspace locally in this browser. AI extraction runs server-side via Gemini API.
      </footer>

      {/* Review Modal */}
      {pendingDraft && (
        <ReviewDraftModal
          result={pendingDraft.result}
          rawText={pendingDraft.rawText}
          referenceDate={pendingDraft.referenceDate}
          onSave={handleSaveDraft}
          onDiscard={() => setPendingDraft(null)}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
