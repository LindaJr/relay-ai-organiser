"use client";

import { useState } from "react";
import { AlertTriangle, Calendar, FileText, Loader2, Sparkles, X } from "lucide-react";
import { getTodayISO } from "@/lib/date-utils";
import { SAMPLE_NOTES } from "@/lib/samples";
import type { ExtractionResult } from "@/types/tracker";

interface NoteComposerProps {
  existingClients: string[];
  onExtracted: (result: ExtractionResult, rawText: string, referenceDate: string) => void;
  onCancel?: () => void;
}

export function NoteComposer({ existingClients, onExtracted, onCancel }: NoteComposerProps) {
  const [rawText, setRawText] = useState("");
  const [clientHint, setClientHint] = useState("");
  const [referenceDate, setReferenceDate] = useState(getTodayISO());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleExtract(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (rawText.trim().length < 10) {
      setError("Paste a short meeting note, transcript, or email first (at least 10 characters).");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText,
          clientHint: clientHint.trim() || undefined,
          referenceDate,
          existingClients,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || `Request failed (${res.status}).`);
        return;
      }

      onExtracted(data as ExtractionResult, rawText.trim(), referenceDate);
      setRawText("");
      setClientHint("");
    } catch {
      setError("Network error reaching /api/extract. Make sure the Next.js server is running.");
    } finally {
      setLoading(false);
    }
  }

  function loadSample(id: string) {
    const sample = SAMPLE_NOTES.find((s) => s.id === id);
    if (!sample) return;
    setRawText(sample.text);
    setClientHint(sample.clientHint);
    setError(null);
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            Capture messy client notes
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Paste meeting notes, voice-note transcripts, or emails. You&apos;ll review and edit before saving.
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition"
            aria-label="Close composer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <form onSubmit={handleExtract} className="p-5 space-y-4">
        {/* Sample loader pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" />
            Try a sample:
          </span>
          {SAMPLE_NOTES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => loadSample(sample.id)}
              title={sample.description}
              className="text-xs px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {/* Client + Reference date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="client-hint" className="block text-xs font-medium text-slate-700 mb-1">
              Client / Project <span className="text-slate-400 font-normal">(optional — AI will infer)</span>
            </label>
            <input
              id="client-hint"
              list="existing-clients-list"
              type="text"
              value={clientHint}
              onChange={(e) => setClientHint(e.target.value)}
              placeholder="e.g. Vula Logistics"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <datalist id="existing-clients-list">
              {existingClients.map((client) => (
                <option key={client} value={client} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="ref-date" className="block text-xs font-medium text-slate-700 mb-1">
              Reference date <span className="text-slate-400 font-normal">(for &ldquo;by Friday&rdquo;, etc.)</span>
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="ref-date"
                type="date"
                value={referenceDate}
                onChange={(e) => setReferenceDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
        </div>

        {/* Raw text */}
        <div>
          <label htmlFor="raw-note" className="block text-xs font-medium text-slate-700 mb-1">
            Raw note, transcript, or email
          </label>
          <textarea
            id="raw-note"
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste messy meeting notes, WhatsApp voice-note transcripts, or a client email thread..."
            className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y leading-relaxed"
          />
          <div className="flex items-center justify-between mt-1.5 text-xs text-slate-400">
            <span>{rawText.length.toLocaleString()} characters</span>
            <span>Missing owners &amp; vague dates are flagged, never guessed.</span>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 flex items-start gap-2.5 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">{error}</div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition shadow-sm"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analysing with Gemini...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Extract summary &amp; actions
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
