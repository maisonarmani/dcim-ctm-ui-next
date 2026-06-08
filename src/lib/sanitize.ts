const STRIP_HTML_RE = /<[^>]*>/g;

export function stripHtml(input: string): string {
  return input.replace(STRIP_HTML_RE, "");
}

export function sanitizeRecord<T extends object>(
  record: T,
  keys: (keyof T)[]
): T {
  const result = { ...record };
  for (const key of keys) {
    const val = result[key];
    if (typeof val === "string") {
      (result as Record<string, unknown>)[key as string] = stripHtml(val);
    }
  }
  return result;
}
