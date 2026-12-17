import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { Button } from '@/components/ui/button';
import { normalizeHex, readableTextOn } from '@/lib/color';
import { DEFAULT_SETTINGS } from '@/lib/storage';
import { cn } from '@/lib/utils';

const PRESETS = [
  ['Yellow', DEFAULT_SETTINGS.highlightColor],
  ['Orange', '#ff9f0a'],
  ['Red', '#ff1a1a'],
  ['Pink', '#ff5fa2'],
  ['Purple', '#8b5cf6'],
  ['Blue', '#2f81f7'],
  ['Teal', '#14b8a6'],
  ['Green', '#4ade80'],
] as const;

interface HighlightColorProps {
  color: string;
  onApply: (color: string) => void;
}

/** Color picker with a sample page; nothing changes on real pages until Apply. */
export function HighlightColor({ color, onApply }: HighlightColorProps) {
  const [open, setOpen] = useState(false);
  // Kept as typed: expanding "#8b5" here would rewrite the field in the middle of "#8b5cf6".
  const [typed, setTyped] = useState(color);
  const draft = normalizeHex(typed) ?? color;

  const toggle = () => {
    setTyped(color);
    setOpen(!open);
  };

  return (
    <div className="rounded-2xl border border-border bg-card">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="highlight-color-panel"
        className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl px-4 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0">
          <span className="block font-semibold">Highlight color</span>
          <span className="block text-xs text-muted-foreground">
            Pick a color and preview it before you apply it.
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span
            className="size-6 rounded-md border border-border"
            style={{ backgroundColor: color }}
          />
          <span className="font-mono text-xs text-muted-foreground">{color}</span>
          <ChevronDown
            className={cn(
              'size-4 text-muted-foreground transition-transform duration-200',
              open && 'rotate-180',
            )}
          />
        </span>
      </button>

      {open && (
        <div id="highlight-color-panel" className="border-t border-border p-4">
          <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
            <div className="flex flex-col gap-3">
              <HexColorPicker
                color={draft}
                onChange={setTyped}
                style={{ width: '100%', height: 168 }}
              />
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Hex
                <HexColorInput
                  color={typed}
                  onChange={setTyped}
                  prefixed
                  aria-label="Hex color"
                  spellCheck={false}
                  className="h-9 w-full min-w-0 rounded-lg border border-border bg-background px-3 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <div className="grid grid-cols-8 gap-1.5" role="group" aria-label="Preset colors">
                {PRESETS.map(([name, value]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTyped(value)}
                    aria-label={name}
                    aria-pressed={draft === value}
                    title={name}
                    className="flex aspect-square cursor-pointer items-center justify-center rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    style={{ backgroundColor: value, color: readableTextOn(value) }}
                  >
                    {draft === value && <Check className="size-3" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-xs text-muted-foreground">Preview</p>
              <SamplePage color={draft} className="bg-white text-neutral-900" link="#1a56db" />
              <SamplePage
                color={draft}
                className="bg-neutral-900 text-neutral-100"
                link="#8ab4f8"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mr-auto"
              onClick={() => setTyped(DEFAULT_SETTINGS.highlightColor)}
            >
              Use default
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={toggle}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={draft === color}
              onClick={() => {
                onApply(draft);
                setOpen(false);
              }}
            >
              Apply
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** A made-up page excerpt: an ASCII link stays plain, the IDN finds are painted. */
function SamplePage({
  color,
  className,
  link,
}: {
  color: string;
  className: string;
  link: string;
}) {
  const find = { backgroundColor: color, color: readableTextOn(color) };
  const underline = 'underline underline-offset-2';
  return (
    <div
      className={cn(
        'flex-1 rounded-xl border border-border p-3 text-[13px] leading-relaxed',
        className,
      )}
    >
      Pay with{' '}
      <span className={underline} style={find}>
        {'p\u0430ypal.com'}
      </span>{' '}
      or read the{' '}
      <span className={underline} style={{ color: link }}>
        example.com
      </span>{' '}
      guide. Our shop in Munich is <span style={find}>münchen.de</span>.
    </div>
  );
}
