import { Pressable, StyleSheet } from 'react-native';
import { useColors } from '@/lib/theme';
import { Text } from './text';

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'plain' | 'danger';
  pending?: boolean;
  disabled?: boolean;
}

export function Button({ label, onPress, kind = 'primary', pending, disabled }: ButtonProps) {
  const colors = useColors();
  const isOff = Boolean(pending || disabled);
  const text = { primary: colors.onPrimary, plain: colors.primary, danger: colors.danger }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      aria-busy={Boolean(pending)}
      disabled={isOff}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === 'primary'
          ? { backgroundColor: colors.primary }
          : { borderColor: colors.border, borderWidth: 1 },
        (pressed || isOff) && styles.faded,
      ]}
    >
      <Text kind="label" style={{ color: text }}>
        {pending ? 'One moment…' : label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  faded: { opacity: 0.6 },
});
