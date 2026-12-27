import { isCardNumber, isEmail, isExpiry } from './mask';

/* What is wrong with a value, in the words the field shows; an empty text when nothing is. */

export const needed = (text: string, what: string): string => (text.trim() ? '' : `Enter ${what}.`);

export const emailProblem = (email: string, what = 'an email'): string => needed(email, what) || (isEmail(email) ? '' : 'This does not look like an email address.');

export const newPasswordProblem = (password: string): string => (password.length >= 8 ? '' : 'Use at least 8 characters.');

export const repeatProblem = (repeat: string, password: string): string => (!repeat ? 'Enter the password again.' : repeat === password ? '' : 'The two passwords are not the same.');

export const cardProblem = (digits: string): string => needed(digits, 'the card number') || (isCardNumber(digits) ? '' : 'Check the number: one of the digits is not right.');

export const expiryProblem = (digits: string): string => needed(digits, 'the date on the card') || (isExpiry(digits) ? '' : 'This date has passed or does not exist.');

export const cardCodeProblem = (digits: string): string => (/^\d{3,4}$/.test(digits) ? '' : 'Enter the 3 or 4 digits.');
