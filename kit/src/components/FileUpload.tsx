import { useId, useRef, useState, type DragEvent, type HTMLAttributes, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { formatBytes } from '../lib/format';
import { useControllable } from '../lib/useControllable';
import { useFieldControl } from './Field';
import { Icon, type IconName } from './Icon';
import { Progress } from './Progress';
import './upload.css';

export type UploadItem = {
  id: string;
  file: File;
  /** Why the file was refused. A refused file stays in the list, so the reason can be read. */
  error?: string;
  /** How much was sent, 0 to 100. The kit only draws it; the app sets it while it uploads. */
  progress?: number;
};

/** Whether a file fits an `accept` list: ".pdf", "image/*", "text/csv", separated by commas. */
export function matchesAccept(file: Pick<File, 'name' | 'type'>, accept?: string): boolean {
  if (!accept?.trim()) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(',')
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => (rule.startsWith('.') ? name.endsWith(rule) : rule.endsWith('/*') ? type.startsWith(rule.slice(0, -1)) : type === rule));
}

let serial = 0;
const nextId = () => `file-${Date.now().toString(36)}-${(serial++).toString(36)}`;

const iconFor = (file: File): IconName => (file.type.startsWith('image/') ? 'image' : 'doc');

export type FileUploadProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'title'> & {
  value?: UploadItem[];
  defaultValue?: UploadItem[];
  onChange?: (items: UploadItem[]) => void;
  /** Called with the files that were accepted, so the app can start sending them. */
  onAdd?: (items: UploadItem[]) => void;
  /** Kinds of files taken: ".pdf,image/*". */
  accept?: string;
  /** The largest file taken, in bytes. */
  maxSize?: number;
  /** The most files in the list. */
  maxFiles?: number;
  multiple?: boolean;
  disabled?: boolean;
  /** The line in the drop area. */
  title?: ReactNode;
  /** The smaller line under it: which files, how large. */
  note?: ReactNode;
};

/**
 * A drop area with a button, and the list of chosen files. A file that is too large or of the wrong kind is
 * listed with the reason instead of being dropped silently.
 */
export function FileUpload({ value, defaultValue, onChange, onAdd, accept, maxSize, maxFiles, multiple = true, disabled, title = 'Drop files here', note, className, ...rest }: FileUploadProps) {
  const field = useFieldControl({ disabled, 'aria-describedby': rest['aria-describedby'] });
  const [items, setItems] = useControllable(value, defaultValue ?? [], onChange);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const depth = useRef(0);
  const noteId = useId();

  const add = (files: File[]) => {
    if (!files.length || field.disabled) return;
    const kept = items.filter((item) => !item.error).length;
    let room = (maxFiles ?? Infinity) - kept;
    const incoming = multiple ? files : files.slice(0, 1);
    const next = incoming.map((file): UploadItem => {
      let error: string | undefined;
      if (!matchesAccept(file, accept)) error = 'This kind of file is not accepted.';
      else if (maxSize !== undefined && file.size > maxSize) error = `Larger than ${formatBytes(maxSize)}.`;
      else if (room <= 0) error = `No more than ${maxFiles} ${maxFiles === 1 ? 'file' : 'files'}.`;
      else room -= 1;
      return { id: nextId(), file, error };
    });
    // A single-file field replaces its file; refusals of an earlier try make way for the new ones.
    const base = multiple ? items.filter((item) => !item.error) : [];
    setItems([...base, ...next]);
    const accepted = next.filter((item) => !item.error);
    if (accepted.length) onAdd?.(accepted);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    depth.current = 0;
    setOver(false);
    add(Array.from(event.dataTransfer?.files ?? []));
  };

  return (
    <div {...rest} className={cx('ui-upload', className)} data-disabled={field.disabled ? '' : undefined}>
      <div
        className="ui-dropzone"
        data-over={over ? '' : undefined}
        data-invalid={field.invalid ? '' : undefined}
        onDragEnter={(event) => {
          event.preventDefault();
          depth.current += 1;
          if (!field.disabled) setOver(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => {
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) setOver(false);
        }}
        onDrop={onDrop}
      >
        <span className="ui-dropzone-icon" aria-hidden="true">
          <Icon name="upload" />
        </span>
        <span className="ui-dropzone-title">{title}</span>
        {note ? (
          <span className="ui-dropzone-note" id={noteId}>
            {note}
          </span>
        ) : null}
        <button type="button" className="ui-dropzone-button" disabled={field.disabled} aria-describedby={[note ? noteId : undefined, field.describedBy].filter(Boolean).join(' ') || undefined} onClick={() => input.current?.click()}>
          {multiple ? 'Choose files' : 'Choose a file'}
        </button>
        <input
          ref={input}
          className="ui-dropzone-input"
          type="file"
          tabIndex={-1}
          aria-hidden="true"
          accept={accept}
          multiple={multiple}
          disabled={field.disabled}
          onChange={(event) => {
            add(Array.from(event.target.files ?? []));
            event.target.value = ''; // the same file can be chosen again
          }}
        />
      </div>
      {items.length ? (
        <ul className="ui-upload-list" aria-label="Files">
          {items.map((item) => (
            <li key={item.id} className="ui-upload-item" data-error={item.error ? '' : undefined}>
              <span className="ui-upload-icon" aria-hidden="true">
                <Icon name={item.error ? 'alert' : iconFor(item.file)} />
              </span>
              <span className="ui-upload-text">
                <span className="ui-upload-name" title={item.file.name}>
                  {item.file.name}
                </span>
                {item.error ? (
                  <span className="ui-upload-note" role="alert">
                    {item.error}
                  </span>
                ) : (
                  <span className="ui-upload-note">
                    {formatBytes(item.file.size)}
                    {item.progress !== undefined && item.progress < 100 ? ` · ${Math.round(item.progress)}%` : item.progress !== undefined ? ' · Done' : ''}
                  </span>
                )}
                {!item.error && item.progress !== undefined && item.progress < 100 ? <Progress value={item.progress} size="sm" aria-label={`Uploading ${item.file.name}`} /> : null}
              </span>
              <button type="button" className="ui-upload-remove" aria-label={`Remove ${item.file.name}`} onClick={() => setItems(items.filter((entry) => entry.id !== item.id))}>
                <Icon name="close" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
