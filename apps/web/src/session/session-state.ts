import type { KeyValueStorage } from "../settings/settings-store";

export type ScrollPosition =
  | { readonly kind: "block"; readonly index: number; readonly offsetPx: number }
  | { readonly kind: "offset"; readonly y: number };

export interface SessionState {
  readonly path: string;
  readonly scroll: ScrollPosition;
}

export const SESSION_STORAGE_KEY = "ai-story:session";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function readScroll(value: unknown): ScrollPosition | undefined {
  if (!isRecord(value)) return undefined;
  if (value["kind"] === "block") {
    const { index, offsetPx } = value;
    if (!isFiniteNumber(index) || !Number.isInteger(index) || index < 0) return undefined;
    if (!isFiniteNumber(offsetPx)) return undefined;
    return { kind: "block", index, offsetPx };
  }
  if (value["kind"] === "offset" && isFiniteNumber(value["y"]) && value["y"] >= 0) {
    return { kind: "offset", y: value["y"] };
  }
  return undefined;
}

export function loadSession(storage: KeyValueStorage): SessionState | undefined {
  const raw = storage.getItem(SESSION_STORAGE_KEY);
  if (raw === null) return undefined;
  try {
    const json: unknown = JSON.parse(raw);
    if (!isRecord(json) || typeof json["path"] !== "string" || !json["path"].startsWith("/")) {
      return undefined;
    }
    const scroll = readScroll(json["scroll"]) ?? { kind: "offset", y: 0 };
    return { path: json["path"], scroll };
  } catch {
    return undefined;
  }
}

export function saveSession(storage: KeyValueStorage, state: SessionState): void {
  storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
}
