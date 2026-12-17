import { readableTextOn } from '@/lib/color';

/** Must match `::highlight()` and the attribute selector in entrypoints/content/style.css. */
const NAME = 'punyguard-find';
const ATTR = 'data-punyguard-find';

export interface Finds {
  /** Text to paint: domain names in text, and the text of links to IDN hosts. */
  ranges: Range[];
  /** Elements to outline: frames, and the images of links without text. */
  boxes: Element[];
}

// Safari before 17.2 and Chromium before 105 cannot paint ranges without changing the page.
const registry = typeof CSS !== 'undefined' && 'highlights' in CSS ? CSS.highlights : null;

/**
 * Paint the finds in `color`, or clear them when `color` is null.
 * Text is painted with the CSS Custom Highlight API, so the page's DOM stays as it is.
 */
export function paintFinds({ ranges, boxes }: Finds, color: string | null) {
  const root = document.documentElement;
  const outlined = new Set<Element>(color ? boxes : []);

  if (color && ranges.length && !registry) {
    for (const range of ranges) {
      const link = range.startContainer.parentElement?.closest('a[href]');
      if (link) outlined.add(link);
    }
  }
  document.querySelectorAll(`[${ATTR}]`).forEach((el) => {
    if (!outlined.has(el)) el.removeAttribute(ATTR);
  });
  outlined.forEach((el) => el.setAttribute(ATTR, ''));

  if (color && ranges.length && registry) {
    const highlight = new Highlight();
    ranges.forEach((r) => highlight.add(r));
    registry.set(NAME, highlight);
  } else {
    registry?.delete(NAME);
  }

  if (color && (ranges.length || outlined.size)) {
    root.style.setProperty(`--${NAME}-bg`, color);
    root.style.setProperty(`--${NAME}-fg`, readableTextOn(color));
  } else {
    root.style.removeProperty(`--${NAME}-bg`);
    root.style.removeProperty(`--${NAME}-fg`);
  }
}
