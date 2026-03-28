/** True if the text contains an http(s) link anywhere. */
export function containsHttpUrl(text: string): boolean {
  return /\bhttps?:\/\//i.test(text);
}

/**
 * True if the trimmed value is only a web URL (with or without scheme),
 * e.g. https://a.com, www.a.com/b, or example.com/path
 */
export function isStandaloneUrl(text: string): boolean {
  const t = text.trim();
  if (!t || /\n/.test(t)) return false;

  try {
    const u = new URL(t);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    try {
      if (/\s/.test(t)) return false;
      if (/^www\./i.test(t)) {
        new URL(`https://${t}`);
        return true;
      }
      const u = new URL(`https://${t}`);
      return u.hostname.includes(".") && u.hostname.length > 1;
    } catch {
      return false;
    }
  }
}

/** Valid reference URL for the URL tab: http(s) URL, or bare domain/www that parses. */
export function isValidReferenceUrl(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  try {
    const u = new URL(t);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    try {
      if (/\s/.test(t)) return false;
      const u = new URL(`https://${t}`);
      return u.hostname.includes(".") && u.hostname.length > 1;
    } catch {
      return false;
    }
  }
}
