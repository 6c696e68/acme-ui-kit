import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { ColorSwatches, type Swatch } from '../components/ColorSwatches';
import { EmptyState } from '../components/EmptyState';
import type { IconName } from '../components/Icon';
import { Surface, Text, Tile } from '../components/Primitives';
import { Segmented } from '../components/Segmented';
import { Backdrop } from '../components/site/Backdrop';
import { Band } from '../components/site/Band';
import { FeatureSplit } from '../components/site/Features';
import { ChatThread, type ChatMessage } from '../components/Thread';
import { WaveBars } from '../components/WaveBars';
import { PageState, type PageStateProps } from './PageState';
import './AppDownload.css';

export type AppDownloadProps = PageStateProps & {
  /** The conversation in the phone. */
  messages: ChatMessage[];
  /** The shape of the voice note, 0 to 1. */
  levels: number[];
  /** What the voice note says; it is read out by a voice of this device. */
  transcript: string;
  chapters: { id: string; title: string; note: string; icon: IconName }[];
  /** Colours of the phone; the first one that is available is chosen at the start. */
  swatches: Swatch[];
  /** Where "Get started" goes. */
  appHref: string;
};

const TITLE = 'Acme on your phone';
const ARROW_WORDS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
const VOICE_WAIT = 1000;

export function AppDownload({ loading, error, onRetry, ...data }: AppDownloadProps) {
  if (loading || error) {
    return (
      <Band>
        <PageState title={TITLE} loading={loading} error={error} onRetry={onRetry} />
      </Band>
    );
  }
  if (data.messages.length === 0) {
    return (
      <Band className="ui-appdl-empty">
        <Text as="h1" size="title">
          {TITLE}
        </Text>
        <EmptyState title="No conversation yet." action={<Button href={data.appHref}>Get started</Button>} />
      </Band>
    );
  }
  return <Tour key={JSON.stringify(data.swatches.map((swatch) => [swatch.value, Boolean(swatch.disabled)]))} {...data} />;
}

function Tour({ messages, levels, transcript, chapters, swatches, appHref }: Omit<AppDownloadProps, keyof PageStateProps>) {
  const [preview, setPreview] = useState<'chat' | 'voice'>('chat');
  const [colour, setColour] = useState(swatches.find((swatch) => !swatch.disabled)?.value);
  const accent = swatches.find((swatch) => swatch.value === colour)?.accent;

  return (
    // The night page is dark in both themes, and so is everything that stands on it.
    <Backdrop tint="night" data-theme="dark" className="ui-appdl">
      <div className="ui-site-wrap ui-appdl-grid">
        <Text as="h1" size="display" className="ui-appdl-head">
          {TITLE}
        </Text>
        <div className="ui-appdl-device">
          <Surface variant="plain" className="ui-appdl-phone" data-accent={accent}>
            <span className="ui-appdl-speaker" aria-hidden="true" />
            {preview === 'chat' ? <ChatThread label="Example chat" messages={messages} /> : <VoiceNote key={JSON.stringify([transcript, levels])} levels={levels} transcript={transcript} />}
          </Surface>
        </div>
        <div className="ui-appdl-controls">
          <Segmented
            aria-label="Preview"
            value={preview}
            onChange={setPreview}
            options={[
              { value: 'chat', label: 'Chat' },
              { value: 'voice', label: 'Voice' },
            ]}
          />
          <ColorSwatches aria-label="Phone colour" options={swatches} value={colour} onChange={setColour} />
        </div>
        <div className="ui-appdl-chapters">
          {chapters.map((chapter) => (
            <Surface key={chapter.id} className="ui-appdl-card">
              <FeatureSplit className="ui-appdl-chapter" title={chapter.title} note={chapter.note} media={<Tile icon={chapter.icon} tone="accent" size="lg" />} />
            </Surface>
          ))}
        </div>
        <div className="ui-appdl-get">
          <Button variant="light" href={appHref}>
            Get started
          </Button>
          <Text as="p" size="small">
            Example only. No store download.
          </Text>
        </div>
      </div>
    </Backdrop>
  );
}

/** Only a voice that runs on this device: a remote one would send the text away. */
function localVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const local = voices.filter((voice) => voice.localService);
  return local.find((voice) => voice.lang.toLowerCase().startsWith('en')) ?? local[0];
}

/**
 * The note read word by word, one utterance each, so progress follows completed words and pausing is
 * stopping at a word. Speech is touched only after a press.
 */
