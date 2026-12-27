import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { ToastProvider } from '../components/Toast';
import * as demo from '../demo/account';
import { Forgot, Login, Otp } from './Auth';
import { ServerError } from './Errors';
import { Settings, type SettingsProps } from './Settings';

const LINKS = { login: '#login', register: '#register', forgot: '#forgot' };
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const settle = (action: () => void) => act(async () => action());

function settings(over: Partial<SettingsProps> = {}) {
  const done = () => Promise.resolve();
  const props: SettingsProps = {
    profile: demo.profile,
    onProfile: done,
    onDelete: done,
    security: { twoStep: false, setupKey: demo.SETUP_KEY, sessions: demo.sessions, onPassword: done, onTwoStepOn: done, onTwoStepOff: done, onEndSessions: done },
    notices: demo.notices,
    onNotices: done,
    keys: { keys: demo.keys, onCreate: async ({ name, access }) => ({ secret: 'acme_demo_12345678', key: { id: 'new', name, access, hint: '5678', created: new Date(), used: null } }), onRevoke: done },
    billing: { plan: demo.plan, card: demo.card, invoices: demo.invoices, onCard: done, onCancelPlan: done, onDownload: () => undefined },
    ...over,
  };
  render(
    <ToastProvider>
      <Settings {...props} />
    </ToastProvider>,
  );
}

const tab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));

describe('sign-in pages', () => {
  it('Login marks an empty submit and sends the values when they are fine', async () => {
    const onSubmit = vi.fn();
    render(<Login onSubmit={onSubmit} links={LINKS} />);
    press('Sign in');
    expect(screen.getByText('Enter your email.')).toBeTruthy();
    expect(screen.getByText('Enter your password.')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Use a passkey' })).toBeNull();
    type('Email', 'maya@example.com');
    type('Password', 'secret');
    await settle(() => press('Sign in'));
    expect(onSubmit).toHaveBeenCalledWith({ email: 'maya@example.com', password: 'secret', remember: true });
  });

  it('Forgot says where to look, and a failed second message can be asked for at once', async () => {
    const onSubmit = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('down'));
    render(<Forgot onSubmit={onSubmit} links={LINKS} resendAfter={0} />);
    type('Email', 'maya@example.com');
    await settle(() => press('Send the link'));
    expect(document.activeElement?.textContent).toBe('Look in your mail');
    expect(screen.getByText('maya@example.com')).toBeTruthy();
    await settle(() => press('Send it again'));
    expect(screen.getByRole('alert').textContent).toBe('It could not be sent.');
    expect(screen.getByRole('button', { name: 'Send it again' })).toBeTruthy();
  });

  it('Otp sends the code with the last digit, once, and holds the second message back', async () => {
    const onSubmit = vi.fn().mockResolvedValue({ errors: { code: 'Not right.' } });
    render(<Otp onSubmit={onSubmit} onResend={() => undefined} sentTo="m…@example.com" links={LINKS} resendAfter={30} />);
    expect(screen.queryByRole('button', { name: 'Send it again' })).toBeNull();
    await settle(() => void fireEvent.paste(screen.getAllByRole('textbox')[0] as HTMLElement, { clipboardData: { getData: () => '123 456' } }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({ code: '123456' });
    expect(screen.getByText('Not right.')).toBeTruthy();
  });

  it('ServerError offers another try and the number for support', () => {
    const onRetry = vi.fn();
    render(<ServerError onRetry={onRetry} reference="AB-1" />);
    press('Try again');
    expect(onRetry).toHaveBeenCalled();
    expect(screen.getByText('AB-1')).toBeTruthy();
  });
});

describe('Settings', () => {
  it('saves the profile only after a change, says so, and keeps what was typed when the tab changes', async () => {
    settings();
    const save = within(screen.getByRole('form', { name: 'Profile' })).getByRole('button', { name: 'Save changes' }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    type('Full name', 'Mia');
    tab('Billing');
    expect(screen.queryByRole('form', { name: 'Profile' })).toBeNull();
    tab('Profile');
    expect((screen.getByLabelText('Full name') as HTMLInputElement).value).toBe('Mia');
    await settle(() => fireEvent.click(save));
    expect(screen.getByText('Profile saved')).toBeTruthy();
    expect(save.disabled).toBe(true);
  });

  it('deletes the account only when the user name was typed', async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined);
    settings({ onDelete });
    press('Delete…');
    press('Delete for good');
    expect(screen.getByText('Type maya to go on.')).toBeTruthy();
    expect(onDelete).not.toHaveBeenCalled();
    type('Type maya to confirm', 'maya');
    await settle(() => press('Delete for good'));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('asks before a key is revoked', async () => {
    settings({ defaultTab: 'keys' });
    press('Revoke Old till');
    expect(screen.getByRole('alertdialog', { name: 'Revoke Old till?' })).toBeTruthy();
    press('Cancel');
    expect(screen.getByRole('button', { name: 'Revoke Old till' })).toBeTruthy();
    press('Revoke Old till');
    await settle(() => press('Revoke'));
    expect(screen.queryByRole('button', { name: 'Revoke Old till' })).toBeNull();
  });

  it('shows a new key once, and refuses a name that is taken', async () => {
    settings({ defaultTab: 'keys' });
    press('New key');
    type('Name', 'shop WEBSITE');
    press('Create key');
    expect(screen.getByText('There is already a key with this name.')).toBeTruthy();
    type('Name', 'Mail bot');
    await settle(() => press('Create key'));
    expect(screen.getByText('acme_demo_12345678')).toBeTruthy();
    press('I have saved it');
    expect(screen.queryByText('acme_demo_12345678')).toBeNull();
    expect(screen.getByRole('button', { name: 'Revoke Mail bot' })).toBeTruthy();
  });

  it('turns two-step sign-in on only with a right code', async () => {
    const onTwoStepOn = vi.fn().mockResolvedValueOnce({ errors: { code: 'Not right.' } }).mockResolvedValueOnce(undefined);
    settings({ defaultTab: 'security', security: { twoStep: false, setupKey: demo.SETUP_KEY, sessions: demo.sessions, onPassword: () => undefined, onTwoStepOn, onTwoStepOff: () => Promise.resolve(), onEndSessions: () => Promise.resolve() } });
    const control = screen.getByRole('switch', { name: 'Ask for a code' });
    fireEvent.click(control);
    const dialog = screen.getByRole('dialog', { name: 'Turn on two-step sign-in' });
    const paste = () => settle(() => void fireEvent.paste(within(dialog).getAllByRole('textbox')[0] as HTMLElement, { clipboardData: { getData: () => '123456' } }));
    await paste();
    expect(within(dialog).getByText('Not right.')).toBeTruthy();
    expect(control.getAttribute('aria-checked')).toBe('false');
    await settle(() => fireEvent.click(within(dialog).getByRole('button', { name: 'Turn on' })));
    expect(control.getAttribute('aria-checked')).toBe('true');
  });

  it('signs out the other devices, never this one', async () => {
    settings({ defaultTab: 'security' });
    press('Sign out the others');
    await settle(() => press('Sign out'));
    expect(screen.getByText('Studio laptop')).toBeTruthy();
    expect(screen.queryByText('Shop counter')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sign out the others' })).toBeNull();
  });

  it('changes the card and keeps only its end', async () => {
    settings({ defaultTab: 'billing' });
    press('Change');
    type('Card number', '5555555555554444');
    type('Expires', '1239');
    type('Security code', '123');
    await settle(() => press('Save card'));
    expect(screen.getByText('Card ending in 4444')).toBeTruthy();
    expect(screen.getByText('Expires 12 / 39')).toBeTruthy();
  });
});
