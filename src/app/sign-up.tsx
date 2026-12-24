import { Link } from 'expo-router';
import { FormScreen } from '@/components/form-screen';
import { Text } from '@/components/text';
import { CredentialsForm } from '@/features/account/credentials-form';

export default function SignUpScreen() {
  return (
    <FormScreen>
      <CredentialsForm kind="sign-up" />
      <Link href="/sign-in" dismissTo>
        <Text color="primary">I already have an account</Text>
      </Link>
    </FormScreen>
  );
}
