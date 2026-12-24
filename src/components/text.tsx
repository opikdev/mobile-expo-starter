import { Text as NativeText, StyleSheet, type TextProps } from 'react-native';
import { useColors } from '@/lib/theme';

type Kind = 'body' | 'title' | 'label' | 'small';

export function Text({
  kind = 'body',
  color,
  style,
  ...props
}: TextProps & { kind?: Kind; color?: 'text' | 'muted' | 'danger' | 'primary' }) {
  const colors = useColors();
  const isTitle = kind === 'title' && { accessibilityRole: 'header' as const };
  return (
    <NativeText
      {...isTitle}
      {...props}
      style={[styles[kind], { color: colors[color ?? 'text'] }, style]}
    />
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 17, lineHeight: 24 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  label: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
  small: { fontSize: 15, lineHeight: 20 },
});
