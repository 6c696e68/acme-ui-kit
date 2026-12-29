import { useEffect, useState } from 'react';
import { Button } from '../components/Button';
import { Checkbox } from '../components/Choice';
import { Field } from '../components/Field';
import { Form } from '../components/Form';
import { Input, PasswordInput, type InputSize } from '../components/Input';
import { PasswordStrength } from '../components/MaskedInput';
import { OtpInput } from '../components/OtpInput';
import { Link, Text } from '../components/Primitives';
import { emailProblem, needed, newPasswordProblem, repeatProblem } from '../lib/rules';
import { useForm, type FormConfig, type FormState } from '../lib/useForm';

export type SignInValues = { email: string; password: string; remember: boolean };

export function SignInForm({ onSubmit, forgotHref = '#' }: { onSubmit: FormConfig<SignInValues>['onSubmit']; forgotHref?: string }) {
  const form = useForm<SignInValues>({
    initial: { email: '', password: '', remember: true },
    validate: ({ email, password }) => ({
      email: emailProblem(email, 'your email'),
      password: password ? '' : 'Enter your password.',
    }),
    onSubmit,
  });
  return (
    <Form form={form} aria-label="Sign in">
      <Field label="Email" error={form.errors.email}>
        <Input {...form.bind('email')} type="email" size="lg" autoComplete="username" placeholder="name@example.com" />
      </Field>
      <Field label="Password" error={form.errors.password} labelEnd={<Link href={forgotHref}>Forgot it?</Link>}>
        <PasswordInput {...form.bind('password')} size="lg" />
      </Field>
      <Checkbox label="Keep me signed in" checked={form.values.remember} onChange={(on) => form.set('remember', on)} />
      <Button type="submit" variant="primary" size="lg" block loading={form.submitting}>
        Sign in
      </Button>
    </Form>
  );
}

/** A new password and the same again, with how strong it is. For any form that has both values. */
export function NewPasswordFields<Values extends { password: string; repeat: string }>({ form, size, label = 'Password' }: { form: FormState<Values>; size?: InputSize; label?: string }) {
  return (
    <>
      <Field label={label} error={form.errors.password} hint={form.values.password ? undefined : 'At least 8 characters. A few words in a row work well.'}>
        <PasswordInput value={form.values.password} onChange={(text) => form.set('password', text as Values['password'])} size={size} autoComplete="new-password" />
        {form.values.password ? <PasswordStrength value={form.values.password} /> : null}
      </Field>
      <Field label="Repeat the password" error={form.errors.repeat}>
        <PasswordInput value={form.values.repeat} onChange={(text) => form.set('repeat', text as Values['repeat'])} size={size} autoComplete="new-password" />
      </Field>
    </>
  );
}

export type RegisterValues = { name: string; email: string; password: string; repeat: string; terms: boolean };

export function RegisterForm({ onSubmit, termsHref = '#' }: { onSubmit: FormConfig<RegisterValues>['onSubmit']; termsHref?: string }) {
  const form = useForm<RegisterValues>({
    initial: { name: '', email: '', password: '', repeat: '', terms: false },
    validate: ({ name, email, password, repeat, terms }) => ({
      name: needed(name, 'your name'),
      email: emailProblem(email, 'your email'),
      password: newPasswordProblem(password),
      repeat: repeatProblem(repeat, password),
      terms: terms ? '' : 'Accept the terms to create an account.',
    }),
    onSubmit,
  });
  return (
    <Form form={form} aria-label="Create an account">
      <Field label="Full name" error={form.errors.name}>
        <Input {...form.bind('name')} size="lg" autoComplete="name" />
      </Field>
      <Field label="Email" error={form.errors.email}>
        <Input {...form.bind('email')} type="email" size="lg" autoComplete="email" placeholder="name@example.com" />
      </Field>
      <NewPasswordFields form={form} size="lg" />
      <Field group label="Terms" error={form.errors.terms}>
        <Checkbox
          label={
            <>
              I accept the <Link href={termsHref} underline>terms of use</Link>
            </>
          }
          checked={form.values.terms}
          onChange={(on) => form.set('terms', on)}
        />
      </Field>
      <Button type="submit" variant="primary" size="lg" block loading={form.submitting}>
        Create account
      </Button>
    </Form>
  );
}

export type ForgotValues = { email: string };

export function ForgotForm({ onSubmit }: { onSubmit: FormConfig<ForgotValues>['onSubmit'] }) {
  const form = useForm<ForgotValues>({ initial: { email: '' }, validate: ({ email }) => ({ email: emailProblem(email, 'your email') }), onSubmit });
  return (
    <Form form={form} aria-label="Reset the password">
      <Field label="Email" error={form.errors.email}>
        <Input {...form.bind('email')} type="email" size="lg" autoComplete="username" placeholder="name@example.com" />
      </Field>
      <Button type="submit" variant="primary" size="lg" block loading={form.submitting}>
        Send the link
      </Button>
    </Form>
  );
}

export type NewPasswordValues = { password: string; repeat: string };

export function NewPasswordForm({ onSubmit }: { onSubmit: FormConfig<NewPasswordValues>['onSubmit'] }) {
  const form = useForm<NewPasswordValues>({
    initial: { password: '', repeat: '' },
    validate: ({ password, repeat }) => ({ password: newPasswordProblem(password), repeat: repeatProblem(repeat, password) }),
    onSubmit,
  });
  return (
    <Form form={form} aria-label="Choose a new password">
      <NewPasswordFields form={form} size="lg" label="New password" />
      <Button type="submit" variant="primary" size="lg" block loading={form.submitting}>
        Save the password
      </Button>
    </Form>
  );
}

export type CodeValues = { code: string };

/** Asks for a one-time code. The sixth digit sends it; a refused code can be typed over. */
export function CodeForm({ onSubmit, submitLabel = 'Verify' }: { onSubmit: FormConfig<CodeValues>['onSubmit']; submitLabel?: string }) {
  const form = useForm<CodeValues>({
    initial: { code: '' },
    validate: ({ code }) => ({ code: code.length === 6 ? '' : 'Enter all six digits.' }),
    onSubmit,
  });
  return (
    <Form form={form} aria-label="One-time code">
      <Field group label="Code" error={form.errors.code}>
        <OtpInput {...form.bind('code')} groupSize={3} onComplete={() => void form.submit()} />
      </Field>
      <Button type="submit" variant="primary" size="lg" block loading={form.submitting}>
        {submitLabel}
      </Button>
    </Form>
  );
}

/** "Send it again", held back for a while after each message. */
export function ResendButton({ onResend, wait = 30 }: { onResend: () => unknown; wait?: number }) {
  const [left, setLeft] = useState(wait);
  const [failed, setFailed] = useState(false);
  const resend = async () => {
    setFailed(false);
    setLeft(wait);
    try {
      await onResend();
    } catch {
      setFailed(true);
      setLeft(0);
    }
  };
  useEffect(() => {
    if (left <= 0) return undefined;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  if (left > 0) {
    return (
      <Text size="small" tone="muted">
        You can ask for another one in {left} s.
      </Text>
    );
  }
  return (
    <>
      <Button variant="ghost" onClick={() => void resend()}>
        Send it again
      </Button>
      {failed ? (
        <Text size="small" tone="danger" role="alert">
          It could not be sent.
        </Text>
      ) : null}
    </>
  );
}
