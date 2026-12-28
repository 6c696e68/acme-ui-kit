import { useState } from 'react';
import { Alert } from '../components/Alert';
import { Breadcrumb } from '../components/Breadcrumb';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { ConfirmDialog, Dialog, Drawer } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { Field, FormActions } from '../components/Field';
import { FileUpload, type UploadItem } from '../components/FileUpload';
import { Form } from '../components/Form';
import { Input } from '../components/Input';
import { DescriptionList } from '../components/List';
import { Menu, MenuItem } from '../components/Menu';
import { Meter } from '../components/Meter';
import { Link, Stack, Tile } from '../components/Primitives';
import { PageHeader } from '../components/Shell';
import { useToast } from '../components/Toast';
import type { IconName } from '../components/Icon';
import { formatBytes, formatDate } from '../lib/format';
import { needed } from '../lib/rules';
import { useForm } from '../lib/useForm';
import { PageState, type PageStateProps } from './PageState';

export type FileKind = 'folder' | 'text' | 'image' | 'table';
export type FileEntry = { id: string; name: string; /** The folder it is in; null at the top. */ parent: string | null; kind: FileKind; /** In bytes; a folder is as large as what is in it. */ size: number; changed: Date; by: string };

const ICONS: Record<FileKind, IconName> = { folder: 'folder', text: 'doc', image: 'image', table: 'grid' };
const KINDS: Record<FileKind, string> = { folder: 'Folder', text: 'Text', image: 'Picture', table: 'Table' };

/** What is in a folder, however deep, with the folder itself. */
export function withContents(files: FileEntry[], id: string): FileEntry[] {
  return files.filter((file) => file.id === id).concat(files.filter((file) => file.parent === id).flatMap((file) => withContents(files, file.id)));
}
export const sizeOf = (files: FileEntry[], id: string): number => withContents(files, id).reduce((sum, file) => sum + (file.kind === 'folder' ? 0 : file.size), 0);

/** From the top down to a folder. */
export function pathTo(files: FileEntry[], id: string | null): FileEntry[] {
  const folder = files.find((file) => file.id === id);
  return folder ? [...pathTo(files, folder.parent), folder] : [];
}

const kindOf = (file: File): FileKind => (file.type.startsWith('image/') ? 'image' : /\.(csv|xlsx?|ods)$/i.test(file.name) ? 'table' : 'text');

type FilesDataProps = {
  files: FileEntry[];
  /** How much there is room for, in bytes. */
  room: number;
  /** Who adds files. */
  person: string;
  onUpload: (files: File[], folder: string | null) => Promise<unknown>;
  onCreateFolder: (name: string, parent: string | null) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
};

export type FilesProps = PageStateProps & FilesDataProps;

function NameForm({ taken, onSubmit, onCancel }: { taken: string[]; onSubmit: (name: string) => Promise<void>; onCancel: () => void }) {
  const form = useForm({
    initial: { name: '' },
    validate: ({ name }) => ({ name: needed(name, 'a name') || (/[\\/]/.test(name) ? 'A name cannot have a slash.' : taken.includes(name.trim().toLowerCase()) ? 'There is already something with this name.' : '') }),
    onSubmit: ({ name }) => onSubmit(name.trim()),
  });
  return (
    <Form form={form} aria-label="New folder">
      <Field label="Name" error={form.errors.name}>
        <Input {...form.bind('name')} />
      </Field>
      <FormActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={form.submitting}>
          Create
        </Button>
      </FormActions>
    </Form>
  );
}

/** Folders and files: go in and out, add, look at one, delete. */
export function Files({ files, room, person, onUpload, onCreateFolder, onDelete, loading, error, onRetry }: FilesProps) {
  if (error || loading) return <PageState title="Files" loading={loading} error={error} onRetry={onRetry} />;
  return <FilesView files={files} room={room} person={person} onUpload={onUpload} onCreateFolder={onCreateFolder} onDelete={onDelete} />;
}

