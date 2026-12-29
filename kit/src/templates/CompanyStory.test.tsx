import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { CompanyStoryDemo } from '../docs/pages/CompanyStoryDemo';
import { figures } from '../demo/site';
import { exampleSite } from '../demo/exampleSite';
import { CompanyStory, type CompanyStoryProps } from './CompanyStory';

const props: CompanyStoryProps = { ...exampleSite.N8, onSubscribe: async () => {} };
const show = (over: Partial<CompanyStoryProps> = {}) => render(<CompanyStory {...props} {...over} />);
const roleTitles = () => within(screen.getByRole('list', { name: 'Open roles' })).getAllByRole('listitem').map((row) => row.querySelector('.ui-list-title')?.textContent);
const option = (name: string) => screen.getByRole('radio', { name });
const subscribe = async (email: string) => {
  fireEvent.change(screen.getByRole('textbox', { name: 'Your email' }), { target: { value: email } });
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Subscribe' })));
};

afterEach(() => {
  window.location.hash = '';
});

describe('CompanyStory', () => {
  it('shows one heading with the loading, error and empty states', () => {
    const onRetry = vi.fn();
    const view = show({ loading: true });
    expect(screen.getByText('Loading')).toBeTruthy();
    view.rerender(<CompanyStory {...props} error="Could not load the story." onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
    view.rerender(<CompanyStory {...props} years={[]} />);
    expect(screen.getByText('No story yet.')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent)).toEqual(['The people behind Acme']);
    view.rerender(<CompanyStory {...props} />);
    expect(screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent)).toEqual(['The people behind Acme']);
    view.rerender(<CompanyStory {...props} team={[]} roles={[]} />);
    expect(screen.getByText('No team members.')).toBeTruthy();
    expect(screen.getByText('No open roles.')).toBeTruthy();
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });

  it('shows the first two site figures as examples', () => {
    show();
    expect(screen.getByRole('heading', { name: 'Example figures' })).toBeTruthy();
    expect([...document.querySelectorAll('.ui-stats dd')].map((figure) => figure.textContent)).toEqual(figures.slice(0, 2).map((figure) => figure.value));
  });

  it('filters four roles by team, with the arrows too', () => {
    show();
    expect(roleTitles()).toEqual(['Product designer', 'App engineer', 'Support lead', 'Icon designer']);
    expect(screen.getByRole('status').textContent).toBe('4 roles');
    fireEvent.click(option('Design'));
    expect(roleTitles()).toEqual(['Product designer', 'Icon designer']);
    expect(screen.getByRole('status').textContent).toBe('2 roles');
    option('Design').focus();
    fireEvent.keyDown(option('Design'), { key: 'ArrowRight' });
    fireEvent.keyDown(option('Engineering'), { key: 'ArrowRight' });
    expect(roleTitles()).toEqual(['Support lead']);
    expect(screen.getByRole('status').textContent).toBe('1 role');
  });

  it('labels the team filter where everyone can read it', () => {
    show();
    const label = screen.getByText('Team', { selector: '.ui-field-label' });
    const filter = screen.getByRole('radiogroup', { name: 'Team' });
    expect(filter.getAttribute('aria-labelledby')).toBe(label.id);
    expect(filter.hasAttribute('aria-label')).toBe(false);
    expect(screen.getByRole('group', { name: 'Team' }).contains(filter)).toBe(true);
  });

  it('goes back to every team once the roles go away or change', () => {
    const view = show();
    const chosen = () => screen.getAllByRole<HTMLButtonElement>('radio').find((radio) => radio.getAttribute('aria-checked') === 'true')?.textContent;
    fireEvent.click(option('Support'));
    view.rerender(<CompanyStory {...props} roles={props.roles.map((role) => ({ ...role }))} />);
    expect(chosen()).toBe('Support');
    view.rerender(<CompanyStory {...props} roles={[]} />);
    view.rerender(<CompanyStory {...props} />);
    expect(chosen()).toBe('All');
    fireEvent.click(option('Support'));
    view.rerender(<CompanyStory {...props} roles={props.roles.slice(0, 2)} />);
    expect(chosen()).toBe('All');
    expect(roleTitles()).toHaveLength(2);
  });

  it('offers every role again when a team has none', () => {
    show({ roles: exampleSite.N8.roles.filter((role) => role.id !== 'r3') });
    fireEvent.click(option('Support'));
    expect(screen.getByText('No roles on this team.')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('0 roles');
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }));
    expect(roleTitles()).toHaveLength(3);
    expect(document.activeElement).toBe(option('All'));
  });

  it('opens a person card from a named button and returns the focus on Escape', () => {
    show();
    const person = exampleSite.N8.team[0]!;
    const button = screen.getByRole('button', { name: `About ${person.name}` });
    button.focus();
    fireEvent.click(button);
    const card = screen.getByRole('dialog', { name: person.name });
    expect(card.textContent).toContain('Room layouts');
    expect(card.querySelector('.ui-avatar')?.getAttribute('aria-hidden')).toBe('true');
    fireEvent.keyDown(card, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('checks the address, keeps it after a refusal and confirms a success', async () => {
    const onSubscribe = vi.fn<CompanyStoryProps['onSubscribe']>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    show({ onSubscribe });
    await subscribe('');
    expect(screen.getByText('Enter your email.')).toBeTruthy();
    await subscribe('nope');
    expect(screen.getByText('This does not look like an email address.')).toBeTruthy();
    expect(onSubscribe).not.toHaveBeenCalled();
    await subscribe('sam@example.com');
    expect(screen.getByText('Could not subscribe. Try again.')).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Your email' }).value).toBe('sam@example.com');
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Subscribe' })));
    expect(screen.getByText('You are on the list')).toBeTruthy();
  });

  it('refuses the blocked address in the demo and shows its states by address', async () => {
    window.location.hash = '#/templates/about';
    render(<CompanyStoryDemo />);
    expect(screen.getByText('A demo company and sample roles, not job listings.')).toBeTruthy();
    await subscribe('blocked@example.com');
    expect(screen.getByText('Could not subscribe. Try again.')).toBeTruthy();
    act(() => {
      window.location.hash = '#/templates/about?state=empty';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByText('No story yet.')).toBeTruthy();
  });
});
