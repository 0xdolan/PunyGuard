/**
 * Find real domain names in running text.
 *
 * `word.word` is not a domain just because it has a dot: sentences often miss the space
 * after a full stop (in any script or direction), and phonetic notation, file names, and
 * code use dots too. A match must end in a TLD that exists, be a hostname the browser
 * itself accepts (IDNA, including the RFC 5893 right-to-left rules), and not read as prose.
 */
import { ScriptBit, scriptBitForCodePoint } from './confusables';
import { TLD_DATA } from './tlds-data';

export interface DomainMatch {
  /** Lowercased hostname as written (Unicode or `xn--`). */
  host: string;
  /** UTF-16 offset of the hostname in the input. */
  index: number;
  /** UTF-16 length of the hostname in the input. */
  length: number;
}

const TLDS: ReadonlySet<string> = new Set(TLD_DATA.split(' '));

/** TLDs nobody writes as an ordinary word, so a capital letter does not mean a new sentence. */
const CLASSIC_TLDS = new Set(['com', 'net', 'org', 'info', 'biz']);

/**
 * TLDs that are usually something else in prose: file extensions, the French gender-neutral
 * ending (`étudiant.es`), and everyday words of ccTLDs with few or no IDNs (`été.et puis`).
 * They need a URL, an email address, or a path to count.
 */
const UNLIKELY_TLDS = new Set(
  'md mov ps py rs sh so zip es am as do et in la me my to us'.split(' '),
);

/** Non-ASCII TLDs that are abbreviations. The others (`ایران`, `みんな`, `сайт`) are plain words. */
const ABBREVIATED_IDN_TLDS = new Set(
  'рф рус бел укр срб мкд бг ею қаз ευ ελ გე'.split(' ').map((t) => t.normalize('NFC')),
);

const RUN_RE = /[\p{L}\p{M}\p{N}\p{Cf}_.-]+/gu;
const CJK_RE = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+$/u;
const ACE_RE = /(?:^|\.)xn--/i;
const FORMAT_RE = /\p{Cf}/gu;
/** Stress, length, and tone marks of phonetic notation (not the Hawaiian okina U+02BB or U+02BC). */
const PHONETIC_MARK_RE = /[\u02b0-\u02b8\u02c6-\u02ff]/;
const PHONETIC_LETTER_RE = /[\u0250-\u02af]/;

/** The ASCII hostname the browser would connect to, or null if it refuses the name. */
function browserAscii(host: string): string | null {
  try {
    return new URL(`http://${host}`).hostname;
  } catch {
    return null;
  }
}

/** True if the label (Unicode or `xn--`) is a top-level domain in IANA's root zone. */
export function isKnownTld(label: string): boolean {
  const tld = label.replace(FORMAT_RE, '').toLowerCase();
  if (!tld) return false;
  if (/^[\x00-\x7f]+$/.test(tld)) return TLDS.has(tld);
  const ascii = browserAscii(`a.${tld}`);
  return ascii !== null && TLDS.has(ascii.slice(2));
}

/** Whether `label` can be the first word of the sentence that follows `previous`. */
function startsSentence(label: string, previous: string): boolean {
  if (/^\p{Lu}/u.test(label)) return true;
  const ascii = /[a-z]/i;
  return ascii.test(label) !== ascii.test(previous);
}

function mixesLatinAndCyrillic(label: string): boolean {
  let mask = 0;
  for (const ch of label) mask |= scriptBitForCodePoint(ch.codePointAt(0)!);
  return (mask & ScriptBit.Latin) !== 0 && (mask & ScriptBit.Cyrillic) !== 0;
}

