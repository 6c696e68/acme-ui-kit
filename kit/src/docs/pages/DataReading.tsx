import { useState } from 'react';
import { Highlight } from '../../components/Highlight';
import { SearchInput } from '../../components/Input';
import { Prose, Quote } from '../../components/Prose';
import { ReadMore } from '../../components/ReadMore';
import { TableOfContents, type TocItem } from '../../components/TableOfContents';
import { DocPage, Example, Section } from '../Demo';

const TOC: TocItem[] = [
  { id: 'reading-quiet', text: 'Quiet by default', level: 2 },
  { id: 'reading-people', text: 'What people told us', level: 2 },
  { id: 'reading-change', text: 'What we changed', level: 4 },
];

export function DataReading() {
  const [query, setQuery] = useState('nguyen');
  const [section, setSection] = useState('reading-quiet');

  return (
    <DocPage title="Reading" lead="Long text, quotations, search marks, shortened paragraphs and the outline of a page.">
      <Section title="Table of contents" note="The heading being read is marked as the current location. A hash router can take over the press with onNavigate.">
        <Example
          layout="block"
          code={`<TableOfContents
  items={items}
  label="On this page"
  onNavigate={(id) => go(id)}
/>`}
        >
          <TableOfContents
            items={TOC}
            label="On this page"
            onNavigate={(id) => {
              setSection(id);
              document.getElementById(id)?.scrollIntoView?.();
            }}
          />
          <h3 id="reading-quiet">Quiet by default</h3>
          <p>
            Nothing makes a sound while the quiet hours last, not a buzz in a pocket nor a light on a table. From ten in the evening to seven in the morning, messages wait for a
            time that is yours, and nothing asks for an answer before breakfast. People you name can still get through, and a call from them rings as usual. You can answer when
            you are ready, and the morning is soon enough for everything that is not a person.
          </p>
          <h3 id="reading-people">What people told us</h3>
          <p>
            Nearly everyone had switched a phone off that week, at dinner, in a meeting or just to finish a page of a book. They did not ask for fewer messages, only for fewer
            interruptions, and they were not asking for much. What they missed was the feeling of being caught mid-thought, and they wanted the choice back. They wanted to look up
            from the table and find the people across it still there, with no screen glowing between them.
          </p>
          <h4 id="reading-change">What we changed</h4>
          <p>
            Quiet now comes first, and every reminder has to say why it interrupts. A reminder waits until the quiet hours end, then names what it is for and who asked for it, so
            the reason is clear before anyone looks and nothing pulls a person out of a meal for a message that could wait. That is the whole change: the phone waits, and the
            person in front of you does not have to compete with it. The current section is {section}.
          </p>
        </Example>
      </Section>
      <Section title="Prose and quote" note="Prose styles plain headings, paragraphs, lists, quotes and links. A quote is a figure with its source.">
        <Example
          layout="column"
          code={`<Prose size="sm">
  <p>Most apps treat silence as a setting.</p>
  <blockquote>I want messages at a time that is mine.</blockquote>
</Prose>
<Quote by="Maya Osei" role="Head of Support" source="Acme Journal">
  Quiet first, noise when you ask for it.
</Quote>`}
        >
          <Prose size="sm">
            <h2>Quiet first</h2>
            <p>Most apps treat silence as a setting. We wanted it the other way round: quiet first, noise when you ask for it.</p>
            <ul>
              <li>Nothing makes a sound from ten in the evening to seven in the morning.</li>
              <li>People you name can always get through.</li>
            </ul>
            <blockquote>I do not want fewer messages. I want them at a time that is mine.</blockquote>
          </Prose>
          <Quote by="Maya Osei" role="Head of Support" source="Acme Journal">
            Quiet first, noise when you ask for it.
          </Quote>
        </Example>
      </Section>
      <Section title="Highlight" note="Matching ignores case and accents, and keeps the original spelling.">
        <Example
          layout="column"
          code={`<SearchInput aria-label="Find words" value={query} onChange={setQuery} />
<Highlight text="Nguyễn Văn Hà ở Đà Nẵng" query={query} />`}
        >
          <SearchInput aria-label="Find words" value={query} onChange={setQuery} placeholder="Try nguyen or da nang" />
          <p>
            <Highlight text="Nguyễn Văn Hà ở Đà Nẵng gọi Nguyễn." query={query} />
          </p>
        </Example>
      </Section>
      <Section title="Read more" note="The button appears only when the text is cut, and comes back when the space is too narrow again.">
        <Example
          layout="block"
          code={`<ReadMore lines={2} moreLabel="Read the note" lessLabel="Close the note">
  <p>…</p>
</ReadMore>`}
        >
          <ReadMore lines={2} moreLabel="Read the note" lessLabel="Close the note">
            <p>
              We asked forty shops and families when they last switched a phone off to get away from messages. Nearly all of them had done it that week. At Acme we took that as a
              starting point: the quiet hours come first, and every reminder has a reason to interrupt them. A reminder waits until the quiet hours end, then says what it is for
              and who asked for it, so nobody is pulled out of a meal or a conversation for a message that could have waited until morning.
            </p>
          </ReadMore>
        </Example>
      </Section>
    </DocPage>
  );
}
