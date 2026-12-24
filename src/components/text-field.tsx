import { type Ref, useId, useState } from 'react';
import {
  Platform,
  StyleSheet,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from 'react-native';
import { space, useColors } from '@/lib/theme';
import { Text } from './text';

interface TextFieldProps extends TextInputProps {
  ref?: Ref<TextInputInstance>;
  label: string;
  hint?: string;
  error?: string | undefined;
}

// Screen readers get a field's name in two ways. Android reads the visible label, and skips any other
// name once the field has text. iOS and the web need one name that says all of it, so the visible
// text is hidden there, or people would hear it twice.
const usesVisibleLabel = Platform.OS === 'android';

export function TextField({ label, hint, error, multiline, style, ...props }: TextFieldProps) {
  const colors = useColors();
  const labelId = useId();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text nativeID={labelId} aria-hidden={!usesVisibleLabel} kind="small" style={styles.label}>
        {label}
      </Text>
      <TextInput
        testID={label}
        {...(usesVisibleLabel
          ? { accessibilityLabelledBy: labelId }
          : { accessibilityLabel: [label, error ?? hint].filter(Boolean).join('. ') })}
        multiline={multiline}
        placeholderTextColor={colors.muted}
        {...props}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.input,
          multiline && styles.multiline,
          {
            color: colors.text,
            borderColor: error ? colors.danger : focused ? colors.primary : colors.border,
          },
          style,
        ]}
      />
      {error ? (
        <Text aria-hidden={!usesVisibleLabel} kind="small" color="danger">
          {error}
        </Text>
      ) : (
        hint && (
          <Text aria-hidden={!usesVisibleLabel} kind="small" color="muted">
            {hint}
          </Text>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.small },
  label: { fontWeight: '600' },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
  },
  multiline: { minHeight: 160, textAlignVertical: 'top' },
});
