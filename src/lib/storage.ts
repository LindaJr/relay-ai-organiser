import type { TrackerData } from "@/types/tracker";

const STORAGE_KEY = "relay-ai-organiser-v1";
export const CURRENT_VERSION = 1;

export function emptyTrackerData(): TrackerData {
  return {
    version: CURRENT_VERSION,
    notes: [],
    actionItems: [],
  };
}

export function loadTrackerData(): TrackerData {
  if (typeof window === "undefined") return emptyTrackerData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyTrackerData();
    const parsed = JSON.parse(raw) as Partial<TrackerData>;
    if (!Array.isArray(parsed.notes) || !Array.isArray(parsed.actionItems)) {
      return emptyTrackerData();
    }
    return {
      version: CURRENT_VERSION,
      notes: parsed.notes,
      actionItems: parsed.actionItems,
    };
  } catch {
    return emptyTrackerData();
  }
}

export function saveTrackerData(data: TrackerData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted browsing modes.
  }
}

export function exportTrackerDataJSON(data: TrackerData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `relay-client-tracker-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
