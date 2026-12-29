import { useEffect, useRef, useState } from 'react';
import { Accordion } from '../components/Accordion';
import { Button } from '../components/Button';
import { Code, CopyButton, Terminal } from '../components/Code';
import { CommandPalette } from '../components/CommandPalette';
import { EmptyState } from '../components/EmptyState';
import { Stack, Text } from '../components/Primitives';
import { Band } from '../components/site/Band';
import { StepsBlock } from '../components/site/Features';
import { Hero } from '../components/site/Hero';
import { Tabs } from '../components/Tabs';
import { PageState, type PageStateProps } from './PageState';
import './examples.css';
import './DeveloperLanding.css';

const TITLE = 'Explore the messaging API';

export type DeveloperLandingProps = PageStateProps & {
  samples: { id: string; label: string; read: string; write: string }[];
  steps: { title: string; text: string }[];
  topics: { id: string; question: string; answer: string }[];
};

export function DeveloperLanding({ loading, error, onRetry, samples, steps, topics }: DeveloperLandingProps) {
  const [picked, setPicked] = useState<string>();
  const [open, setOpen] = useState<string[]>([]);
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState<string | null>(null);
  const questions = useRef<HTMLDivElement>(null);

  const ready = !loading && !error && samples.length > 0;
  const searchable = ready && topics.length > 0;
  const sample = samples.find((entry) => entry.id === picked) ?? samples[0];

  // What was picked does not come back after its data has gone.
  if (picked !== undefined && !samples.some((entry) => entry.id === picked)) setPicked(undefined);
  if (open.some((id) => !topics.some((topic) => topic.id === id))) setOpen(open.filter((id) => topics.some((topic) => topic.id === id)));
  if (searching && !searchable) setSearching(false);

  // On the window and before the document: a page around this one must not open its own search as well.
  useEffect(() => {
    if (!searchable) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) setSearching((shown) => !shown);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [searchable]);

  // Runs after the palette has given the focus back, so the chosen question keeps it.
  useEffect(() => {
    if (found === null || searching) return;
    const index = topics.findIndex((topic) => topic.id === found);
    questions.current?.querySelectorAll<HTMLButtonElement>('button[aria-expanded]')[index]?.focus();
    setFound(null);
  }, [found, searching, topics]);

  if (loading || error) {
    return (
      <Band>
        <PageState title={TITLE} loading={loading} error={error} onRetry={onRetry} />
      </Band>
    );
  }
  if (!sample) {
    return (
      <Band>
        <Text as="h1" size="title">
          {TITLE}
        </Text>
        <EmptyState icon="terminal" title="No samples available." />
      </Band>
    );
  }

  return (
    <>
      <Hero
        layout="split"
        eyebrow="Example only"
        title={TITLE}
        note="Illustrative API. No requests are sent."
        actions={
          topics.length > 0 ? (
            <Button variant="light" icon="search" onClick={() => setSearching(true)}>
              Search topics
            </Button>
          ) : undefined
        }
        small={topics.length > 0 ? <span className="ui-developers-keys">Or press ⌘K or Ctrl+K.</span> : undefined}
        media={
          <Terminal
            title="Local preview"
            lines={[
              { kind: 'input', text: sample.read },
              { kind: 'output', text: 'Hello' },
            ]}
          />
        }
      />
      <Band title="Read and write" align="start">
        <Tabs
          label="Language"
          variant="pill"
          value={sample.id}
          onChange={setPicked}
          items={samples.map((entry) => ({
            value: entry.id,
            label: entry.label,
            content: (
              <Stack gap={12}>
                <div className="ui-developers-code">
                  <Code title="Read" code={entry.read} />
                  <Code title="Write" code={entry.write} />
                </div>
                <div className="ui-example-row">
                  <Text as="span" size="small" tone="muted" aria-hidden="true">
                    Copy both
                  </Text>
                  <CopyButton label="Copy both" text={`${entry.read}\n${entry.write}`} />
                </div>
              </Stack>
            ),
          }))}
        />
      </Band>
      {steps.length > 0 ? (
        <Band tone="box" title="How it works" align="start">
          <StepsBlock items={steps} />
        </Band>
      ) : null}
      <Band>
        <div className="ui-developers-topics" ref={questions}>
          <Text as="p" size="eyebrow" tone="accent">
            Questions
          </Text>
          {topics.length > 0 ? (
            <Accordion single level={2} value={open} onChange={setOpen} items={topics.map((topic) => ({ value: topic.id, title: topic.question, content: topic.answer }))} />
          ) : (
            <EmptyState size="sm" icon="help" title="No topics available." />
          )}
        </div>
      </Band>
      <CommandPalette
        open={searching}
        onOpenChange={setSearching}
        hotkey={false}
        placeholder="Search topics"
        commands={topics.map((topic) => ({
          id: topic.id,
          label: topic.question,
          keywords: topic.answer,
          onSelect: () => {
            setOpen([topic.id]);
            setFound(topic.id);
          },
        }))}
      />
    </>
  );
}