/** For a valid name with no URL around it: is it prose, notation, or code rather than a domain? */
function readsAsText(labels: string[], after: string): boolean {
  if (after.startsWith('(')) return true;
  const name = labels.join('.');
  const tldRaw = labels[labels.length - 1]!;
  const tld = tldRaw.toLowerCase();
  const sld = labels[labels.length - 2]!;
  const sldLength = [...sld].length;
  const cjk = CJK_RE.test(sld);

  if (PHONETIC_MARK_RE.test(name)) return true;
  if (PHONETIC_LETTER_RE.test(name) && !(CLASSIC_TLDS.has(tld) && sldLength >= 4)) return true;
  if (sldLength < 3 && !cjk) return true;
  // Nobody mixes these alphabets in one word by accident: that is a lookalike.
  if (mixesLatinAndCyrillic(sld)) return false;
  if (UNLIKELY_TLDS.has(tld)) return true;

  if (/[^\x00-\x7f]/.test(tld)) return !ABBREVIATED_IDN_TLDS.has(tld);
  // "Montréal.It was" is a new sentence; "Müller.Com" is a domain.
  if (/^[A-Z][a-z]+$/.test(tldRaw)) return !(CLASSIC_TLDS.has(tld) && /^\p{Lu}/u.test(labels[0]!));
  // ".NET" after a word that is not in capitals is the framework.
  if (/^[A-Z]+$/.test(tldRaw)) return !/^[^\p{Ll}]*\p{Lu}[^\p{Ll}]*$/u.test(sld);
  return tld === 'net' && cjk;
}

function matchAt(text: string, start: number, raw: string, urlsOnly: boolean): DomainMatch | null {
  const before = text.slice(Math.max(0, start - 12), start);
  // `https:\/\/` is how JSON inside scripts writes it.
  const isUrl = /https?:\\?\/\\?\/$/i.test(before);
  if (urlsOnly && !isUrl) return null;

  // Drop what follows the domain when the space after a full stop is missing:
  // "раypal.com.Then", "münchen.de.سلام".
  const labels = raw.split('.');
  while (labels.length >= 2) {
    const last = labels[labels.length - 1]!;
    const previous = labels[labels.length - 2]!;
    const known = isKnownTld(last);
    const newSentence = startsSentence(last, previous);
    if (known && !(labels.length > 2 && newSentence && !isUrl && isKnownTld(previous))) break;
    if (!known && !isUrl && !newSentence) return null;
    labels.pop();
  }
  if (labels.length < 2) return null;

  const name = labels.join('.');
  if (!/[^\x00-\x7f]/.test(name) && !ACE_RE.test(name)) return null;
  if (labels.some((l) => /^-|-$/.test(l)) || labels.slice(-2).some((l) => l.includes('_'))) {
    return null;
  }

  // Hidden characters inside a name are a finding, not a reason to skip it, so they are
  // left out of the validity check and kept in the reported hostname.
  const visible = name.replace(FORMAT_RE, '');
  const ascii = browserAscii(visible);
  if (!ascii || ascii.length > 253 || ascii.split('.').some((l) => !l || l.length > 63)) {
    return null;
  }
  // Fullwidth and similar forms that the browser maps to plain ASCII are not IDNs.
  if (visible === name && !ACE_RE.test(ascii)) return null;

  const after = text.slice(start + name.length, start + name.length + 8);
  const explicit =
    isUrl ||
    ACE_RE.test(name) ||
    /[\p{L}\p{N}.+_-]@$/u.test(before) ||
    (labels.length > 2 && /^www$/i.test(labels[0]!)) ||
    /^(?::\d{2,5})?\/[a-z0-9_~%?#-]/i.test(after);
  if (!explicit && readsAsText(labels, after)) return null;

  return { host: name.toLowerCase(), index: start, length: name.length };
}

/**
 * Internationalized domain names (non-ASCII or `xn--`) written in plain text, in order.
 * ASCII-only names are left out: they cannot be homographs.
 * With `urlsOnly`, only names that follow `http://` or `https://` count.
 */
export function findDomains(text: string, { urlsOnly = false } = {}): DomainMatch[] {
  const found: DomainMatch[] = [];
  for (const run of text.matchAll(RUN_RE)) {
    const s = run[0];
    if (!s.includes('.') || (!/[^\x00-\x7f]/.test(s) && !/xn--/i.test(s))) continue;
    for (const piece of s.matchAll(/[^.]+(?:\.[^.]+)+/g)) {
      const lead = /^[\p{Cf}_-]*/u.exec(piece[0])![0].length;
      const raw = piece[0].slice(lead).replace(/[\p{Cf}_-]+$/u, '');
      if (raw.length > 512) continue;
      const match = matchAt(text, run.index + piece.index + lead, raw, urlsOnly);
      if (match) found.push(match);
    }
  }
  return found;
}
