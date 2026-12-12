const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'does', 'for',
  'from', 'has', 'have', 'how', 'in', 'into', 'is', 'it', 'its', 'may', 'must',
  'no', 'not', 'of', 'on', 'or', 'our', 'per', 'should', 'that', 'the', 'their',
  'this', 'to', 'under', 'up', 'was', 'we', 'what', 'when', 'where', 'which',
  'who', 'why', 'will', 'with', 'without', 'all', 'any', 'more', 'than', 'over',
]);

const PROTECTED_TERMS = new Set([
  'ibnr', 'scr', 'mcr', 'dora', 'acpr', 'gdpr', 'siu', 'stp', 'rto', 'rpo',
  'mfa', 'edr', 'xol', 'pii', 'mna', 'rag', 'acl', 'rbac', 'abac', 'llm',
  'sfcr', 'orsa', 'eiopa', 'catnat', 'ulae', 'ctpp', 'mar', 'amf', 'mnpi',
  'adas', 'soc2', 'iso', 'hitl', 'iban', 'helios', 'rhone', 'lyon', 'paris',
  'solvency', 'claims', 'reserves', 'cyber', 'flood', 'fraud', 'audit',
]);

function stemToken(token: string): string {
  if (token.length <= 3 || PROTECTED_TERMS.has(token)) {
    return token;
  }
  if (token.endsWith('ies') && token.length > 4) {
    return token.slice(0, -3) + 'y';
  }
  if (token.endsWith('ing') && token.length > 5) {
    return token.slice(0, -3);
  }
  if (token.endsWith('ed') && token.length > 4) {
    return token.slice(0, -2);
  }
  if (token.endsWith('es') && token.length > 4 && !token.endsWith('tes')) {
    return token.slice(0, -2);
  }
  if (token.endsWith('s') && !token.endsWith('ss') && token.length > 3) {
    return token.slice(0, -1);
  }
  return token;
}

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/m&a/g, 'mna')
    .replace(/solvency\s*ii/g, 'solvency-ii')
    .replace(/art\.?\s*(\d+)/g, 'art$1')
    .replace(/tier[\s-](\d)/g, 'tier$1')
    .replace(/catastrophe\s+naturelle/g, 'catnat')
    .replace(/excess[\s-]of[\s-]loss/g, 'xol')
    .replace(/straight[\s-]through\s+processing/g, 'stp')
    .replace(/human[\s-]in[\s-]the[\s-]loop/g, 'hitl')
    .replace(/[^a-z0-9\-]+/g, ' ')
    .trim();
}

export function tokenize(input: string): string[] {
  const normalized = normalizeText(input);
  if (!normalized) return [];

  const rawTokens = normalized.split(/\s+/);
  const tokens: string[] = [];

  for (const raw of rawTokens) {
    const cleaned = raw.replace(/^-+|-+$/g, '');
    if (!cleaned || cleaned.length < 2) continue;
    if (STOPWORDS.has(cleaned)) continue;

    if (cleaned.includes('-')) {
      tokens.push(cleaned);
      for (const part of cleaned.split('-')) {
        if (part.length >= 2 && !STOPWORDS.has(part)) {
          tokens.push(stemToken(part));
        }
      }
    } else {
      tokens.push(stemToken(cleaned));
    }
  }

  return tokens;
}

export function extractCharTrigrams(input: string): string[] {
  const clean = normalizeText(input).replace(/\s+/g, '_');
  if (clean.length < 3) return clean ? [clean] : [];
  const trigrams: string[] = [];
  for (let i = 0; i <= clean.length - 3; i++) {
    trigrams.push(clean.slice(i, i + 3));
  }
  return trigrams;
}
