import { useState } from 'react';
import { Calendar, type DateRange } from '../../components/Calendar';
import { DatePicker, DateRangePicker, RANGE_PRESETS, TimeInput, shortDate } from '../../components/DatePicker';
import { Field, FormRow } from '../../components/Field';
import { FileUpload, type UploadItem } from '../../components/FileUpload';
import { Stack, Text } from '../../components/Primitives';
import { addDays, startOfDay } from '../../lib/dates';
import { DocPage, Example, Section } from '../Demo';

const TODAY = startOfDay(new Date());
const weekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

// Files as an app would hold them half way through an upload.
const SENT: UploadItem[] = [
  { id: 'brief', file: new File(['x'.repeat(48200)], 'launch-brief.pdf', { type: 'application/pdf' }), progress: 100 },
  { id: 'photo', file: new File(['x'.repeat(912000)], 'storefront-photo-with-a-rather-long-file-name-from-the-camera.png', { type: 'image/png' }), progress: 62 },
  { id: 'video', file: new File(['x'.repeat(2400)], 'walkthrough.mov', { type: 'video/quicktime' }), error: 'This kind of file is not accepted.' },
];

export function FormsDates() {
  const [due, setDue] = useState<Date | null>(addDays(TODAY, 3));
  const [period, setPeriod] = useState<DateRange>([addDays(TODAY, -6), TODAY]);
  const [picked, setPicked] = useState<Date | null>(TODAY);
  const [stay, setStay] = useState<DateRange>([addDays(TODAY, 2), addDays(TODAY, 6)]);

  return (
    <DocPage title="Dates and files" lead="A calendar, fields for one date, a range and a time, and an area to drop files on.">
      <Section title="Date fields" note="Type a date as YYYY-MM-DD or open the calendar. A date that does not exist puts the last one back.">
        <Example
          layout="column"
          code={`<DatePicker value={due} onChange={setDue} min={today} />
<DateRangePicker value={period} onChange={setPeriod} presets={RANGE_PRESETS} clearable />
<TimeInput defaultValue="09:30" />`}
        >
          <div className="doc-form">
            <Field label="Due date" hint={due ? `Due on ${shortDate(due)}.` : 'No due date.'}>
              <DatePicker value={due} onChange={setDue} min={TODAY} />
            </Field>
            <Field label="Report period">
              <DateRangePicker value={period} onChange={setPeriod} presets={RANGE_PRESETS} max={TODAY} clearable />
            </Field>
            <FormRow>
              <Field label="Starts">
                <TimeInput defaultValue="09:30" />
              </Field>
              <Field label="Delivery" error="Choose a working day.">
                <DatePicker isDisabled={weekend} />
              </Field>
            </FormRow>
          </div>
        </Example>
      </Section>

      <Section title="Calendar" note="Arrows move by a day or a week, Home and End to the ends of the week, PageUp and PageDown by a month.">
        <Example code={`<Calendar value={day} onChange={setDay} />
<Calendar mode="range" range={stay} onRangeChange={setStay} isDisabled={weekend} />`}>
          <Stack gap={10}>
            <Calendar aria-label="One day" value={picked} onChange={setPicked} />
            <Text size="small" tone="muted">
              {picked ? shortDate(picked) : 'No day picked'}
            </Text>
          </Stack>
          <Stack gap={10}>
            <Calendar aria-label="A stay" mode="range" range={stay} onRangeChange={setStay} min={TODAY} />
            <Text size="small" tone="muted">
              {stay[0] && stay[1] ? `${shortDate(stay[0])} to ${shortDate(stay[1])}` : 'Pick the last day'}
            </Text>
          </Stack>
        </Example>
      </Section>

      <Section title="File upload" note="A refused file stays in the list with its reason. The app sets the progress while it sends a file.">
        <Example layout="column" code={`<FileUpload accept=".pdf,image/*" maxSize={5_000_000} maxFiles={4} note="PDF or images, up to 5 MB each" onAdd={send} />`}>
          <div className="doc-form">
            <Field label="Attachments">
              <FileUpload defaultValue={SENT} accept=".pdf,image/*" maxSize={5_000_000} maxFiles={4} note="PDF or images, up to 5 MB each" />
            </Field>
          </div>
        </Example>
      </Section>
    </DocPage>
  );
}
