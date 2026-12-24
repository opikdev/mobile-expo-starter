import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { errorMessage } from '@/lib/problem';
import { space, useColors } from '@/lib/theme';
import { Button } from './button';
import { Text } from './text';

export function FormMessage({ children }: { children: string | undefined }) {
  if (!children) return null;
  return (
    <Text color="danger" accessibilityRole="alert">
      {children}
    </Text>
  );
}

export function Loading({ label }: { label: string }) {
  const colors = useColors();
  return (
    <View style={styles.center}>
      <ActivityIndicator accessibilityLabel={label} color={colors.muted} />
    </View>
  );
}

export function LoadError(props: { error: unknown; onRetry: () => Promise<unknown> }) {
  const { error, onRetry } = props;
  const [pending, setPending] = useState(false);

  async function retry() {
    setPending(true);
    await onRetry();
    setPending(false);
  }

  return (
    <View style={styles.center}>
      <Text accessibilityRole="alert" style={styles.text}>
        {errorMessage(error)}
      </Text>
      <Button kind="plain" label="Try again" onPress={retry} pending={pending} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.large,
    gap: space.medium,
  },
  text: { textAlign: 'center' },
});
