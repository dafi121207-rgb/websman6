export type QuizFocusEventType = "TAB_HIDDEN" | "WINDOW_BLUR";

export type QuizFocusEvent = {
  at: string;
  type: QuizFocusEventType;
};

export const FOCUS_COOLDOWN_MS = 2000;
export const MAX_FOCUS_EVENTS = 50;

export function isValidFocusEventType(value: unknown): value is QuizFocusEventType {
  return value === "TAB_HIDDEN" || value === "WINDOW_BLUR";
}

export function parseFocusEvents(raw: string | null | undefined): QuizFocusEvent[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QuizFocusEvent =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.at === "string" &&
        isValidFocusEventType(item.type)
    );
  } catch {
    return [];
  }
}

export function formatFocusEventType(type: QuizFocusEventType): string {
  return type === "TAB_HIDDEN" ? "Pindah tab / aplikasi" : "Keluar jendela browser";
}

export function formatFocusEventTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function formatFocusBadge(count: number): string {
  return `Keluar tab ${count}×`;
}

export function formatFocusSummary(count: number, events: QuizFocusEvent[]): string {
  if (count <= 0) return "-";
  const times = events.map((event) => formatFocusEventTime(event.at));
  if (times.length === 0) return `Keluar tab ${count}×`;
  const suffix = count > events.length ? ` (terakhir ${events.length})` : "";
  return `Keluar tab ${count}× (${times.join(", ")})${suffix}`;
}
