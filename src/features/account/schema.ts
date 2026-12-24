import { z } from 'zod';

const email = z
  .string()
  .trim()
  .max(254, 'Use 254 characters or fewer.')
  .pipe(z.email('Enter an email address, such as you@example.com.'));

export const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.'),
});

export const signUpSchema = z.object({
  email,
  password: z
    .string()
    .min(12, 'Use 12 characters or more.')
    .max(128, 'Use 128 characters or fewer.'),
});

export type Credentials = z.infer<typeof signInSchema>;

export const passwordSchema = z.object({ password: z.string().min(1, 'Enter your password.') });
