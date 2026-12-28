import { useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { CopyButton } from '../components/Code';
import { ConfirmDialog, Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { Field, FormActions } from '../components/Field';
import { Form } from '../components/Form';
import { Input } from '../components/Input';
import { List, ListRow } from '../components/List';
import { Stack, Text, Tile } from '../components/Primitives';
import { Select } from '../components/Select';
import { useToast } from '../components/Toast';
import { formatDate, formatRelative } from '../lib/format';
import { needed } from '../lib/rules';
import { useForm, type FormConfig } from '../lib/useForm';

export type ApiKey = { id: string; name: string; /** The last characters, to tell keys apart. The key itself is never kept. */ hint: string; access: 'read' | 'write'; created: Date; used: Date | null };
export type KeyValues = { name: string; access: ApiKey['access'] };

const ACCESS = [
  { value: 'read', label: 'Read only' },
  { value: 'write', label: 'Read and write' },
];

function KeyForm({ taken, onSubmit, onCancel }: { taken: string[]; onSubmit: FormConfig<KeyValues>['onSubmit']; onCancel: () => void }) {
  const form = useForm<KeyValues>({
    initial: { name: '', access: 'read' },
    validate: ({ name }) => ({ name: needed(name, 'a name') || (taken.includes(name.trim().toLowerCase()) ? 'There is already a key with this name.' : '') }),
    onSubmit,
  });
  return (
    <Form form={form} aria-label="New key">
      <Field label="Name" error={form.errors.name} hint="What will use it: one key for each program.">
        <Input {...form.bind('name')} placeholder="Shop website" />
      </Field>
      <Field label="Access">
        <Select options={ACCESS} value={form.values.access} onChange={(access) => form.set('access', access === 'write' ? 'write' : 'read')} />
      </Field>
      <FormActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={form.submitting}>
          Create key
        </Button>
      </FormActions>
    </Form>
  );
}

export type KeysProps = {
  keys: ApiKey[];
  now?: Date;
  /** Makes a key. The secret is shown once and then forgotten. */
  onCreate: (values: KeyValues) => Promise<{ key: ApiKey; secret: string }>;
  onRevoke: (id: string) => Promise<unknown>;
};

export function SettingsKeys({ keys, now, onCreate, onRevoke }: KeysProps) {
  const { toast } = useToast();
  const [list, setList] = useState(keys);
  const [creating, setCreating] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<ApiKey | null>(null);
  const create = (
    <Button variant="primary" size="sm" icon="plus" onClick={() => setCreating(true)}>
      New key
    </Button>
  );
  const close = () => {
    setCreating(false);
    setSecret(null);
  };

  return (
    <>
      <Card level={2} title="API keys" description="For programs that work with your data." flush action={list.length > 0 ? create : undefined}>
        {list.length === 0 ? (
          <EmptyState size="sm" icon="key" title="No keys yet" action={create}>
            Create one to connect a program of yours.
          </EmptyState>
        ) : (
          <List inset>
            {list.map((key) => (
              <ListRow
                key={key.id}
                leading={<Tile icon="key" tone="soft" />}
                title={
                  <span className="ui-key-name">
                    {key.name}
                    <Badge variant="outline">{key.access === 'write' ? 'Read and write' : 'Read only'}</Badge>
                  </span>
                }
                description={`Ends in ${key.hint} · made ${formatDate(key.created)} · ${key.used ? `used ${formatRelative(key.used, now)}` : 'never used'}`}
                trailing={
                  <Button size="sm" variant="ghost" aria-label={`Revoke ${key.name}`} onClick={() => setRevoking(key)}>
                    Revoke
                  </Button>
                }
              />
            ))}
          </List>
        )}
      </Card>

      <Dialog
        open={creating}
        onClose={close}
        dismissable={secret === null}
        size="sm"
        icon="key"
        title={secret === null ? 'New key' : 'Your key'}
        footer={
          secret === null ? undefined : (
            <Button variant="primary" onClick={close}>
              I have saved it
            </Button>
          )
        }
      >
        {secret === null ? (
          <KeyForm
            taken={list.map((key) => key.name.toLowerCase())}
            onCancel={close}
            onSubmit={async (values) => {
              const made = await onCreate({ ...values, name: values.name.trim() });
              setList((before) => [made.key, ...before]);
              setSecret(made.secret);
            }}
          />
        ) : (
          <Stack gap={12}>
            <Alert tone="warning">Copy it now. We keep no copy, so it cannot be shown again.</Alert>
            <div className="ui-secret">
              <Text as="span" mono>
                {secret}
              </Text>
              <CopyButton text={secret} label="Copy the key" />
            </div>
          </Stack>
        )}
      </Dialog>
      <ConfirmDialog
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        danger
        title={`Revoke ${revoking?.name ?? 'the key'}?`}
        confirmLabel="Revoke"
        onConfirm={async () => {
          if (!revoking) return;
          await onRevoke(revoking.id);
          setList((before) => before.filter((key) => key.id !== revoking.id));
          toast({ title: `${revoking.name} is revoked` });
        }}
      >
        Whatever uses it stops working at once. This cannot be undone.
      </ConfirmDialog>
    </>
  );
}
