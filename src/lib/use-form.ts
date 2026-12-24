import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import type { z } from 'zod';
import { ApiError, errorMessage } from './problem';

type Errors = Record<string, string | undefined>;

// Holds a form's values, checks them, and shows what went wrong next to the right field.
export function useForm<Values extends Record<string, string>>(options: {
  schema: z.ZodType<Values, Values>;
  initial: Values;
  onSubmit: (values: Values) => Promise<unknown>;
  // Returns true if it dealt with the error.
  onError?: (error: unknown, values: Values) => Promise<boolean>;
}) {
  const { schema, onSubmit, onError } = options;
  const [initial, setInitial] = useState(options.initial);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string>();
  const [pending, setPending] = useState(false);

  function fail(found: Errors, text?: string) {
    setErrors(found);
    setMessage(text);
    const said = text ?? Object.values(found).find(Boolean);
    if (said) AccessibilityInfo.announceForAccessibility(said);
  }

  const failWith = (error: unknown) =>
    fail(error instanceof ApiError ? error.fieldErrors : {}, errorMessage(error));

  async function submit() {
    if (pending) return;
    const parsed = schema.safeParse(values);
    setMessage(undefined);
    if (!parsed.success) {
      const found: Errors = {};
      for (const issue of parsed.error.issues) found[String(issue.path[0])] ??= issue.message;
      fail(found);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      await onSubmit(parsed.data);
    } catch (error) {
      try {
        if (!(await onError?.(error, parsed.data))) failWith(error);
      } catch (nextError) {
        failWith(nextError);
      }
    } finally {
      setPending(false);
    }
  }

  function reset(next: Values) {
    setInitial(next);
    setValues(next);
    setErrors({});
    setMessage(undefined);
  }

  const field = (name: keyof Values & string) => ({
    value: values[name],
    error: errors[name],
    onChangeText: (text: string) => {
      setValues((current) => ({ ...current, [name]: text }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  const dirty = Object.keys(initial).some((name) => values[name] !== initial[name]);

  return { field, submit, reset, pending, message, dirty };
}