function FilesView({ files, room, person, onUpload, onCreateFolder, onDelete }: FilesDataProps) {
  const { toast } = useToast();
  const [list, setList] = useState(files);
  const [folder, setFolder] = useState<string | null>(null);
  const [adding, setAdding] = useState<'folder' | 'files' | null>(null);
  const [chosen, setChosen] = useState<UploadItem[]>([]);
  const [sending, setSending] = useState(false);
  const [looking, setLooking] = useState<FileEntry | null>(null);
  const [leaving, setLeaving] = useState<FileEntry | null>(null);
  const here = list.filter((file) => file.parent === folder);
  const way = pathTo(list, folder);
  const used = list.reduce((sum, file) => sum + (file.kind === 'folder' ? 0 : file.size), 0);
  const good = chosen.filter((item) => !item.error);
  const left = Math.max(0, room - used);
  const tooMuch = good.reduce((sum, item) => sum + item.file.size, 0) > left;
  const open = (file: FileEntry) => (file.kind === 'folder' ? setFolder(file.id) : setLooking(file));
  const shut = () => {
    setAdding(null);
    setChosen([]);
  };
  const upload = async () => {
    setSending(true);
    try {
      await onUpload(
        good.map((item) => item.file),
        folder,
      );
      setList((before) => [...before, ...good.map((item) => ({ id: `${item.id}-${Date.now()}`, name: item.file.name, parent: folder, kind: kindOf(item.file), size: item.file.size, changed: new Date(), by: person }))]);
      shut();
      toast({ tone: 'positive', title: good.length === 1 ? 'One file added' : `${good.length} files added` });
    } catch {
      toast({ tone: 'danger', title: 'The files did not arrive', description: 'They are still chosen. Try again.' });
    } finally {
      setSending(false);
    }
  };
  const add = (variant: 'primary' | 'secondary') => (
    <Button variant={variant} icon="upload" onClick={() => setAdding('files')}>
      Upload
    </Button>
  );
  return (
    <Stack gap={20}>
      <PageHeader
        title={way.at(-1)?.name ?? 'Files'}
        actions={
          <>
            <Button icon="folder" onClick={() => setAdding('folder')}>
              New folder
            </Button>
            {add('primary')}
          </>
        }
      />
      {way.length ? (
        <Breadcrumb
          items={[
            { label: 'Files', onClick: () => setFolder(null) },
            ...way.map((entry, index) => ({ label: entry.name, onClick: index === way.length - 1 ? undefined : () => setFolder(entry.id) })),
          ]}
        />
      ) : null}
      <Card flush>
        <DataTable
          key={folder ?? 'top'}
          label="Files"
          rows={here}
          rowKey={(row) => row.id}
          pageSize={12}
          defaultSort={{ key: 'name', direction: 'asc' }}
          columns={[
            {
              key: 'name',
              header: 'Name',
              // Folders first when the names go up.
              sortBy: (row) => `${row.kind === 'folder' ? 0 : 1}${row.name.toLowerCase()}`,
              render: (row) => (
                <span className="ui-file">
                  <Tile size="sm" icon={ICONS[row.kind]} tone={row.kind === 'folder' ? 'accent' : 'soft'} />
                  <Link onClick={() => open(row)}>{row.name}</Link>
                </span>
              ),
            },
            { key: 'changed', header: 'Changed', render: (row) => formatDate(row.changed), sortBy: (row) => row.changed, optional: true },
            { key: 'by', header: 'By', sortBy: (row) => row.by, optional: true },
            { key: 'size', header: 'Size', render: (row) => formatBytes(sizeOf(list, row.id)), sortBy: (row) => sizeOf(list, row.id), align: 'end' },
          ]}
          rowActions={(row) => (
            <Menu placement="bottom-end" trigger={<IconButton size="sm" variant="ghost" icon="more" label={`More for ${row.name}`} />}>
              <MenuItem icon={ICONS[row.kind]} onSelect={() => open(row)}>
                Open
              </MenuItem>
              <MenuItem icon="trash" tone="danger" onSelect={() => setLeaving(row)}>
                Delete
              </MenuItem>
            </Menu>
          )}
          empty={
            <EmptyState size="sm" icon="folder" title="Nothing in here" action={add('secondary')}>
              Add the first file.
            </EmptyState>
          }
        />
      </Card>
      <Meter label="Storage" value={used} max={room} note={`${formatBytes(used)} of ${formatBytes(room)}`} />
      <Dialog open={adding === 'folder'} onClose={shut} size="sm" icon="folder" title="New folder">
        <NameForm
          taken={here.map((file) => file.name.toLowerCase())}
          onCancel={shut}
          onSubmit={async (name) => {
            await onCreateFolder(name, folder);
            setList((before) => [...before, { id: `folder-${Date.now()}`, name, parent: folder, kind: 'folder', size: 0, changed: new Date(), by: person }]);
            shut();
          }}
        />
      </Dialog>
      <Dialog
        open={adding === 'files'}
        onClose={shut}
        dismissable={!sending}
        title="Upload files"
        description={`They go into ${way.at(-1)?.name ?? 'Files'}.`}
        footer={
          <>
            <Button onClick={shut} disabled={sending}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => void upload()} loading={sending} disabled={good.length === 0 || tooMuch}>
              {good.length > 1 ? `Upload ${good.length} files` : 'Upload'}
            </Button>
          </>
        }
      >
        <Stack gap={10}>
          <FileUpload value={chosen} onChange={setChosen} maxSize={50 * 1024 * 1024} note="Up to 50 MB for each file" disabled={sending} />
          {tooMuch ? <Alert tone="danger">There is only room for {formatBytes(left)}.</Alert> : null}
        </Stack>
      </Dialog>
      <Drawer open={looking !== null} onClose={() => setLooking(null)} title={looking?.name ?? ''} icon={looking ? ICONS[looking.kind] : undefined}>
        {looking ? (
          <DescriptionList
            items={[
              { term: 'Kind', value: KINDS[looking.kind] },
              { term: 'Size', value: formatBytes(looking.size) },
              { term: 'Changed', value: formatDate(looking.changed, true) },
              { term: 'By', value: looking.by },
              { term: 'Folder', value: <Breadcrumb items={[{ label: 'Files' }, ...pathTo(list, looking.parent).map((entry) => ({ label: entry.name }))]} /> },
            ]}
          />
        ) : null}
      </Drawer>
      <ConfirmDialog
        danger
        open={leaving !== null}
        onClose={() => setLeaving(null)}
        title={`Delete ${leaving?.name ?? 'it'}?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!leaving) return;
          await onDelete(leaving.id);
          const gone = new Set(withContents(list, leaving.id).map((file) => file.id));
          setList((before) => before.filter((file) => !gone.has(file.id)));
          toast({ title: `${leaving.name} is deleted` });
        }}
      >
        {leaving?.kind === 'folder' ? `With it go ${withContents(list, leaving.id).length - 1} things inside. This cannot be undone.` : 'This cannot be undone.'}
      </ConfirmDialog>
    </Stack>
  );
}
