import { useEffect, useState } from 'react';
import { Combobox, TagInput } from '../../components/Combobox';
import { Field, FormRow } from '../../components/Field';
import { Text } from '../../components/Primitives';
import { NativeSelect, Select, type Option } from '../../components/Select';
import { Tag } from '../../components/Tag';
import { DocPage, Example, Section } from '../Demo';

const ROLES: Option[] = [
  { value: 'owner', label: 'Owner', description: 'Everything, billing included', icon: 'key' },
  { value: 'admin', label: 'Admin', description: 'People and settings', icon: 'shield' },
  { value: 'editor', label: 'Editor', description: 'Create and change content', icon: 'edit' },
  { value: 'viewer', label: 'Viewer', description: 'Read and comment', icon: 'eye' },
  { value: 'guest', label: 'Guest', description: 'Not available on this plan', icon: 'person', disabled: true },
];

const COUNTRIES: Option[] = [
  'Argentina', 'Australia', 'Brasil', 'Canada', 'Côte d’Ivoire', 'Česko', 'Danmark', 'Deutschland', 'España', 'France', 'Ísland', 'Italia',
  'México', 'Nederland', 'Norge', 'Österreich', 'Polska', 'Portugal', 'Sverige', 'Türkiye', 'United Kingdom', 'United States', 'Việt Nam',
].map((label) => ({ value: label, label }));

const TEAMS: Option[] = ['Design', 'Engineering', 'Marketing', 'Sales', 'Support', 'Finance'].map((label) => ({ value: label.toLowerCase(), label }));

const PEOPLE = ['Ada Lindqvist', 'Bao Trần', 'Chidi Okafor', 'Dagny Østergård', 'Émile Laurent', 'Farah Haddad', 'Goro Tanaka', 'Hanna Nowak'];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A search that answers after a moment, like a request to a server. */
function usePeopleSearch(query: string) {
  const [state, setState] = useState<{ options: Option[]; loading: boolean }>({ options: [], loading: false });
  useEffect(() => {
    setState((prev) => ({ ...prev, loading: true }));
    const timer = window.setTimeout(() => {
      const needle = query.trim().toLowerCase();
      setState({ loading: false, options: PEOPLE.filter((name) => name.toLowerCase().includes(needle)).map((name) => ({ value: name, label: name })) });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [query]);
  return state;
}

export function FormsSelects() {
  const [role, setRole] = useState('editor');
  const [teams, setTeams] = useState<string[]>(['design', 'engineering']);
  const [country, setCountry] = useState<string | null>('Việt Nam');
  const [query, setQuery] = useState('');
  const [person, setPerson] = useState<string | null>(null);
  const [emails, setEmails] = useState(['ada@acme.example', 'bao@acme.example']);
  const people = usePeopleSearch(query);

  return (
    <DocPage
      title="Selects"
      lead="Three ways to pick from a list: the select of the platform, a select drawn by the kit with icons and descriptions, and a combobox that filters as you type. A tag input collects values that are typed."
    >
      <Section title="Select" note="The focus stays on the button. Arrows move through the list, Enter chooses, typing jumps to a label, Escape closes.">
        <Example
          layout="column"
          code={`<Field label="Role">
  <Select options={roles} value={role} onChange={setRole} />
</Field>`}
        >
          <div className="doc-form">
            <Field label="Role" hint={`Chosen: ${role}.`}>
              <Select options={ROLES} value={role} onChange={setRole} />
            </Field>
            <Field label="Teams" hint="Several values; the list stays open.">
              <Select multiple options={TEAMS} value={teams} onChange={setTeams} placeholder="No team" />
            </Field>
            <FormRow minWidth={150}>
              <Field label="Small">
                <Select size="sm" options={TEAMS} placeholder="Team" />
              </Field>
              <Field label="Large">
                <Select size="lg" options={TEAMS} defaultValue="sales" />
              </Field>
            </FormRow>
            <Field label="Region" error="Choose a region.">
              <Select options={[]} placeholder="Nothing to choose from" emptyText="No regions were set up yet." />
            </Field>
            <Field label="Plan" disabled>
              <Select options={TEAMS} placeholder="Managed by your administrator" />
            </Field>
          </div>
        </Example>
      </Section>

      <Section title="Native select" note="On a phone it opens the picker people already know. Use it for long plain lists.">
        <Example layout="column" code={`<NativeSelect options={countries} placeholder="Choose a country" />`}>
          <div className="doc-form">
            <Field label="Country">
              <NativeSelect options={COUNTRIES} placeholder="Choose a country" autoComplete="country-name" />
            </Field>
            <FormRow minWidth={150}>
              <NativeSelect aria-label="Sort" size="sm" options={[{ value: 'new', label: 'Newest first' }, { value: 'old', label: 'Oldest first' }]} defaultValue="new" />
              <NativeSelect aria-label="Rows" size="sm" options={['10', '25', '50', '100'].map((value) => ({ value, label: `${value} rows` }))} defaultValue="25" />
            </FormRow>
          </div>
        </Example>
      </Section>

      <Section title="Combobox" note="Typing filters without regard to case and accents: “viet” finds “Việt Nam”, “osterr” finds “Österreich”.">
        <Example
          layout="column"
          code={`<Combobox options={countries} value={country} onChange={setCountry} clearable />
<Combobox options={found} onQuery={setQuery} loading={loading} />`}
        >
          <div className="doc-form">
            <Field label="Country" hint={`Chosen: ${country ?? 'none'}.`}>
              <Combobox options={COUNTRIES} value={country} onChange={setCountry} clearable placeholder="Search countries" />
            </Field>
            <Field label="Assignee" hint="The options come from a search that takes a moment.">
              <Combobox options={people.options} loading={people.loading} onQuery={setQuery} value={person} onChange={setPerson} iconStart="person" placeholder="Search people" emptyText="Nobody by that name." />
            </Field>
          </div>
        </Example>
      </Section>

      <Section title="Tag input" note="Enter or a comma adds, Backspace in the empty field removes the last tag, and pasted lists are split.">
        <Example
          layout="column"
          code={`<TagInput value={emails} onChange={setEmails} max={5}
  validate={(tag) => EMAIL.test(tag) || 'not an email address'} />`}
        >
          <div className="doc-form">
            <Field label="Invite by email" hint={`${emails.length} of 5. Try pasting “a@x.io, b@x.io; not-an-email”.`}>
              <TagInput value={emails} onChange={setEmails} max={5} placeholder="name@example.com" validate={(tag) => EMAIL.test(tag) || 'not an email address'} />
            </Field>
            <Field label="Keywords" optional>
              <TagInput defaultValue={['a keyword that is much longer than the others and has to be cut']} placeholder="Add a keyword" />
            </Field>
          </div>
        </Example>
        <Example title="Tags on their own">
          <Tag>Neutral</Tag>
          <Tag tone="accent" icon="tag">
            Accent
          </Tag>
          <Tag tone="positive">Paid</Tag>
          <Tag tone="warning">Pending</Tag>
          <Tag tone="danger">Overdue</Tag>
          <Tag size="sm">Small</Tag>
          <Tag onRemove={() => undefined}>Removable</Tag>
          <Text tone="muted" size="small">
            Tags keep to one line and cut a long text.
          </Text>
        </Example>
      </Section>
    </DocPage>
  );
}
