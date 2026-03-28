/** Split pasted lists (commas, newlines, semicolons); trim; dedupe case-insensitively. */
export function parseRecipientList(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[,\n;]+/)) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

/** Loose check — full validation can happen in automation. */
export function looksLikeEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

/** Append one address to a comma/newline draft without duplicating (case-insensitive). */
export function appendRecipientToDraft(draft: string, email: string): string {
  const trimmed = email.trim();
  if (!trimmed) return draft;
  const list = parseRecipientList(draft);
  const key = trimmed.toLowerCase();
  if (list.some((x) => x.toLowerCase() === key)) {
    return draft;
  }
  const base = draft.trim();
  const sep = base === "" ? "" : ", ";
  return base + sep + trimmed;
}
