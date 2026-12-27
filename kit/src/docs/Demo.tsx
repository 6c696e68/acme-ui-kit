import { useId, useState, type ReactNode } from 'react';
import { IconButton } from '../components/Button';
import { Text } from '../components/Primitives';
import { cx } from '../lib/cx';
import './docs.css';

export type DocPageProps = { title: string; lead: ReactNode; children: ReactNode };

/** One page of the documentation: a title, a lead, then sections. */
export function DocPage({ title, lead, children }: DocPageProps) {
  return (
    <article className="doc-page">
      <header className="doc-head">
        <Text size="title" as="h1">
          {title}
        </Text>
        <p className="doc-lead">{lead}</p>
      </header>
      {children}
    </article>
  );
}

export type SectionProps = { title: string; note?: ReactNode; children: ReactNode };

/** A titled part of a documentation page. */
export function Section({ title, note, children }: SectionProps) {
  const id = useId();
  return (
    <section className="doc-section" aria-labelledby={id}>
      <div className="doc-section-head">
        <Text size="heading" as="h2" id={id}>
          {title}
        </Text>
        {note ? <p className="doc-note">{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

export type ExampleProps = {
  title?: string;
  /** The code that gives this example, shown on request. */
  code?: string;
  /** How the preview lays out its children. */
  layout?: 'row' | 'column' | 'block' | 'center';
  /** The preview touches the frame (page-like examples). */
  flush?: boolean;
  /** The preview sits on the page colour instead of a surface. */
  well?: boolean;
  /** A theme of its own for this example. */
  theme?: 'light' | 'dark';
  children: ReactNode;
  className?: string;
};

/** A live example in a frame, with its code behind a button. */
export function Example({ title, code, layout = 'row', flush, well, theme, children, className }: ExampleProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cx('doc-example', className)} data-theme={theme}>
      {title || code ? (
        <div className="doc-example-bar">
          <span className="doc-example-title">{title}</span>
          {code ? <IconButton icon="code" size="sm" label={open ? 'Hide code' : 'Show code'} aria-expanded={open} onClick={() => setOpen(!open)} /> : null}
        </div>
      ) : null}
      <div className="doc-preview" data-layout={layout} data-flush={flush ? '' : undefined} data-well={well ? '' : undefined}>
        {children}
      </div>
      {code && open ? <CodeBlock code={code} /> : null}
    </div>
  );
}

/** Source code with a copy button. */
export function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false); // no clipboard access: the code can still be selected by hand
    }
  };
  return (
    <pre className="doc-code">
      <IconButton className="doc-code-copy" icon={copied ? 'check' : 'copy'} size="sm" label={copied ? 'Copied' : 'Copy code'} onClick={copy} />
      <code>{code.trim()}</code>
    </pre>
  );
}
