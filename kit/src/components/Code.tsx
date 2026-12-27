import { useEffect, useState } from 'react';
import { cx } from '../lib/cx';
import { IconButton } from './Button';
import './rich.css';

/** Copies a text and says so for a moment. */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return undefined;
    const timer = setTimeout(() => setState('idle'), 1800);
    return () => clearTimeout(timer);
  }, [state]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('done');
    } catch {
      setState('failed');
    }
  };
  return (
    <>
      <IconButton size="sm" icon={state === 'done' ? 'check' : state === 'failed' ? 'alert' : 'copy'} label={label} onClick={() => void copy()} />
      <span className="ui-hidden" role="status">
        {state === 'done' ? 'Copied' : state === 'failed' ? 'Could not copy' : ''}
      </span>
    </>
  );
}

export type CodeProps = {
  code: string;
  /** The name of the file, or what the code does. */
  title?: string;
  /** Numbers beside the lines. */
  numbered?: boolean;
  /** Lines to point at, from 1. */
  marked?: number[];
  className?: string;
};

/** Code to read or to copy. Long lines scroll inside the block. */
export function Code({ code, title, numbered = false, marked = [], className }: CodeProps) {
  const lines = code.replace(/\n$/, '').split('\n');
  return (
    <figure className={cx('ui-code', className)}>
      <div className="ui-code-head">
        <figcaption>{title ?? 'Code'}</figcaption>
        <CopyButton text={code} label={`Copy ${title ?? 'code'}`} />
      </div>
      <pre className="ui-code-body" tabIndex={0} aria-label={title ?? 'Code'} role="region">
        <code>
          {lines.map((line, index) => (
            <span key={index} className="ui-code-line" data-marked={marked.includes(index + 1) ? '' : undefined}>
              {numbered ? (
                <span className="ui-code-number" aria-hidden="true">
                  {index + 1}
                </span>
              ) : null}
              <span>{line || ' '}</span>
              {'\n'}
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}

export type TerminalLine = { text: string; /** `input` is what was typed; it gets the prompt. */ kind?: 'input' | 'output' | 'success' | 'error' };

/** A session in a terminal. It stays dark in both themes. */
export function Terminal({ lines, title = 'Terminal', className }: { lines: TerminalLine[]; title?: string; className?: string }) {
  const typed = lines.filter((line) => line.kind === 'input').map((line) => line.text);
  return (
    <figure className={cx('ui-code', className)} data-theme="dark">
      <div className="ui-code-head">
        <figcaption>{title}</figcaption>
        {typed.length ? <CopyButton text={typed.join('\n')} label={`Copy commands of ${title}`} /> : null}
      </div>
      <pre className="ui-code-body" tabIndex={0} aria-label={title} role="region">
        <code>
          {lines.map((line, index) => (
            <span key={index} className="ui-code-line" data-kind={line.kind ?? 'output'}>
              {line.kind === 'input' ? (
                <span className="ui-code-prompt" aria-hidden="true">
                  ${' '}
                </span>
              ) : null}
              <span>{line.text || ' '}</span>
              {'\n'}
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}
