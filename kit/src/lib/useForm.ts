import { useRef, useState } from 'react';

export type FormErrors<Values> = Partial<Record<keyof Values, string>>;

/** What a server can answer with: a problem with single fields, or with the whole form. */
export type SubmitProblem<Values> = { errors?: FormErrors<Values>; message?: string };

export type FormConfig<Values extends object> = {
  initial: Values;
  /** The problems of the values, by field; an empty object when there are none. */
  validate?: (values: Values) => FormErrors<Values>;
  /** Sends the values. What it returns is shown as errors; nothing means it worked. */
  onSubmit: (values: Values) => Promise<SubmitProblem<Values> | void> | SubmitProblem<Values> | void;
};

export type FormState<Values extends object> = {
  values: Values;
  errors: FormErrors<Values>;
  /** A problem that belongs to no single field. */
  message: string | null;
  /** Something differs from what was last saved. */
  dirty: boolean;
  submitting: boolean;
  /** The last submit worked, and nothing was changed since. */
  saved: boolean;
  /** Grows each time a submit was refused, so the form can move the focus to the first problem. */
  refusals: number;
  set: <Key extends keyof Values>(name: Key, value: Values[Key]) => void;
  /** `value` and `onChange` for a control of the kit. */
  bind: <Key extends keyof Values>(name: Key) => { value: Values[Key]; onChange: (value: Values[Key]) => void };
  /** Checks some fields without sending: a step of a longer form. Returns whether they are fine. */
  check: (names: Array<keyof Values>) => boolean;
  /** Back to the saved values, or to new ones. With new ones, the answer to a submit still on its way is left out. */
  reset: (values?: Values) => void;
  submit: () => Promise<void>;
};

const FAILED = 'Something went wrong on our side. Nothing was lost; try again.';
const CHANGED = 'Your last change was not sent yet. Check it and send again.';

const same = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((entry, index) => same(entry, b[index]));
  if (a && b && typeof a === 'object' && typeof b === 'object' && Object.getPrototypeOf(a) === Object.prototype && Object.getPrototypeOf(b) === Object.prototype) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
  }
  return false;
};

/** Only the entries that say something. */
const real = <Values,>(errors: FormErrors<Values>): FormErrors<Values> => Object.fromEntries(Object.entries(errors).filter(([, text]) => Boolean(text))) as FormErrors<Values>;

/**
 * The state of a form. Nobody is told off while still typing: the first check is on submit, and from then on a
 * field that was marked is checked again with every change.
 */
export function useForm<Values extends object>({ initial, validate, onSubmit }: FormConfig<Values>): FormState<Values> {
  const [values, setValues] = useState(initial);
  const [base, setBase] = useState(initial);
  const [errors, setErrors] = useState<FormErrors<Values>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [refusals, setRefusals] = useState(0);
  // The latest values, also between two changes of one event.
  const latest = useRef(values);
  // A second press can come before React has drawn the first one.
  const busy = useRef(false);
  // Whether the marks on screen came from the server.
  const fromServer = useRef(false);
  // Grows when the form moves on to other values: an answer to what was sent before is not about those.
  const round = useRef(0);

  const refuse = (next: FormErrors<Values>, text: string | null) => {
    setErrors(next);
    setMessage(text);
    setRefusals((count) => count + 1);
  };

  const set: FormState<Values>['set'] = (name, value) => {
    const next = { ...latest.current, [name]: value };
    latest.current = next;
    setValues(next);
    setSaved(false);
    setMessage(null);
    setErrors((before) => {
      if (Object.keys(before).length === 0) return before;
      const now = real(validate?.(next) ?? {});
      // Marks are reworded or taken away, never added. One the server gave stays until its own field changes.
      const kept: FormErrors<Values> = {};
      for (const key of Object.keys(before) as Array<keyof Values>) {
        const text = now[key] ?? (key !== name && fromServer.current ? before[key] : undefined);
        if (text) kept[key] = text;
      }
      return kept;
    });
  };

  const submit = async () => {
    if (busy.current) return;
    const sent = latest.current;
    const sentIn = round.current;
    setSaved(false);
    const found = real(validate?.(sent) ?? {});
    fromServer.current = false;
    if (Object.keys(found).length > 0) {
      refuse(found, null);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setErrors({});
    setMessage(null);
    try {
      const problem = await onSubmit(sent);
      if (sentIn !== round.current) return;
      const refused = Object.entries(real(problem?.errors ?? {}));
      // What was refused in a field that has changed since is not about what it holds now.
      const standing = refused.filter(([key]) => same(latest.current[key as keyof Values], sent[key as keyof Values]));
      fromServer.current = true;
      if (refused.length > 0 || problem?.message) refuse(Object.fromEntries(standing) as FormErrors<Values>, problem?.message || (standing.length ? null : CHANGED));
      else {
        setBase(sent);
        // Changes made while it was on its way are not saved yet.
        setSaved(same(latest.current, sent));
      }
    } catch {
      if (sentIn === round.current) refuse({}, FAILED);
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  };

  return {
    values,
    errors,
    message,
    dirty: !same(values, base),
    submitting,
    saved,
    refusals,
    set,
    bind: (name) => ({ value: values[name], onChange: (value) => set(name, value) }),
    check: (names) => {
      const all = real(validate?.(latest.current) ?? {});
      const found = Object.fromEntries(Object.entries(all).filter(([key]) => names.includes(key as keyof Values))) as FormErrors<Values>;
      fromServer.current = false;
      if (Object.keys(found).length > 0) {
        refuse(found, null);
        return false;
      }
      setErrors({});
      return true;
    },
    reset: (next) => {
      const to = next ?? base;
      if (next) round.current += 1;
      latest.current = to;
      setBase(to);
      setValues(to);
      setErrors({});
      setMessage(null);
      setSaved(false);
    },
    submit,
  };
}
