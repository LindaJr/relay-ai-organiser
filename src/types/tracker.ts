export type Priority = "high" | "medium" | "low";

export type Confidence = "high" | "needs-review";

export interface ActionItem {
  id: string;
  noteId: string;
  client: string;
  title: string;
  owner: string | null;
  dueDate: string | null; // YYYY-MM-DD or null when absent
  dueDateNote: string | null; // Original vague phrase like "early next month"
  priority: Priority;
  confidence: Confidence;
  sourceQuote: string;
  done: boolean;
  createdAt: string;
  completedAt: string | null;
}

export interface NoteRecord {
  id: string;
  title: string;
  client: string;
  rawText: string;
  summary: string;
  riskFlag: string | null;
  referenceDate: string; // YYYY-MM-DD used to resolve relative dates
  createdAt: string;
}

export interface DraftActionItem {
  id: string;
  title: string;
  owner: string | null;
  dueDate: string | null;
  dueDateNote: string | null;
  priority: Priority;
  confidence: Confidence;
  sourceQuote: string;
}

export interface ExtractionResult {
  noteTitle: string;
  suggestedClient: string;
  summary: string;
  riskFlag: string | null;
  actionItems: DraftActionItem[];
  modelUsed: string;
}

export interface TrackerData {
  version: number;
  notes: NoteRecord[];
  actionItems: ActionItem[];
}

export interface SampleNote {
  id: string;
  label: string;
  clientHint: string;
  filename: string;
  description: string;
  text: string;
}

export type AppView = "focus" | "actions" | "clients" | "notes";
