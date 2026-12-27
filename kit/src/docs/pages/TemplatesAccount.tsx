import { useToast } from '../../components/Toast';
import { card, invoices, keys, notices, plan, profile, sessions, SETUP_KEY } from '../../demo/account';
import { AppFrame } from '../../templates/AppFrame';
import { Forgot, Login, NewPassword, Otp, Register, type AuthLinks } from '../../templates/Auth';
import { Forbidden, Maintenance, NotFound, ServerError } from '../../templates/Errors';
import { Settings } from '../../templates/Settings';
import { APP_NAV } from '../demoNav';
import { routeHref } from '../router';

/* The pages of an account, wired to a stand-in for a server and to each other. */

const LINKS: AuthLinks = { login: routeHref('/templates/login'), register: routeHref('/templates/register'), forgot: routeHref('/templates/forgot'), terms: routeHref('/templates/register') };
const GOOD_CODE = '123456';

const wait = (time = 900) => new Promise<void>((resolve) => setTimeout(resolve, time));
const goTo = (path: string) => {
  window.location.hash = routeHref(path);
};

export function LoginDemo() {
  const { toast } = useToast();
  return (
    <Login
      links={LINKS}
      onPasskey={() => toast({ icon: 'key', title: 'Here the browser asks for the passkey' })}
      onSubmit={async ({ password }) => {
        await wait();
        if (password === 'wrong') return { message: 'The email or the password is not right.' };
        goTo('/templates/code');
        return undefined;
      }}
    />
  );
}

export function RegisterDemo() {
  return (
    <Register
      links={LINKS}
      onSubmit={async ({ email }) => {
        await wait();
        if (email.trim() === profile.email) return { errors: { email: 'There is already an account with this email.' } };
        goTo('/templates/code');
        return undefined;
      }}
    />
  );
}

export function ForgotDemo() {
  return <Forgot links={LINKS} onSubmit={() => wait()} />;
}

export function NewPasswordDemo() {
  const { toast } = useToast();
  return (
    <NewPassword
      links={LINKS}
      onSubmit={async () => {
        await wait();
        toast({ tone: 'positive', title: 'Password saved' });
        goTo('/templates/login');
      }}
    />
  );
}

export function OtpDemo() {
  const { toast } = useToast();
  return (
    <Otp
      links={LINKS}
      sentTo="m…@example.com"
      onResend={() => toast({ icon: 'mail', title: `The code is ${GOOD_CODE}`, description: 'This is a demo, so we can tell you.' })}
      onSubmit={async ({ code }) => {
        await wait();
        if (code !== GOOD_CODE) return { errors: { code: `This code is not right. In this demo it is ${GOOD_CODE}.` } };
        goTo('/templates/settings');
        return undefined;
      }}
    />
  );
}

const HOME = routeHref('/');

export function NotFoundDemo() {
  return <NotFound homeHref={HOME} />;
}

export function ForbiddenDemo() {
  const { toast } = useToast();
  return <Forbidden homeHref={HOME} onAsk={() => toast({ tone: 'positive', title: 'We passed it on' })} />;
}

export function ServerErrorDemo() {
  return <ServerError reference="7F2C-A91E" onRetry={() => window.location.reload()} />;
}

export function MaintenanceDemo() {
  return <Maintenance until="14:30" onRetry={() => window.location.reload()} />;
}

export function SettingsDemo() {
  const { toast } = useToast();
  return (
    <AppFrame nav={APP_NAV} current="settings" title="Settings" person={profile.name}>
      <Settings
        profile={profile}
        onProfile={async ({ handle }) => {
          await wait();
          return handle === 'admin' ? { errors: { handle: 'Somebody else has this user name.' } } : undefined;
        }}
        onDelete={async () => {
          await wait();
          goTo('/templates/login');
        }}
        security={{
          twoStep: false,
          setupKey: SETUP_KEY,
          sessions,
          onPassword: async ({ old }) => {
            await wait();
            return old === 'wrong' ? { errors: { old: 'This is not your password.' } } : undefined;
          },
          onTwoStepOn: async ({ code }) => {
            await wait();
            return code === GOOD_CODE ? undefined : { errors: { code: `This code is not right. In this demo it is ${GOOD_CODE}.` } };
          },
          onTwoStepOff: () => wait(),
          onEndSessions: () => wait(),
        }}
        notices={notices}
        onNotices={() => wait()}
        keys={{
          keys,
          onCreate: async ({ name, access }) => {
            await wait();
            const secret = `acme_demo_${Math.random().toString(16).slice(2, 14)}`;
            return { secret, key: { id: secret, name, access, hint: secret.slice(-4), created: new Date(), used: null } };
          },
          onRevoke: () => wait(),
        }}
        billing={{ plan, card, invoices, onCard: () => wait(), onCancelPlan: () => wait(), onDownload: (invoice) => toast({ icon: 'doc', title: `${invoice.id} is downloading` }) }}
      />
    </AppFrame>
  );
}
