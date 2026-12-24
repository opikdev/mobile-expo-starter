import { useRef } from 'react';
import type { TextInputInstance } from 'react-native';
import { Button } from '@/components/button';
import { FormMessage } from '@/components/message';
import { TextField } from '@/components/text-field';
import { useForm } from '@/lib/use-form';
import { signIn, signUp } from './api';
import { signInSchema, signUpSchema } from './schema';

export function CredentialsForm({ kind }: { kind: 'sign-in' | 'sign-up' }) {
  const isNew = kind === 'sign-up';
  const password = useRef<TextInputInstance>(null);
  const form = useForm({
    schema: isNew ? signUpSchema : signInSchema,
    initial: { email: '', password: '' },
    onSubmit: isNew ? signUp : signIn,
  });
  return (
    <>
      <FormMessage>{form.message}</FormMessage>
      <TextField
        label="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => password.current?.focus()}
        {...form.field('email')}
      />
      <TextField
        ref={password}
        label="Password"
        {...(isNew && { hint: 'Use 12 characters or more.' })}
        secureTextEntry
        autoCapitalize="none"
        // Lets the phone suggest a strong password, or fill in the saved one.
        autoComplete={isNew ? 'new-password' : 'current-password'}
        textContentType={isNew ? 'newPassword' : 'password'}
        returnKeyType="go"
        onSubmitEditing={form.submit}
        {...form.field('password')}
      />
      <Button
        label={isNew ? 'Create account' : 'Sign in'}
        onPress={form.submit}
        pending={form.pending}
      />
    </>
  );
}
