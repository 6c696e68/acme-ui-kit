import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { emailProblem } from '../../lib/rules';
import { useForm, type FormConfig } from '../../lib/useForm';
import { Accordion } from '../Accordion';
import { Alert } from '../Alert';
import { Button } from '../Button';
import { Field } from '../Field';
import { Form } from '../Form';
import { Input } from '../Input';
import { Text } from '../Primitives';
import { Backdrop, type BackdropTint } from './Backdrop';

/** Questions people ask before they start. */
export function Faq({ items, className }: { items: Array<{ question: string; answer: ReactNode }>; className?: string }) {
  return <Accordion className={cx('ui-faq', className)} single items={items.map((item) => ({ value: item.question, title: item.question, content: item.answer }))} />;
}

/** The last word of a page: the promise again, and the button. */
export function CtaBand({ title, note, actions, tint = 2, className }: { title: ReactNode; note?: ReactNode; actions: ReactNode; tint?: BackdropTint; className?: string }) {
  return (
    <Backdrop tint={tint} rounded className={cx('ui-cta', className)}>
      <Text as="h2" size="title" className="ui-section-title">
        {title}
      </Text>
      {note ? (
        <Text as="p" size="lead">
          {note}
        </Text>
      ) : null}
      <div className="ui-hero-actions">{actions}</div>
    </Backdrop>
  );
}

export type NewsletterProps = { onSubmit: FormConfig<{ email: string }>['onSubmit']; label?: string; note?: ReactNode; className?: string };

/** One field and one button. The thanks take the place of the form. */
export function Newsletter({ onSubmit, label = 'Your email', note = 'Once a month. Leave with one press.', className }: NewsletterProps) {
  const form = useForm({ initial: { email: '' }, validate: ({ email }) => ({ email: emailProblem(email, 'your email') }), onSubmit });
  if (form.saved) {
    return (
      <Alert tone="positive" className={className} title="You are on the list">
        The next letter goes to {form.values.email.trim()}.
      </Alert>
    );
  }
  return (
    <Form form={form} className={cx('ui-newsletter', className)} aria-label="Newsletter">
      <Field label={label} hint={note} error={form.errors.email}>
        <div className="ui-newsletter-row">
          <Input {...form.bind('email')} type="email" autoComplete="email" placeholder="name@example.com" iconStart="mail" />
          <Button type="submit" variant="primary" loading={form.submitting}>
            Subscribe
          </Button>
        </div>
      </Field>
    </Form>
  );
}
