import { describe, expect, it } from 'vitest';
import { findDomains, isKnownTld } from '@punyguard/core';

const hosts = (text: string) => findDomains(text).map((d) => d.host);

describe('findDomains: sentences are not domains', () => {
  it.each([
    // Reported false positives (screenshots from GitHub, Kaggle, and a Persian site).
    ['IPA', 'ˈoʊ.pən'],
    ['IPA', 'ˈviː.taɪ'],
    ['IPA', 'thɪɾ.kɪ.jɛ tɪɾ.kɪ.jɛ daː.xʊ.jaː.niː dɛ.moːk.ɾaː.tiːk'],
    ['Persian', 'این یک متن است.سلام.روشی دیگر'],
    // Missing space after a full stop, including next words that are real TLDs.
    ['Persian + TLD word', 'به خانه رفتم.ایران کشور زیبایی است'],
    ['Persian + TLD word', 'خرید کردم.بازار شلوغ بود'],
    ['Arabic', 'ذهبت إلى البيت.ثم نمت'],
    ['Arabic + TLD word', 'هذا صحيح.موقع جميل'],
    ['Kurdish (Sorani)', 'من دەڕۆم.ئەو دێت'],
    ['Kurdish (Kurmanji)', 'Ez diçim.Ew tê'],
    ['Urdu', 'میں گھر گیا.پاکستان خوبصورت ہے'],
    ['Hebrew', 'הלכתי הביתה.ישראל יפה'],
    ['Russian', 'Это конец.Начало'],
    ['Russian + TLD word', 'мы сделали.сайт работает'],
    ['Russian abbreviation', 'и т.д. и т.п. т.е.'],
    ['Greek', 'Τέλος.Αρχή'],
    ['Hindi', 'यह अच्छा है.भारत सुंदर है'],
    ['Chinese', '我们去了北京.中国很大'],
    ['Chinese', '你好.世界'],
    ['Japanese', 'そうです.みんな来た'],
    ['Thai', 'สวัสดี.ไทย ดี'],
    ['French', 'Il est né à Montréal.In 2020'],
    ['English', 'I met my fiancé.It was great'],
    ['English', 'so naïve.So what'],
    ['Portuguese', 'comi pão.Com queijo'],
    ['French inclusive', 'les étudiant.es et employé.es'],
    ['French', 'un été.et puis'],
    ['.NET', '我使用.NET 开发, 使用.net core'],
    // IPA syllables that happen to end in a ccTLD.
    ['IPA + ccTLD', 'dɛ.mo ˈvi.la ʃi.ma kæ.bɪ.net'],
    // Files and code.
    ['file', 'résumé.md données.py café.rs'],
    ['code', 'größe.map(x)'],
    ['numbers', '٣.٥ 1.2.3 v１.０'],
    // Not valid hostnames.
    ['bidi rule', 'abcسلام.com'],
    ['leading mark', '\u0301a-b\u0301.-com'],
    ['hyphen', 'münchen-.de'],
    ['fake TLD', 'paypal.соm'],
  ])('%s: %s', (_kind, text) => {
    expect(hosts(text)).toEqual([]);
  });
});

describe('findDomains: real domains', () => {
  it.each([
    ['Visit раypal.com today', ['раypal.com']],
    ['раypal.com.', ['раypal.com']],
    ['wait...раypal.com!', ['раypal.com']],
    ['Раypal.Com and РАYPAL.COM', ['раypal.com', 'раypal.com']],
    ['ɡoogle.com', ['ɡoogle.com']],
    ['раypal.zip', ['раypal.zip']],
    ['xn--pple-43d.com', ['xn--pple-43d.com']],
    ['besuche münchen.de, österreich.at', ['münchen.de', 'österreich.at']],
    ['сайт пример.рф открыт', ['пример.рф']],
    ['点看.com and 例え.jp', ['点看.com', '例え.jp']],
    ['به مثال.com بروید', ['مثال.com']],
    ['سایت می\u200cروم.com خوب است', ['می\u200cروم.com']],
    // A word-like IDN TLD counts with evidence: a URL, www, a path, or an email.
    ['به https://مثال.ایران بروید', ['مثال.ایران']],
    ['به www.مثال.ایران بروید', ['www.مثال.ایران']],
    ['به مثال.ایران/fa بروید', ['مثال.ایران']],
    ['info@مثال.ایران', ['مثال.ایران']],
    ['https://españa.es/', ['españa.es']],
    // The next sentence is cut off.
    ['Go to раypal.com.Then pay', ['раypal.com']],
    ['Go to раypal.com.It works', ['раypal.com']],
    ['به münchen.de.سلام', ['münchen.de']],
    ['http://مثال.com.ایران', ['مثال.com.ایران']],
    ['https://example.com.سلام', []],
    // Hidden characters stay visible to the analyzer; surrounding direction marks do not.
    ['pay\u200bpal.com', ['pay\u200bpal.com']],
    ['pay\u202epal.com', ['pay\u202epal.com']],
    ['\u202aраypal.com\u202c', ['раypal.com']],
    ['example.com github.io', []],
  ])('%s', (text, expected) => {
    expect(hosts(text)).toEqual(expected);
  });

  it('reports exact offsets', () => {
    const text = '😀 سلام \u200fРаypal.com.Then';
    const [m] = findDomains(text);
    expect(text.slice(m!.index, m!.index + m!.length)).toBe('Раypal.com');
  });

  it('stays linear on long unbroken text', () => {
    const started = performance.now();
    findDomains('ä'.repeat(300_000) + '.' + 'ä'.repeat(300_000));
    findDomains('ä.'.repeat(200_000));
    expect(performance.now() - started).toBeLessThan(1000);
  });
});

describe('isKnownTld', () => {
  it('knows ASCII, Unicode, and xn-- TLDs', () => {
    for (const t of ['com', 'COM', 'рф', 'ایران', 'xn--p1ai']) expect(isKnownTld(t)).toBe(true);
    for (const t of ['روشی', 'taɪ', 'соm', 'local', '']) expect(isKnownTld(t)).toBe(false);
  });
});
