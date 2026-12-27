import { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Dialog } from '../components/Dialog';
import { Field, FormActions } from '../components/Field';
import { Form } from '../components/Form';
import { Input } from '../components/Input';
import { Stack } from '../components/Primitives';
import { PageHeader } from '../components/Shell';
import { Tabs } from '../components/Tabs';
import { useToast } from '../components/Toast';
import { useForm, type FormConfig } from '../lib/useForm';
import { ProfileForm, type ProfileValues } from './ExampleForms';
import { SettingsBilling, type BillingProps } from './SettingsBilling';
import { SettingsKeys, type KeysProps } from './SettingsKeys';
import { SettingsNotices, type NoticeValues } from './SettingsNotices';
import { SettingsSecurity, type SecurityProps } from './SettingsSecurity';

/** Deleting takes typing the user name: a press by mistake is not enough. */
function DeleteForm({ handle, onDelete, onCancel }: { handle: string; onDelete: () => Promise<unknown>; onCancel: () => void }) {
  const form = useForm({
    initial: { typed: '' },
    validate: ({ typed }) => ({ typed: typed.trim() === handle ? '' : `Type ${handle} to go on.` }),
    onSubmit: async () => {
      await onDelete();
      onCancel();
    },
  });
  return (
    <Form form={form} aria-label="Delete the account">
      <Field label={`Type ${handle} to confirm`} error={form.errors.typed}>
        <Input {...form.bind('typed')} autoComplete="off" autoCapitalize="none" spellCheck={false} />
      </Field>
      <FormActions>
        <Button onClick={onCancel}>Keep the account</Button>
        <Button type="submit" variant="danger" loading={form.submitting}>
          Delete for good
        </Button>
      </FormActions>
    </Form>
  );
}

export type SettingsTab = 'profile' | 'security' | 'notifications' | 'keys' | 'billing';

export type SettingsProps = {
  profile: ProfileValues;
  onProfile: FormConfig<ProfileValues>['onSubmit'];
  onDelete: () => Promise<unknown>;
  security: SecurityProps;
  notices: NoticeValues;
  onNotices: FormConfig<NoticeValues>['onSubmit'];
  keys: KeysProps;
  billing: BillingProps;
  defaultTab?: SettingsTab;
};

/** Runs the save, and says so when it worked. */
const thenSay =
  <Values extends object>(save: FormConfig<Values>['onSubmit'], say: () => void): FormConfig<Values>['onSubmit'] =>
  async (values) => {
    const problem = await save(values);
    if (!problem) say();
    return problem;
  };

/** The settings of an account. What was typed in one tab is still there after a look at another. */
export function Settings({ profile, onProfile, onDelete, security, notices, onNotices, keys, billing, defaultTab = 'profile' }: SettingsProps) {
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);
  const say = (title: string) => () => void toast({ tone: 'positive', title });

  return (
    <div className="ui-settings">
      <PageHeader title="Settings" note="Your account, how it is kept safe, and what it costs." />
      <Tabs<SettingsTab>
        label="Settings"
        keepMounted
        defaultValue={defaultTab}
        items={[
          {
            value: 'profile',
            label: 'Profile',
            icon: 'person',
            content: (
              <Stack gap={20}>
                <Card>
                  <ProfileForm initial={profile} onSubmit={thenSay(onProfile, say('Profile saved'))} />
                </Card>
                <Card
                  level={2}
                  title="Delete the account"
                  description="Your messages, files and orders go with it. This cannot be undone."
                  action={
                    <Button size="sm" variant="danger" onClick={() => setDeleting(true)}>
                      Delete…
                    </Button>
                  }
                />
              </Stack>
            ),
          },
          { value: 'security', label: 'Security', icon: 'shield', content: <SettingsSecurity {...security} onPassword={thenSay(security.onPassword, say('Password changed'))} /> },
          { value: 'notifications', label: 'Notifications', icon: 'bell', content: <SettingsNotices initial={notices} onSubmit={thenSay(onNotices, say('Notifications saved'))} /> },
          { value: 'keys', label: 'API keys', icon: 'key', content: <SettingsKeys {...keys} /> },
          { value: 'billing', label: 'Billing', icon: 'card', content: <SettingsBilling {...billing} /> },
        ]}
      />
      <Dialog open={deleting} onClose={() => setDeleting(false)} size="sm" icon="trash" title="Delete the account?" description="Everything in it is gone for good.">
        <DeleteForm handle={profile.handle} onDelete={onDelete} onCancel={() => setDeleting(false)} />
      </Dialog>
    </div>
  );
}
