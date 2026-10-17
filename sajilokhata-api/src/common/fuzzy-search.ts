/**
 * Typo-tolerant search used as a fallback when the SQL LIKE search finds
 * nothing. A counter helper types medicine names dozens of times a day, and
 * "paracemidol" finding nothing means scrolling a long list at a customer.
 *
 * This runs over the shop's own product list in memory — it is only ever
 * triggered after a normal search returned zero rows, and the shop list is
 * small (thousands of rows, not millions), so it stays instant.
 */

/** Levenshtein distance, capped early since we only care about small gaps. */
export function editDistance(a: string, b: string, max = 4): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Short words are too easy to match by accident, so they get no slack.
 * Scaled with length (~30% of a long word) so a realistic misspelling like
 * "paracemidol" → "paracetamol" (3 edits) is forgiven, without a 4-letter word
 * matching half the shop.
 */
function toleranceFor(word: string): number {
  if (word.length >= 8) return 3;
  if (word.length >= 6) return 2;
  if (word.length >= 4) return 1;
  return 0;
}

export type FuzzyCandidate = {
  id: number;
  name: string;
  genericName?: string | null;
  brandName?: string | null;
  manufacturer?: string | null;
  strength?: string | null;
};

/**
 * Every search term must be explainable by the row (OR across that row's
 * fields/words, AND across terms) — the same rule as the SQL search, so the
 * two agree on what a match means.
 */
export function fuzzyScore(
  term: string,
  row: FuzzyCandidate,
): number | null {
  const fields = [row.name, row.genericName, row.brandName, row.manufacturer, row.strength]
    .filter(Boolean)
    .map((f) => String(f).toLowerCase());

  const rowWords = fields.flatMap((f) => f.split(/[^a-z0-9.]+/)).filter(Boolean);
  const t = term.toLowerCase();
  const tol = toleranceFor(t);

  let best = Infinity;
  // A term can match a whole field ("amoxicillin") or one word of it.
  for (const f of fields) {
    if (f.includes(t)) return 0;
  }
  for (const w of rowWords) {
    if (w === t) return 0;
    if (tol > 0 && Math.abs(w.length - t.length) <= tol) {
      const d = editDistance(w, t, tol);
      if (d <= tol && d < best) best = d;
    }
    // prefix slack: "amoxi" still finds "amoxicillin"
    if (w.startsWith(t) && t.length >= 3) return 0;
  }
  return best === Infinity ? null : best;
}

/**
 * Returns ids ordered by how good the match is, or an empty list when the
 * term is too short/ambiguous to guess at.
 */
export function rankFuzzy(
  query: string,
  rows: FuzzyCandidate[],
  maxResults = 200,
): number[] {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 5);

  if (terms.length === 0) return [];
  // A 1–2 character guess would match half the shop; don't pretend to help.
  if (terms.every((t) => t.length < 3)) return [];

  const scored: Array<{ id: number; score: number }> = [];
  for (const row of rows) {
    let total = 0;
    let ok = true;
    for (const term of terms) {
      const s = fuzzyScore(term, row);
      if (s === null) {
        ok = false;
        break;
      }
      total += s;
    }
    if (ok) scored.push({ id: row.id, score: total });
  }

  scored.sort((a, b) => a.score - b.score || a.id - b.id);
  return scored.slice(0, maxResults).map((s) => s.id);
}