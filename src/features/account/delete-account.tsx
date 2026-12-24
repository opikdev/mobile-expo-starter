import { View } from 'react-native';
import { Button } from '@/components/button';
import { FormMessage } from '@/components/message';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { ask } from '@/lib/ask';
import { space } from '@/lib/theme';
import { useForm } from '@/lib/use-form';
import { deleteAccount } from './api';
import { passwordSchema } from './schema';

// Both app stores require this in any app where people can create an account.
export function DeleteAccount() {
  const form = useForm({
    schema: passwordSchema,
    initial: { password: '' },
    onSubmit: async ({ password }) => {
      const sure = await ask({
        title: 'Delete your account?',
        message: 'Your account and all your notes are deleted for good. You can’t undo this.',
        confirm: 'Delete',
        destructive: true,
      });
      if (sure) await deleteAccount(password);
    },
  });
  return (
    <View style={{ gap: space.medium }}>
      <Text kind="label" accessibilityRole="header">
        Delete your account
      </Text>
      <Text>This deletes your account and all your notes. You can’t undo it.</Text>
      <FormMessage>{form.message}</FormMessage>
      <TextField
        label="Password to confirm"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        {...form.field('password')}
      />
      <Button kind="danger" label="Delete account" onPress={form.submit} pending={form.pending} />
    </View>
  );
}
