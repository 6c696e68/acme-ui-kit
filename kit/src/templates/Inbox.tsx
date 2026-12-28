import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Avatar, type Presence } from '../components/Avatar';
import { Counter } from '../components/Badge';
import { IconButton } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { SearchInput } from '../components/Input';
import { List, ListRow } from '../components/List';
import { Text } from '../components/Primitives';
import { ChatThread, Composer, type ChatMessage } from '../components/Thread';
import { foldText } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';

export type Conversation = { id: string; name: string; presence?: Presence; /** When it last moved, already written out. */ time: string; unread: number; messages: ChatMessage[] };

type InboxDataProps = {
  conversations: Conversation[];
  /** The one that is open at first; none on a phone. */
  defaultOpen?: string | null;
  /** Sends a message. When it fails, the message stays with "Not sent". */
  onSend: (conversation: string, text: string) => Promise<unknown>;
};

export type InboxProps = PageStateProps & InboxDataProps;

const lastText = (conversation: Conversation): string => {
  const last = conversation.messages.at(-1);
  return last && typeof last.text === 'string' ? `${last.author ? '' : 'You: '}${last.text}` : 'No messages yet';
};

/** Conversations on one side, the open one on the other; on a narrow screen one after the other. */
export function Inbox({ conversations, defaultOpen = null, onSend, loading, error, onRetry }: InboxProps) {
  if (error || loading) return <PageState title="Inbox" loading={loading} error={error} onRetry={onRetry} className="ui-inbox-state" />;
  return <InboxView conversations={conversations} defaultOpen={defaultOpen} onSend={onSend} />;
}

function InboxView({ conversations, defaultOpen = null, onSend }: InboxDataProps) {
  const [list, setList] = useState(() => conversations.map((entry) => (entry.id === defaultOpen ? { ...entry, unread: 0 } : entry)));
  const [openId, setOpenId] = useState(defaultOpen);
  const [query, setQuery] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const rows = useRef<HTMLDivElement>(null);
  const open = list.find((entry) => entry.id === openId) ?? null;
  const count = open?.messages.length ?? 0;
  const shown = list.filter((entry) => foldText(entry.name).includes(foldText(query.trim())));

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [openId, count]);

  const change = (id: string, next: (entry: Conversation) => Conversation) => setList((before) => before.map((entry) => (entry.id === id ? next(entry) : entry)));
  // On a narrow screen one side hides the other, so the focus goes along; on a wide one it stays where it is.
  const show = (id: string) => {
    flushSync(() => {
      setOpenId(id);
      change(id, (entry) => ({ ...entry, unread: 0 }));
    });
    if (back.current?.checkVisibility?.()) back.current.focus();
  };
  const leave = () => {
    const index = shown.findIndex((entry) => entry.id === openId);
    flushSync(() => setOpenId(null));
    rows.current?.querySelectorAll<HTMLButtonElement>('.ui-list-title')[Math.max(0, index)]?.focus();
  };
  const send = async (text: string) => {
    if (!open) return;
    const { id } = open;
    const messageId = `own-${Date.now()}-${count}`;
    const mark = (status: ChatMessage['status']) => change(id, (entry) => ({ ...entry, messages: entry.messages.map((message) => (message.id === messageId ? { ...message, status } : message)) }));
    change(id, (entry) => ({ ...entry, time: 'Now', messages: [...entry.messages, { id: messageId, text, time: 'Now', status: 'sending' }] }));
    try {
      await onSend(id, text);
      mark('sent');
    } catch {
      mark('failed');
    }
  };

  return (
    <div className="ui-inbox" data-open={open ? '' : undefined}>
      <h1 className="ui-hidden">Inbox</h1>
      <section className="ui-inbox-list" aria-label="Conversations">
        <div className="ui-inbox-search">
          <SearchInput aria-label="Search the conversations" placeholder="Search" value={query} onChange={setQuery} />
        </div>
        <div ref={rows}>
          {shown.length ? (
            <List inset divided={false}>
              {shown.map((entry) => (
                <ListRow
                  key={entry.id}
                  selected={entry.id === openId}
                  onClick={() => show(entry.id)}
                  leading={<Avatar name={entry.name} presence={entry.presence} decorative />}
                  title={entry.name}
                  description={lastText(entry)}
                  trailing={
                    <span className="ui-inbox-end">
                      <Text as="span" size="caption" tone="muted">
                        {entry.time}
                      </Text>
                      {entry.unread ? <Counter value={entry.unread} label="unread messages" /> : null}
                    </span>
                  }
                />
              ))}
            </List>
          ) : (
            <EmptyState size="sm" icon="search" title="Nobody by that name" />
          )}
        </div>
      </section>
      <section className="ui-inbox-main" aria-label={open ? `Conversation with ${open.name}` : 'Conversation'}>
        {open ? (
          <>
            <header className="ui-inbox-head">
              <IconButton ref={back} className="ui-inbox-back" icon="chevron-left" label="Back to the list" variant="ghost" onClick={leave} />
              <Avatar name={open.name} presence={open.presence} decorative />
              <Text as="h2" size="subheading" truncate>
                {open.name}
              </Text>
            </header>
            <div className="ui-inbox-messages" ref={scroller} role="log" aria-label={`Messages with ${open.name}`} tabIndex={0}>
              {open.messages.length ? <ChatThread label={`Messages with ${open.name}`} messages={open.messages} /> : <EmptyState icon="chat" title={`Say hello to ${open.name.split(' ')[0]}`} />}
            </div>
            <div className="ui-inbox-write">
              <Composer key={open.id} label={`Message to ${open.name}`} onSend={(text) => void send(text)} />
            </div>
          </>
        ) : (
          <EmptyState icon="chat" title="Choose a conversation" />
        )}
      </section>
    </div>
  );
}
