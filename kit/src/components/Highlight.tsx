import { type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { foldText } from '../lib/format';
import './reading.css';

type Folded = { text: string; starts: number[]; ends: number[] };

// Folds one base letter with its combining marks at a time, keeping the span each folded character came from.
function foldWithMap(text: string): Folded {
  let folded = '';
  const starts: number[] = [];
  const ends: number[] = [];
  let index = 0;
  while (index < text.length) {
    const base = String.fromCodePoint(text.codePointAt(index) ?? 0);
    let end = index + base.length;
    while (end < text.length) {
      const mark = text.codePointAt(end) ?? 0;
      if (mark < 0x300 || mark > 0x36f) break;
      end += String.fromCodePoint(mark).length;
    }
    const piece = foldText(text.slice(index, end));
    for (let at = 0; at < piece.length; at++) {
      folded += piece[at];
      starts.push(index);
      ends.push(end);
    }
    index = end;
  }
  return { text: folded, starts, ends };
}

// Literal terms, never a regular expression, so characters such as "." and "(" match themselves.
function matchRanges(text: string, query: string): Array<[number, number]> {
  // Each term folds the same way as the text, so a letter that folds differently at the end of a word still matches.
  const terms = query
    .trim()
    .split(/\s+/)
    .map((term) => foldWithMap(term).text)
    .filter(Boolean);
  if (!terms.length || !text) return [];
  const folded = foldWithMap(text);
  const ranges: Array<[number, number]> = [];
  for (const term of terms) {
    let from = 0;
    while (from <= folded.text.length - term.length) {
      const at = folded.text.indexOf(term, from);
      if (at < 0) break;
      ranges.push([folded.starts[at] ?? 0, folded.ends[at + term.length - 1] ?? 0]);
      from = at + 1;
    }
  }
  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged: Array<[number, number]> = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([range[0], range[1]]);
  }
  return merged;
}

export type HighlightProps = {
  /** The text to show, unchanged. */
  text: string;
  /** One or more words to mark, without regard to case or accents. */
  query: string;
  className?: string;
};

/** Text with every match of a search marked, keeping the original spelling and accents. */
export function Highlight({ text, query, className }: HighlightProps) {
  const ranges = matchRanges(text, query);
  const parts: ReactNode[] = [];
  let at = 0;
  ranges.forEach(([start, end], index) => {
    if (start > at) parts.push(text.slice(at, start));
    parts.push(
      <mark key={`${start}-${index}`} className="ui-highlight-mark">
        {text.slice(start, end)}
      </mark>,
    );
    at = end;
  });
  if (at < text.length) parts.push(text.slice(at));
  return <span className={cx('ui-highlight', className)}>{parts}</span>;
}
