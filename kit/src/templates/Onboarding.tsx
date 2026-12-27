import { useRef, useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { List, ListRow } from '../components/List';
import { Stack, Tile } from '../components/Primitives';
import { Progress } from '../components/Progress';
import { PageHeader } from '../components/Shell';
import type { IconName } from '../components/Icon';

export type StartTask = { id: string; title: string; text: string; icon: IconName; done: boolean; action: string; href?: string };

export type OnboardingProps = {
  name: string;
  tasks: StartTask[];
  /** Somebody ticked a task off without going there. */
  onDone: (id: string) => void;
  /** Where it goes on when all is done, or when the rest is left for later. */
  homeHref: string;
};

/** The first things to do in a new workspace. */
export function Onboarding({ name, tasks, onDone, homeHref }: OnboardingProps) {
  const [list, setList] = useState(tasks);
  const progress = useRef<HTMLDivElement>(null);
  const done = list.filter((task) => task.done).length;
  const next = list.find((task) => !task.done);
  const finish = (id: string) => {
    // The button that was pressed goes away; the focus goes to how far it is.
    progress.current?.focus();
    setList((before) => before.map((task) => (task.id === id ? { ...task, done: true } : task)));
    onDone(id);
  };
  return (
    <Stack gap={20} className="ui-narrow">
      <PageHeader
        title={`Welcome, ${name.split(' ')[0]}`}
        note="A few things, and the workspace is yours."
        actions={
          next ? (
            <Button variant="ghost" href={homeHref}>
              Later
            </Button>
          ) : null
        }
      />
      <div ref={progress} tabIndex={-1} className="ui-start-progress">
        <Progress label={`${done} of ${list.length} done`} value={done} max={Math.max(1, list.length)} />
      </div>
      {next ? null : (
        <Card>
          <EmptyState
            icon="check-circle"
            title="All set"
            action={
              <Button variant="primary" href={homeHref}>
                Open the workspace
              </Button>
            }
          >
            You can change all of it later in the settings.
          </EmptyState>
        </Card>
      )}
      <Card flush>
        <List inset>
          {list.map((task) => (
            <ListRow
              key={task.id}
              leading={<Tile icon={task.done ? 'check' : task.icon} tone={task.done ? 'positive' : task === next ? 'accent' : 'soft'} />}
              title={task.title}
              description={task.done ? 'Done' : task.text}
              trailing={
                task.done ? null : (
                  <Stack direction="row" gap={6}>
                    {task.href ? (
                      <Button size="sm" variant={task === next ? 'primary' : 'secondary'} href={task.href}>
                        {task.action}
                      </Button>
                    ) : null}
                    <Button size="sm" variant={task.href ? 'ghost' : task === next ? 'primary' : 'secondary'} onClick={() => finish(task.id)} aria-label={task.href ? `Done: ${task.title}` : undefined}>
                      {task.href ? 'Done' : task.action}
                    </Button>
                  </Stack>
                )
              }
            />
          ))}
        </List>
      </Card>
    </Stack>
  );
}
