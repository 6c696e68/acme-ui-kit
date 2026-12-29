import { useState, type FormEvent, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Avatar } from './Avatar';
import { Button, IconButton } from './Button';
import { Icon } from './Icon';
import { Textarea } from './Input';
import './rich.css';

export type ChatMessage = {
  id: string;
  /** Who wrote it; without a name it is one's own. */
  author?: string;
  text: ReactNode;
  time?: string;
  /** Of one's own messages. */
  status?: 'sending' | 'sent' | 'read' | 'failed';
};

const STATUS = { sending: 'Sending', sent: 'Sent', read: 'Read', failed: 'Not sent' } as const;

/** A conversation. Messages of one person in a row stand together, with one picture. */
export function ChatThread({ label, messages, className }: { label: string; messages: ChatMessage[]; className?: string }) {
  return (
    <ol className={cx('ui-chat', className)} aria-label={label}>
      {messages.map((message, index) => {
        const mine = !message.author;
        const first = index === 0 || messages[index - 1]?.author !== message.author;
        const last = messages[index + 1] === undefined || messages[index + 1]?.author !== message.author;
        return (
          <li key={message.id} className="ui-chat-row" data-mine={mine ? '' : undefined} data-first={first ? '' : undefined} data-last={last ? '' : undefined}>
            {!mine ? <span className="ui-chat-face">{last ? <Avatar name={message.author as string} size="sm" decorative /> : null}</span> : null}
            <div className="ui-chat-stack">
              {first ? <span className={mine ? 'ui-hidden' : 'ui-chat-author'}>{message.author ?? 'You'}</span> : null}
              <div className="ui-chat-bubble">{message.text}</div>
              {last && (message.time || message.status) ? (
                <span className="ui-chat-meta" data-failed={message.status === 'failed' ? '' : undefined}>
                  {message.time}
                  {mine && message.status ? (
                    <>
                      {message.status === 'read' || message.status === 'failed' ? <Icon name={message.status === 'read' ? 'checks' : 'alert'} /> : null}
                      <span>{STATUS[message.status]}</span>
                    </>
                  ) : null}
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export type ComposerProps = { label: string; placeholder?: string; onSend: (text: string) => void; /** Controls before the text: attach, emoji. */ start?: ReactNode; className?: string };

/** Where a message is written. Enter sends, Shift and Enter starts a line. */
export function Composer({ label, placeholder = 'Write a message', onSend, start, className }: ComposerProps) {
  const [text, setText] = useState('');
  const send = (event?: FormEvent) => {
    event?.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
  };
  return (
    <form className={cx('ui-composer', className)} onSubmit={send}>
      {start}
      <textarea
        className="ui-composer-text"
        aria-label={label}
        placeholder={placeholder}
        rows={1}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          send();
        }}
      />
      <IconButton type="submit" variant="primary" size="sm" icon="arrow-up" label="Send" disabled={!text.trim()} />
    </form>
  );
}

export type Comment = { id: string; author: string; time: string; text: ReactNode; replies?: Comment[] };

export type CommentThreadProps = {
  label: string;
  comments: Comment[];
  /** With it each comment can be answered. */
  onReply?: (commentId: string, text: string) => void;
  className?: string;
};

function CommentItem({ comment, onReply, top }: { comment: Comment; onReply?: CommentThreadProps['onReply']; top: boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    onReply?.(comment.id, text.trim());
    setText('');
    setOpen(false);
  };
  return (
    <li className="ui-comment">
      <Avatar name={comment.author} size="sm" decorative />
      <div className="ui-comment-main">
        <div className="ui-comment-head">
          <b>{comment.author}</b>
          <span>{comment.time}</span>
        </div>
        <div className="ui-comment-text">{comment.text}</div>
        {top && onReply ? (
          open ? (
            <form className="ui-comment-form" onSubmit={send}>
              <Textarea aria-label={`Reply to ${comment.author}`} rows={2} value={text} onChange={setText} autoFocus />
              <div>
                <Button size="sm" type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button size="sm" type="submit" variant="primary" disabled={!text.trim()}>
                  Reply
                </Button>
              </div>
            </form>
          ) : (
            <Button size="sm" variant="ghost" icon="reply" className="ui-comment-reply" onClick={() => setOpen(true)} aria-label={`Reply to ${comment.author}`}>
              Reply
            </Button>
          )
        ) : null}
        {comment.replies?.length ? (
          <ul className="ui-comments">
            {comment.replies.map((reply) => (
              <CommentItem key={reply.id} comment={reply} top={false} />
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  );
}

/** What people said about a thing, one level of answers deep. */
export function CommentThread({ label, comments, onReply, className }: CommentThreadProps) {
  return (
    <ul className={cx('ui-comments', className)} aria-label={label}>
      {comments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} onReply={onReply} top />
      ))}
    </ul>
  );
}
