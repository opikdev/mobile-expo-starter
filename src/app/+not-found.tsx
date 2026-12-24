import { Link } from 'expo-router';
import { FormScreen } from '@/components/form-screen';
import { Text } from '@/components/text';

export default function NotFoundScreen() {
  return (
    <FormScreen>
      <Text>This page doesn’t exist.</Text>
      <Link href="/" replace>
        <Text color="primary">Go to your notes</Text>
      </Link>
    </FormScreen>
  );
}
