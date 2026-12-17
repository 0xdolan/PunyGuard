import { extractHostnamesFromHtml, findDomains } from '@punyguard/core';
import { paintFinds, type Finds } from '@/lib/highlighter';
import { getSettings, watchSettings, type PunyGuardSettings } from '@/lib/storage';
import './style.css';

const URL_ELEMENTS =
  'a[href], script[src], iframe[src], embed[src], object[data], link[href], form[action], img[src]';
const NOT_RENDERED = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TEXTAREA']);

/** Hostnames used by elements, and the links and frames that lead to an IDN. */
function scanElements(hosts: Set<string>, finds: Finds) {
  document.querySelectorAll(URL_ELEMENTS).forEach((el) => {
    const attr =
      el.getAttribute('href') ||
      el.getAttribute('src') ||
      el.getAttribute('data') ||
      el.getAttribute('action');
    if (!attr) return;
    try {
      const url = new URL(attr, location.href);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
      hosts.add(url.hostname);
      // Links within an IDN site are not finds; the badge already rates the site itself.
      if (!/(^|\.)xn--/.test(url.hostname) || url.hostname === location.hostname) return;
      if (el.tagName === 'IFRAME') {
        finds.boxes.push(el);
      } else if (el instanceof HTMLAnchorElement) {
        if (el.textContent?.trim()) {
          const range = document.createRange();
          range.selectNodeContents(el);
          finds.ranges.push(range);
        } else {
          // An inline link's own box does not wrap a taller image in Firefox.
          finds.boxes.push(el.querySelector('img, svg, video') ?? el);
        }
      }
    } catch {
      /* ignore */
    }
  });
}

/** Internationalized domain names written in the page's text. */
function scanText(hosts: Set<string>, finds: Finds) {
  if (!document.body) return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const text = node.data;
    if (!text.includes('.') || !/[^\x00-\x7f]|xn--/i.test(text)) continue;
    if (NOT_RENDERED.has(node.parentElement?.tagName ?? '')) continue;
    for (const { host, index, length } of findDomains(text)) {
      hosts.add(host);
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + length);
      finds.ranges.push(range);
    }
  }
}

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  allFrames: true,

  async main() {
    let settings = await getSettings();
    if (!settings.enabled) return;
    if (!settings.scanIframes && window !== window.top) return;

    let finds: Finds = { ranges: [], boxes: [] };
    const paint = (s: PunyGuardSettings) =>
      paintFinds(finds, s.enabled && s.highlightEnabled ? s.highlightColor : null);

    const collect = () => {
      const hosts = new Set<string>([location.hostname]);
      finds = { ranges: [], boxes: [] };
      scanElements(hosts, finds);
      scanText(hosts, finds);
      const sample = document.documentElement?.innerHTML?.slice(0, 250_000) ?? '';
      extractHostnamesFromHtml(sample).forEach((h) => hosts.add(h));
      paint(settings);

      void browser.runtime.sendMessage({
        type: 'PAGE_HOSTS',
        hosts: [...hosts],
        pageHost: location.hostname,
      });
    };

    collect();
    watchSettings((next) => {
      settings = next;
      paint(settings);
    });

    let timer: ReturnType<typeof setTimeout> | null = null;
    const obs = new MutationObserver(() => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        collect();
      }, 1200);
    });
    obs.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['href', 'src', 'action', 'data'],
    });
  },
});
