import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Divider, Link, Text, Tile } from '../components/Primitives';
import { Backdrop, type BackdropTint } from '../components/site/Backdrop';
import type { FormConfig } from '../lib/useForm';
import { CodeForm, ForgotForm, NewPasswordForm, RegisterForm, ResendButton, SignInForm, type CodeValues, type ForgotValues, type NewPasswordValues, type RegisterValues, type SignInValues } from './AuthForms';
import './templates.css';

/** Where the links between these pages go. */
export type AuthLinks = { login: string; register: string; forgot: string; terms?: string };

export type AuthLayoutProps = {
  title: ReactNode;
  note?: ReactNode;
  children: ReactNode;
  /** The way to the neighbouring page. */
  foot?: ReactNode;
  /** 2, 5 and night are dark enough for small white text. */
  tint?: BackdropTint;
  /** What the picture side says; it is left out on narrow screens. */
  claim: string;
  points?: string[];
};

/** A form on one side, a picture of the brand on the other. On a narrow screen only the form is left. */
export function AuthLayout({ title, note, children, foot, tint = 2, claim, points = [] }: AuthLayoutProps) {
  return (
    <div className="ui-auth">
      <main className="ui-auth-main">
        <div className="ui-auth-brand">
          <Tile icon="mark" tone="accent" />
          <b>Acme</b>
        </div>
        <div className="ui-auth-body">
          <div className="ui-auth-head">
            <Text as="h1" size="title">
              {title}
            </Text>
            {note ? <Text tone="muted">{note}</Text> : null}
          </div>
          {children}
          {foot ? (
            <Text size="small" tone="muted" className="ui-auth-foot">
              {foot}
            </Text>
          ) : null}
        </div>
      </main>
      <Backdrop as="aside" tint={tint} rounded className="ui-auth-side" aria-label="About Acme">
        <Text as="p" size="title">
          {claim}
        </Text>
        {points.length > 0 ? (
          <ul className="ui-auth-points">
            {points.map((point) => (
              <li key={point}>
                <Icon name="check" />
                {point}
              </li>
            ))}
          </ul>
        ) : null}
      </Backdrop>
    </div>
  );
}

export function Login({ onSubmit, onPasskey, links }: { onSubmit: FormConfig<SignInValues>['onSubmit']; /** Leave it out to hide the button. */ onPasskey?: () => void; links: AuthLinks }) {
  return (
    <AuthLayout
      tint={5}
      title="Welcome back"
      note="Sign in to go on where you stopped."
      claim="Every conversation, where you left it."
      points={['On all your devices at once', 'Encrypted from end to end', 'No ads, ever']}
      foot={
        <>
          New here? <Link href={links.register} underline>Create an account</Link>
        </>
      }
    >
      <SignInForm onSubmit={onSubmit} forgotHref={links.forgot} />
      {onPasskey ? (
        <>
          <Divider label="or" />
          <Button size="lg" block icon="key" onClick={onPasskey}>
            Use a passkey
          </Button>
        </>
      ) : null}
    </AuthLayout>
  );
}

export function Register({ onSubmit, links }: { onSubmit: FormConfig<RegisterValues>['onSubmit']; links: AuthLinks }) {
  return (
    <AuthLayout
      title="Create an account"
      note="It takes a minute. No card needed."
      claim="Start with a message. Grow into a workspace."
      points={['Free for up to five people', 'Bring your team when you are ready', 'Leave with all your data']}
      foot={
        <>
          Already with us? <Link href={links.login} underline>Sign in</Link>
        </>
      }
    >
      <RegisterForm onSubmit={onSubmit} termsHref={links.terms} />
    </AuthLayout>
  );
}

/** The answer is the same whether there is an account or not, so nobody can find out who has one. */
export function Forgot({ onSubmit, links, resendAfter }: { onSubmit: FormConfig<ForgotValues>['onSubmit']; links: AuthLinks; resendAfter?: number }) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const heading = useRef<HTMLElement>(null);
  useEffect(() => {
    if (sentTo) heading.current?.focus();
  }, [sentTo]);
  const back = <Link href={links.login}>Back to sign in</Link>;
  if (sentTo) {
    return (
      <AuthLayout
        tint={5}
        claim="Locked out happens. Back in takes a minute."
        title={
          <span ref={heading} tabIndex={-1}>
            Look in your mail
          </span>
        }
        note={
          <>
            If there is an account for <b>{sentTo}</b>, a link to choose a new password is on its way. It works for an hour.
          </>
        }
        foot={back}
      >
        <div className="ui-auth-row">
          <ResendButton wait={resendAfter} onResend={() => onSubmit({ email: sentTo })} />
          <Button variant="ghost" onClick={() => setSentTo(null)}>
            Use another email
          </Button>
        </div>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Forgot your password?" note="Tell us your email, and we send a link to choose a new one." tint={5} claim="Locked out happens. Back in takes a minute." foot={back}>
      <ForgotForm
        onSubmit={async (values) => {
          const problem = await onSubmit(values);
          if (!problem) setSentTo(values.email.trim());
          return problem;
        }}
      />
    </AuthLayout>
  );
}

export function NewPassword({ onSubmit, links }: { onSubmit: FormConfig<NewPasswordValues>['onSubmit']; links: AuthLinks }) {
  return (
    <AuthLayout title="Choose a new password" note="All other devices are signed out when you save it." tint={5} claim="Locked out happens. Back in takes a minute." foot={<Link href={links.login}>Back to sign in</Link>}>
      <NewPasswordForm onSubmit={onSubmit} />
    </AuthLayout>
  );
}

export function Otp({ onSubmit, onResend, sentTo, links, resendAfter }: { onSubmit: FormConfig<CodeValues>['onSubmit']; onResend: () => unknown; /** Where the code went: "m…@example.com". */ sentTo: string; links: AuthLinks; resendAfter?: number }) {
  return (
    <AuthLayout
      title="Enter the code"
      note={
        <>
          We sent six digits to <b>{sentTo}</b>.
        </>
      }
      tint="night"
      claim="Two keys are better than one."
      points={['A code works once, for ten minutes', 'We never ask for it by phone or chat']}
      foot={<Link href={links.login}>Use another account</Link>}
    >
      <CodeForm onSubmit={onSubmit} />
      <div className="ui-auth-row">
        <ResendButton wait={resendAfter} onResend={onResend} />
      </div>
    </AuthLayout>
  );
}
