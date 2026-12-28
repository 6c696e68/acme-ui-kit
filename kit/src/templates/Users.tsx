import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { ConfirmDialog, Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { Field, FormActions } from '../components/Field';
import { Form } from '../components/Form';
import { Input, SearchInput } from '../components/Input';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '../components/Menu';
import { Stack, Text } from '../components/Primitives';
import { Select } from '../components/Select';
import { PageHeader } from '../components/Shell';
import { useToast } from '../components/Toast';
import { foldText, formatNumber, formatRelative } from '../lib/format';
import { emailProblem } from '../lib/rules';
import { useForm, type SubmitProblem } from '../lib/useForm';
import { PageState, type PageStateProps } from './PageState';

export type Role = 'owner' | 'admin' | 'member' | 'guest';
export type Member = { id: string; name: string; email: string; role: Role; state: 'active' | 'invited' | 'paused'; seen: Date | null };
export type InviteValues = { email: string; role: Role };

const ROLES: Array<{ value: Exclude<Role, 'owner'>; label: string; description: string }> = [
  { value: 'admin', label: 'Admin', description: 'Everything but the bill' },
  { value: 'member', label: 'Member', description: 'Orders, files and messages' },
  { value: 'guest', label: 'Guest', description: 'Only the rooms they are in' },
];
const roleLabel = (role: Role): string => ROLES.find((entry) => entry.value === role)?.label ?? 'Owner';
const roleOf = (value: string): Exclude<Role, 'owner'> => ROLES.find((entry) => entry.value === value)?.value ?? 'member';
const STATES: Record<Member['state'], { label: string; tone: BadgeTone }> = { active: { label: 'Active', tone: 'positive' }, invited: { label: 'Invited', tone: 'accent' }, paused: { label: 'Paused', tone: 'warning' } };

type UsersDataProps = {
  members: Member[];
  now?: Date;
  /** Sends the invitation and returns who is new, or what is wrong. */
  onInvite: (values: InviteValues) => Promise<{ member: Member } | { problem: SubmitProblem<InviteValues> }>;
  onChange: (id: string, change: Partial<Pick<Member, 'role' | 'state'>>) => Promise<unknown>;
  onRemove: (id: string) => Promise<unknown>;
};

export type UsersProps = PageStateProps & UsersDataProps;

function InviteForm({ taken, onInvite, onDone, onCancel }: { taken: string[]; onInvite: UsersDataProps['onInvite']; onDone: (member: Member) => void; onCancel: () => void }) {
  const form = useForm<InviteValues>({
    initial: { email: '', role: 'member' },
    validate: ({ email }) => ({ email: emailProblem(email) || (taken.includes(email.trim().toLowerCase()) ? 'This person is already here.' : '') }),
    onSubmit: async (values) => {
      const answer = await onInvite({ ...values, email: values.email.trim() });
      if ('problem' in answer) return answer.problem;
      onDone(answer.member);
      return undefined;
    },
  });
  return (
    <Form form={form} aria-label="Invite">
      <Field label="Email" error={form.errors.email}>
        <Input {...form.bind('email')} type="email" placeholder="name@example.com" autoComplete="off" />
      </Field>
      <Field label="Role">
        <Select options={ROLES} value={form.values.role} onChange={(role) => form.set('role', roleOf(role))} />
      </Field>
      <FormActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={form.submitting}>
          Send the invitation
        </Button>
      </FormActions>
    </Form>
  );
}

/** Who is in the workspace, what they may do, and how others get in. */
export function Users({ members, now, onInvite, onChange, onRemove, loading, error, onRetry }: UsersProps) {
  if (error || loading) return <PageState title="People" loading={loading} error={error} onRetry={onRetry} />;
  return <UsersView members={members} now={now} onInvite={onInvite} onChange={onChange} onRemove={onRemove} />;
}

function UsersView({ members, now, onInvite, onChange, onRemove }: UsersDataProps) {
  const { toast } = useToast();
  const [list, setList] = useState(members);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [inviting, setInviting] = useState(false);
  const [leaving, setLeaving] = useState<Member | null>(null);
  const wanted = foldText(query.trim());
  const shown = list.filter((member) => (!role || member.role === role) && foldText(`${member.name} ${member.email}`).includes(wanted));
  const change = async (member: Member, next: Partial<Pick<Member, 'role' | 'state'>>, said: string) => {
    try {
      await onChange(member.id, next);
      setList((before) => before.map((entry) => (entry.id === member.id ? { ...entry, ...next } : entry)));
      toast({ tone: 'positive', title: said });
    } catch {
      toast({ tone: 'danger', title: 'This did not work', description: 'Nothing was changed. Try again.' });
    }
  };
  return (
    <Stack gap={20}>
      <PageHeader
        title="People"
        note={`${formatNumber(shown.length)} of ${formatNumber(list.length)}`}
        actions={
          <Button variant="primary" icon="user-plus" onClick={() => setInviting(true)}>
            Invite
          </Button>
        }
      />
      <div className="ui-filters">
        <SearchInput aria-label="Search the people" placeholder="Name or email" value={query} onChange={setQuery} />
        <div className="ui-filters-select">
          <Select aria-label="Role" value={role} onChange={setRole} options={[{ value: '', label: 'Every role' }, { value: 'owner', label: 'Owner' }, ...ROLES.map(({ value, label }) => ({ value, label }))]} />
        </div>
      </div>
      <Card flush>
        <DataTable
          label="People"
          rows={shown}
          rowKey={(row) => row.id}
          defaultSort={{ key: 'name', direction: 'asc' }}
          columns={[
            {
              key: 'name',
              header: 'Name',
              sortBy: (row) => row.name,
              render: (row) => (
                <span className="ui-person">
                  <Avatar name={row.name} size="sm" decorative />
                  <span>
                    <Text as="span" weight="medium" truncate>
                      {row.name}
                    </Text>
                    <Text as="span" size="small" tone="muted" truncate>
                      {row.email}
                    </Text>
                  </span>
                </span>
              ),
            },
            { key: 'role', header: 'Role', render: (row) => roleLabel(row.role), sortBy: (row) => roleLabel(row.role), optional: true },
            { key: 'state', header: 'State', render: (row) => <Badge tone={STATES[row.state].tone}>{STATES[row.state].label}</Badge>, sortBy: (row) => STATES[row.state].label },
            { key: 'seen', header: 'Last seen', render: (row) => (row.seen ? formatRelative(row.seen, now) : 'Not yet'), sortBy: (row) => row.seen, optional: true },
          ]}
          rowActions={(row) =>
            row.role === 'owner' ? null : (
              <Menu placement="bottom-end" trigger={<IconButton size="sm" variant="ghost" icon="more" label={`More for ${row.name}`} />}>
                <MenuLabel>Role</MenuLabel>
                {ROLES.map((entry) => (
                  <MenuItem key={entry.value} checked={entry.value === row.role} onSelect={() => (entry.value === row.role ? undefined : void change(row, { role: entry.value }, `${row.name} is now ${entry.label.toLowerCase()}`))}>
                    {entry.label}
                  </MenuItem>
                ))}
                <MenuSeparator />
                {row.state === 'invited' ? null : (
                  <MenuItem icon={row.state === 'paused' ? 'play' : 'pause'} onSelect={() => void change(row, { state: row.state === 'paused' ? 'active' : 'paused' }, row.state === 'paused' ? `${row.name} can sign in again` : `${row.name} is paused`)}>
                    {row.state === 'paused' ? 'Let in again' : 'Pause'}
                  </MenuItem>
                )}
                <MenuItem icon="trash" tone="danger" onSelect={() => setLeaving(row)}>
                  Remove
                </MenuItem>
              </Menu>
            )
          }
          empty={
            <EmptyState
              size="sm"
              icon="users"
              title="Nobody fits"
              action={
                <Button
                  onClick={() => {
                    setQuery('');
                    setRole('');
                  }}
                >
                  Clear the filters
                </Button>
              }
            />
          }
        />
      </Card>
      <Dialog open={inviting} onClose={() => setInviting(false)} size="sm" icon="user-plus" title="Invite somebody" description="They get an email with a link that works for a week.">
        <InviteForm
          taken={list.map((member) => member.email.toLowerCase())}
          onInvite={onInvite}
          onCancel={() => setInviting(false)}
          onDone={(member) => {
            setList((before) => [...before, member]);
            setInviting(false);
            toast({ tone: 'positive', title: 'Invitation sent', description: member.email });
          }}
        />
      </Dialog>
      <ConfirmDialog
        danger
        open={leaving !== null}
        onClose={() => setLeaving(null)}
        title={`Remove ${leaving?.name ?? 'this person'}?`}
        confirmLabel="Remove"
        onConfirm={async () => {
          if (!leaving) return;
          await onRemove(leaving.id);
          setList((before) => before.filter((member) => member.id !== leaving.id));
          toast({ title: `${leaving.name} is removed` });
        }}
      >
        They are signed out at once. What they wrote stays.
      </ConfirmDialog>
    </Stack>
  );
}
