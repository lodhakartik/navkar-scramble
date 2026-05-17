// Devanagari tokenizer: splits a line into words and into aksharas (syllables).
//
// Akshar = a perceptual unit a reader sees as one character. A consonant or
// independent vowel forms the base; matras (vowel signs), nukta, anusvara,
// visarga, candrabindu attach to it; halant (virama, U+094D) + next
// consonant forms a conjunct that stays with the previous base.

const HALANT = 0x094D;
const NUKTA = 0x093C;

function isWhitespace(cp) {
  return cp === 0x20 || cp === 0x09 || cp === 0x0A || cp === 0x0D;
}

// Independent vowels and consonants — anything that starts a new akshar.
function isBase(cp) {
  // Independent vowels: U+0904..U+0914
  if (cp >= 0x0904 && cp <= 0x0914) return true;
  // Consonants: U+0915..U+0939
  if (cp >= 0x0915 && cp <= 0x0939) return true;
  // Additional consonants (less common): U+0958..U+095F
  if (cp >= 0x0958 && cp <= 0x095F) return true;
  return false;
}

// Marks that attach to the current akshar (matras, anusvara, visarga, etc.)
function isCombiner(cp) {
  // Anusvara, visarga, candrabindu: U+0900..U+0903
  if (cp >= 0x0900 && cp <= 0x0903) return true;
  // Vowel signs (matras): U+093A..U+094C, U+094E..U+094F
  if (cp >= 0x093A && cp <= 0x094C) return true;
  if (cp >= 0x094E && cp <= 0x094F) return true;
  // Nukta
  if (cp === NUKTA) return true;
  // Length marks, stress signs (rare): U+0951..U+0954
  if (cp >= 0x0951 && cp <= 0x0954) return true;
  return false;
}

export function splitWords(line) {
  return line.split(/\s+/).filter(Boolean);
}

// Returns array of akshar strings, ignoring whitespace (so multiple words
// produce a flat akshar list — word boundaries are recovered separately).
export function splitAksharas(line) {
  const out = [];
  let current = "";
  const flush = () => { if (current) { out.push(current); current = ""; } };

  const codepoints = [...line].map((ch) => ch.codePointAt(0));
  for (let i = 0; i < codepoints.length; i++) {
    const cp = codepoints[i];

    if (isWhitespace(cp)) { flush(); continue; }

    if (isBase(cp)) {
      flush();
      current = String.fromCodePoint(cp);
      continue;
    }

    if (cp === HALANT) {
      // Halant binds the *next* consonant onto the current akshar.
      current += String.fromCodePoint(cp);
      const next = codepoints[i + 1];
      if (next !== undefined && isBase(next)) {
        current += String.fromCodePoint(next);
        i++;
      }
      continue;
    }

    if (isCombiner(cp)) {
      // Combiners only make sense after a base; if a line begins with one we
      // attach it anyway rather than losing data.
      current += String.fromCodePoint(cp);
      continue;
    }

    // Unknown char (punctuation, danda, etc.) — keep as its own akshar
    // so it can still be placed back in order.
    flush();
    current = String.fromCodePoint(cp);
    flush();
  }
  flush();
  return out;
}

// Same as splitAksharas but preserves which word each akshar belongs to.
// Returns: { aksharas: string[], wordIndexOf: number[] }
export function splitAksharasWithWords(line) {
  const words = splitWords(line);
  const aksharas = [];
  const wordIndexOf = [];
  words.forEach((w, wi) => {
    for (const a of splitAksharas(w)) {
      aksharas.push(a);
      wordIndexOf.push(wi);
    }
  });
  return { aksharas, wordIndexOf };
}
