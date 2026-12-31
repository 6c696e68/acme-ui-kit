import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { length } from '../../lib/length';
import { Avatar } from '../Avatar';
import { Surface, Text } from '../Primitives';
import './blocks.css';

export type TeamPerson = {
  name: string;
  role?: string;
  text?: ReactNode;
  /** Their picture; without one the avatar shows their initials. */
  src?: string;
  /** Turns the name into a link to their page. */
  href?: string;
};

export type TeamGridProps = {
  people: TeamPerson[];
  /** Smallest width of a card before the grid drops a column: a number is px that grows with the text. */
  min?: number | string;
  className?: string;
};

/** The people of a team as a list of cards, as many in a row as fit. */
export function TeamGrid({ people, min = 240, className }: TeamGridProps) {
  return (
    <ul className={cx('ui-team', className)} style={{ '--_min': length(min) } as CSSProperties}>
      {people.map((person, index) => (
        <li key={`${person.name}-${index}`}>
          <Surface className="ui-team-person" padding={20}>
            <Avatar name={person.name} src={person.src} size="xl" decorative />
            <Text as="h3" size="subheading">
              {person.href ? (
                <a className="ui-team-link" href={person.href}>
                  {person.name}
                </a>
              ) : (
                person.name
              )}
            </Text>
            {person.role ? (
              <Text as="p" size="small" tone="accent">
                {person.role}
              </Text>
            ) : null}
            {person.text ? (
              <Text as="p" size="small" tone="muted">
                {person.text}
              </Text>
            ) : null}
          </Surface>
        </li>
      ))}
    </ul>
  );
}
