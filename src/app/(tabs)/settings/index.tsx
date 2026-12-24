import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/button';
import { FormScreen } from '@/components/form-screen';
import { Text } from '@/components/text';
import { getUser, signOut } from '@/features/account/api';
import { DeleteAccount } from '@/features/account/delete-account';
import { errorMessage } from '@/lib/problem';

export default function SettingsScreen() {
  const user = useQuery({ queryKey: ['user'], queryFn: getUser });
  const [pending, setPending] = useState(false);
  return (
    <FormScreen>
      <Text>
        {user.data
          ? `Signed in as ${user.data.email}`
          : user.error
            ? errorMessage(user.error)
            : 'Loading your account…'}
      </Text>
      <Button
        kind="plain"
        label="Sign out"
        pending={pending}
        onPress={() => {
          setPending(true);
          signOut();
        }}
      />
      <DeleteAccount />
    </FormScreen>
  );
}
