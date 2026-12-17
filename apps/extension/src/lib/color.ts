/** `#rgb` or `#rrggbb` as lowercase `#rrggbb`, or null if it is not a hex color. */
export function normalizeHex(input: string): string | null {
  const hex = input.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(hex)) return `#${[...hex].map((c) => c + c).join('')}`;
  return /^[0-9a-f]{6}$/.test(hex) ? `#${hex}` : null;
}

/** Black or white, whichever has the higher WCAG contrast on `hex` (`#rrggbb`). */
export function readableTextOn(hex: string): '#000000' | '#ffffff' {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Contrast with black beats contrast with white above this luminance.
  return (luminance + 0.05) ** 2 > 1.05 * 0.05 ? '#000000' : '#ffffff';
}
