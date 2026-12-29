import { useState } from 'react';
import { Button } from '../../components/Button';
import { CommandPalette, type Command } from '../../components/CommandPalette';
import { ConfirmDialog, Dialog, Drawer, Sheet } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { DescriptionList, List, ListRow } from '../../components/List';
import { Select } from '../../components/Select';
import { useToast } from '../../components/Toast';
import { DocPage, Example, Section } from '../Demo';

type Shown = 'form' | 'long' | 'publish' | 'fail' | 'delete' | 'drawer' | 'filters' | 'sheet' | 'palette' | null;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Dialogs() {
  const [shown, setShown] = useState<Shown>(null);
  const { toast } = useToast();
  const close = () => setShown(null);

  const commands: Command[] = [
    { id: 'new-order', label: 'New order', group: 'Actions', icon: 'plus', shortcut: ['N'], onSelect: () => toast({ title: 'New order' }) },
    { id: 'invite', label: 'Invite someone', group: 'Actions', icon: 'user-plus', keywords: 'add member team', onSelect: () => toast({ title: 'Invitation sent', tone: 'positive' }) },
    { id: 'export', label: 'Export this month', group: 'Actions', icon: 'download', keywords: 'csv report', onSelect: () => toast({ title: 'Export started' }) },
    { id: 'orders', label: 'Orders', note: 'Page', group: 'Go to', icon: 'receipt', onSelect: () => toast({ title: 'Orders' }) },
    { id: 'customers', label: 'Customers', note: 'Page', group: 'Go to', icon: 'users', onSelect: () => toast({ title: 'Customers' }) },
  ];

  return (
    <DocPage title="Dialogs and toasts" lead="Layers over the page: a short task, a question, details at the side, and messages that leave on their own.">
      <Section title="Dialog" note="The focus starts at the content, stays inside, and goes back where it was. Escape and a press outside close it.">
        <Example
          code={`<Dialog
  open={open}
  onClose={close}
  title="Edit customer"
  footer={<Button variant="primary" onClick={save}>Save</Button>}
>
  <Field label="Name"><Input /></Field>
</Dialog>`}
        >
          <Button onClick={() => setShown('form')}>Edit customer</Button>
          <Button variant="secondary" onClick={() => setShown('long')}>
            Long content
          </Button>
        </Example>
      </Section>

      <Section title="Confirm" note="onConfirm may return a promise. The button shows that it works; when it fails, the dialog stays and says why.">
        <Example code={`<ConfirmDialog danger open={open} onClose={close} onConfirm={remove} title="Delete this project?" confirmLabel="Delete">…</ConfirmDialog>`}>
          <Button onClick={() => setShown('publish')}>Publish</Button>
          <Button variant="secondary" onClick={() => setShown('fail')}>
            One that fails
          </Button>
          <Button variant="danger" onClick={() => setShown('delete')}>
            Delete project
          </Button>
        </Example>
      </Section>

      <Section title="Drawer and sheet" note="A drawer holds details or filters beside the page. A sheet comes from the bottom edge, for phones.">
        <Example code={`<Drawer open={open} onClose={close} title="Order 10482">…</Drawer>
<Sheet open={open} onClose={close} title="Share">…</Sheet>`}>
          <Button onClick={() => setShown('drawer')}>Order details</Button>
          <Button variant="secondary" onClick={() => setShown('filters')}>
            Filters, left
          </Button>
          <Button variant="secondary" onClick={() => setShown('sheet')}>
            Share sheet
          </Button>
        </Example>
      </Section>

      <Section title="Command palette" note="In this site Ctrl+K or Cmd+K opens the search over all pages. This button opens one with other commands.">
        <Example code={`<CommandPalette open={open} onOpenChange={setOpen} commands={commands} />`}>
          <Button icon="command" onClick={() => setShown('palette')}>
            Open the palette
          </Button>
        </Example>
      </Section>

      <Section title="Toasts" note="A toast leaves after five seconds and waits while the pointer or the focus is on it. At most three show at once, but none is pushed out while the pointer or the focus is on them.">
        <Example code={`const { toast } = useToast();
toast({ title: 'Order archived', action: { label: 'Undo', onClick: undo } });`}>
          <Button onClick={() => toast({ title: 'Changes saved', tone: 'positive' })}>Saved</Button>
          <Button variant="secondary" onClick={() => toast({ title: 'Order archived', action: { label: 'Undo', onClick: () => toast({ title: 'Order restored' }) } })}>
            With undo
          </Button>
          <Button variant="secondary" onClick={() => toast({ title: 'Upload failed', description: 'The file is larger than 5 MB.', tone: 'danger' })}>
            Failed
          </Button>
          <Button variant="secondary" onClick={() => toast({ title: 'Low on storage', description: 'Two of 50 GB are left.', tone: 'warning', duration: 0 })}>
            Stays
          </Button>
        </Example>
      </Section>

      <Dialog
        open={shown === 'form'}
        onClose={close}
        title="Edit customer"
        description="Changes show up on new invoices only."
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                close();
                toast({ title: 'Customer saved', tone: 'positive' });
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="doc-form">
          <Field label="Name">
            <Input defaultValue="Harbour Coffee Roasters" />
          </Field>
          <Field label="Terms">
            <Select
              defaultValue="30"
              options={[
                { value: '0', label: 'Due at once' },
                { value: '14', label: '14 days' },
                { value: '30', label: '30 days' },
              ]}
            />
          </Field>
        </div>
      </Dialog>
      <Dialog open={shown === 'long'} onClose={close} title="What changed" size="lg" footer={<Button onClick={close}>Done</Button>}>
        <List>
          {Array.from({ length: 24 }, (_, index) => (
            <ListRow key={index} title={`Change ${index + 1}`} description="The head and the buttons stay in place while this part scrolls." />
          ))}
        </List>
      </Dialog>
      <ConfirmDialog open={shown === 'publish'} onClose={close} onConfirm={() => wait(900)} title="Publish this page?" confirmLabel="Publish">
        Everyone with the link can see it.
      </ConfirmDialog>
      <ConfirmDialog open={shown === 'fail'} onClose={close} onConfirm={() => wait(600).then(() => Promise.reject(new Error('The server did not answer. Nothing was changed.')))} title="Send 240 invoices?" confirmLabel="Send">
        Each customer gets one email.
      </ConfirmDialog>
      <ConfirmDialog danger open={shown === 'delete'} onClose={close} onConfirm={() => wait(500)} title="Delete this project?" confirmLabel="Delete">
        Its 14 files and all comments are deleted. This cannot be undone.
      </ConfirmDialog>
      <Drawer open={shown === 'drawer'} onClose={close} title="Order 10482" description="Placed on 14 March by Maya Osei" footer={<Button onClick={close}>Close</Button>}>
        <DescriptionList
          items={[
            { term: 'Status', value: 'Paid' },
            { term: 'Total', value: '$1,284.50' },
            { term: 'Ship to', value: '14 Harbour Street, Bristol' },
          ]}
        />
      </Drawer>
      <Drawer side="left" open={shown === 'filters'} onClose={close} title="Filters">
        <div className="doc-form">
          <Field label="Customer">
            <Input placeholder="Any" />
          </Field>
        </div>
      </Drawer>
      <Sheet open={shown === 'sheet'} onClose={close} title="Share this page">
        <List>
          <ListRow title="Copy the link" onClick={close} />
          <ListRow title="Send by email" onClick={close} />
          <ListRow title="Download as PDF" onClick={close} />
        </List>
      </Sheet>
      <CommandPalette hotkey={false} open={shown === 'palette'} onOpenChange={(open) => setShown(open ? 'palette' : null)} commands={commands} />
    </DocPage>
  );
}
