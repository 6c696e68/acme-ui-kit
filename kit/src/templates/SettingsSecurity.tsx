import { useState } from 'react';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Switch } from '../components/Choice';
import { CopyButton } from '../components/Code';
import { ConfirmDialog, Dialog } from '../components/Dialog';
import { Field, FormActions } from '../components/Field';
import { Form } from '../components/Form';
import { PasswordInput } from '../components/Input';
import { List, ListRow } from '../components/List';
import { Stack, Text, Tile } from '../components/Primitives';
import { useToast } from '../components/Toast';
import { formatRelative } from '../lib/format';
import { needed, newPasswordProblem, repeatProblem } from '../lib/rules';
import { useForm, type FormConfig } from '../lib/useForm';
import { CodeForm, NewPasswordFields, type CodeValues } from './AuthForms';

export type Session = { id: string; device: string; place: string; seen: Date; kind: 'computer' | 'phone'; current?: boolean };
export type PasswordValues = { old: string; password: string; repeat: string };

const EMPTY: PasswordValues = { old: '', password: '', repeat: '' };

export function PasswordForm({ onSubmit }: { onSubmit: FormConfig<PasswordValues>['onSubmit'] }) {
  const form = useForm<PasswordValues>({
    initial: EMPTY,
    validate: ({ old, password, repeat }) => ({
      old: needed(old, 'the password you have now'),
      password: newPasswordProblem(password) || (password === old ? 'Choose one that differs from the old one.' : ''),
      repeat: repeatProblem(repeat, password),
    }),
    onSubmit: async (values) => {
      const problem = await onSubmit(values);
      if (!problem) form.reset(EMPTY);
      return problem;
    },
  });
  return (
    <Form form={form} aria-label="Password">
      <Field label="Current password" error={form.errors.old}>
        <PasswordInput {...form.bind('old')} autoComplete="current-password" />
      </Field>
      <NewPasswordFields form={form} label="New password" />
      <FormActions>
        <Button type="submit" variant="primary" loading={form.submitting}>
          Change password
        </Button>
      </FormActions>
    </Form>
  );
}

export type SecurityProps = {
  twoStep: boolean;
  /** The key an authenticator app is set up with. */
  setupKey: string;
  sessions: Session[];
  now?: Date;
  onPassword: FormConfig<PasswordValues>['onSubmit'];
  /** Turns two-step sign-in on, when the code is right. */
  onTwoStepOn: FormConfig<CodeValues>['onSubmit'];
  onTwoStepOff: () => Promise<unknown>;
  onEndSessions: (ids: string[]) => Promise<unknown>;
};

/** The password, the second step, and where the account is open. */
export function SettingsSecurity({ twoStep, setupKey, sessions, now, onPassword, onTwoStepOn, onTwoStepOff, onEndSessions }: SecurityProps) {
  const { toast } = useToast();
  const [on, setOn] = useState(twoStep);
  const [asking, setAsking] = useState<'on' | 'off' | null>(null);
  const [open, setOpen] = useState(sessions);
  /** The sessions about to be ended. */
  const [ending, setEnding] = useState<Session[]>([]);
  const others = open.filter((session) => !session.current);
  const one = ending.length === 1 ? ending[0] : undefined;

  return (
    <Stack gap={20}>
      <Card level={2} title="Password" description="You stay signed in here; other devices have to sign in again.">
        <PasswordForm onSubmit={onPassword} />
      </Card>
      <Card level={2} title="Two-step sign-in" description="After the password, a code from an app on your phone.">
        <Switch labelPosition="start" label="Ask for a code" description={on ? 'On. Nobody gets in with the password alone.' : 'Off. The password is enough to get in.'} checked={on} onChange={(next) => setAsking(next ? 'on' : 'off')} />
      </Card>
      <Card
        level={2}
        title="Where you are signed in"
        flush
        action={
          others.length > 0 ? (
            <Button size="sm" onClick={() => setEnding(others)}>
              Sign out the others
            </Button>
          ) : undefined
        }
      >
        <List inset>
          {open.map((session) => (
            <ListRow
              key={session.id}
              leading={<Tile icon={session.kind === 'phone' ? 'phone' : 'screen'} tone="soft" />}
              title={session.device}
              description={`${session.place} · ${session.current ? 'now' : formatRelative(session.seen, now)}`}
              trailing={
                session.current ? (
                  <Badge tone="positive" dot>
                    This device
                  </Badge>
                ) : (
                  <Button size="sm" variant="ghost" aria-label={`Sign out ${session.device}`} onClick={() => setEnding([session])}>
                    Sign out
                  </Button>
                )
              }
            />
          ))}
        </List>
      </Card>

      <Dialog open={asking === 'on'} onClose={() => setAsking(null)} title="Turn on two-step sign-in" description="Add this key to your authenticator app, then type the code it shows." icon="shield" size="sm">
        <Stack gap={16}>
          <div className="ui-secret">
            <Text as="span" mono>
              {setupKey}
            </Text>
            <CopyButton text={setupKey.replace(/\s/g, '')} label="Copy the key" />
          </div>
          <CodeForm
            submitLabel="Turn on"
            onSubmit={async (values) => {
              const problem = await onTwoStepOn(values);
              if (problem) return problem;
              setOn(true);
              setAsking(null);
              toast({ tone: 'positive', title: 'Two-step sign-in is on' });
              return undefined;
            }}
          />
        </Stack>
      </Dialog>
      <ConfirmDialog
        open={asking === 'off'}
        onClose={() => setAsking(null)}
        danger
        title="Turn off two-step sign-in?"
        confirmLabel="Turn off"
        onConfirm={async () => {
          await onTwoStepOff();
          setOn(false);
          toast({ title: 'Two-step sign-in is off' });
        }}
      >
        From then on the password alone opens your account.
      </ConfirmDialog>
      <ConfirmDialog
        open={ending.length > 0}
        onClose={() => setEnding([])}
        title={one ? `Sign out ${one.device}?` : `Sign out ${ending.length} devices?`}
        confirmLabel="Sign out"
        onConfirm={async () => {
          const ids = ending.map((session) => session.id);
          await onEndSessions(ids);
          setOpen((before) => before.filter((session) => !ids.includes(session.id)));
          toast({ title: one ? `${one.device} is signed out` : 'The other devices are signed out' });
        }}
      >
        Whoever uses {one ? 'it' : 'them'} has to sign in again.
      </ConfirmDialog>
    </Stack>
  );
}
