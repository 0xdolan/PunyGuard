import { describe, expect, it } from 'vitest';
import { normalizeHex, readableTextOn } from '@/lib/color';

describe('highlight color', () => {
  it('normalizes hex colors and rejects anything else', () => {
    expect(normalizeHex('#FFD60A')).toBe('#ffd60a');
    expect(normalizeHex('f0a')).toBe('#ff00aa');
    for (const bad of ['', '#ffff', 'red', '#12345g', 'url(x)'])
      expect(normalizeHex(bad)).toBeNull();
  });

  it('picks the readable text color', () => {
    expect(readableTextOn('#ffd60a')).toBe('#000000');
    expect(readableTextOn('#ffffff')).toBe('#000000');
    expect(readableTextOn('#000000')).toBe('#ffffff');
    expect(readableTextOn('#1e3a8a')).toBe('#ffffff');
  });
});