function useSpokenWords(words: string[]) {
  const [done, setDone] = useState(0);
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused' | 'unavailable'>('idle');
  // Each start and stop opens a new run; what an older one reports late is ignored.
  const run = useRef(0);
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const stopWaiting = useRef<(() => void) | null>(null);

  const stop = () => {
    run.current += 1;
    stopWaiting.current?.();
    stopWaiting.current = null;
    if (current.current) {
      current.current = null;
      window.speechSynthesis?.cancel();
    }
  };
  const fail = () => {
    stop();
    setStatus('unavailable');
  };

  const speak = (from: number, voice: SpeechSynthesisVoice, mine: number) => {
    const word = words[from];
    if (word === undefined) {
      current.current = null;
      setStatus('idle');
      return;
    }
    try {
      const utterance = new window.SpeechSynthesisUtterance(word);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.onend = () => {
        if (mine !== run.current) return;
        setDone(from + 1);
        speak(from + 1, voice, mine);
      };
      utterance.onerror = () => {
        if (mine === run.current) fail();
      };
      current.current = utterance;
      window.speechSynthesis.speak(utterance);
    } catch {
      fail();
    }
  };

  const play = () => {
    stop();
    const mine = run.current;
    const from = done >= words.length ? 0 : done;
    const synth = window.speechSynthesis;
    if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') return setStatus('unavailable');
    setDone(from);
    setStatus('playing');
    const start = () => {
      const voice = localVoice(synth.getVoices());
      if (voice) speak(from, voice, mine);
      else setStatus('unavailable');
    };
    if (synth.getVoices().length > 0) return start();
    const settle = () => {
      stopWaiting.current?.();
      stopWaiting.current = null;
      start();
    };
    const changed = () => {
      if (synth.getVoices().length > 0) settle();
    };
    const timer = window.setTimeout(settle, VOICE_WAIT);
    synth.addEventListener('voiceschanged', changed);
    stopWaiting.current = () => {
      window.clearTimeout(timer);
      synth.removeEventListener('voiceschanged', changed);
    };
  };

  const pause = () => {
    stop();
    setStatus('paused');
  };

  const jump = (to: number) => {
    stop();
    setDone(Math.min(words.length, Math.max(0, to)));
    setStatus('idle');
  };
  /** A place further on goes to the next word boundary, one further back to the one before. */
  const seek = (place: number) => {
    const forward = place > done / words.length;
    jump(forward ? Math.ceil(place * words.length - 1e-9) : Math.floor(place * words.length + 1e-9));
  };

  useEffect(() => stop, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { done, status, play, pause, seek, step: (by: number) => jump(done + by) };
}

function VoiceNote({ levels, transcript }: { levels: number[]; transcript: string }) {
  const words = transcript.split(/\s+/).filter(Boolean);
  const { done, status, play, pause, seek, step } = useSpokenWords(words);
  const playable = words.length > 0 && levels.length > 0;
  const playing = status === 'playing';

  return (
    <div className="ui-appdl-voice">
      {playable ? (
        <>
          {/* The arrows of WaveBars move by a share of the note; here each moves one word. */}
          <div
            onKeyDownCapture={(event) => {
              const by = ARROW_WORDS[event.key];
              if (by === undefined) return;
              event.preventDefault();
              event.stopPropagation();
              step(by);
            }}
          >
            <WaveBars label="Voice note" levels={levels} progress={done / words.length} onSeek={seek} />
          </div>
          <div className="ui-appdl-player">
            <Button icon={playing ? 'pause' : 'play'} onClick={playing ? pause : play}>
              {playing ? 'Pause' : done === words.length ? 'Replay' : done > 0 || status === 'paused' ? 'Resume' : 'Play note'}
            </Button>
            <Text size="small" tone="muted">
              Word {done} of {words.length}
            </Text>
          </div>
        </>
      ) : (
        <Text as="p">No voice note.</Text>
      )}
      {words.length > 0 ? (
        <p className="ui-appdl-transcript">
          {words.map((word, index) => (
            <span key={index} data-said={index < done ? '' : undefined}>
              {word}{' '}
            </span>
          ))}
        </p>
      ) : null}
      <p className="ui-appdl-status" role="status">
        {status === 'unavailable' ? 'Playback unavailable. Read the transcript.' : ''}
      </p>
    </div>
  );
}
