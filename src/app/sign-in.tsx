import { Link } from 'expo-router';
import { FormScreen } from '@/components/form-screen';
import { Text } from '@/components/text';
import { CredentialsForm } from '@/features/account/credentials-form';

export default function SignInScreen() {
  return (
    <FormScreen>
      <CredentialsForm kind="sign-in" />
      <Link href="/sign-up">
        <Text color="primary">Create an account</Text>
      </Link>
    </FormScreen>
  );
}
