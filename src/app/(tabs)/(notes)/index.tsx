import { Stack, useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '@/components/text';
import { NoteList } from '@/features/notes/note-list';

function NewNoteButton() {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      onPress={() => router.push('/notes/new')}
      style={styles.button}
    >
      {/* A header keeps its height, so its text can only grow a little. */}
      <Text color="primary" maxFontSizeMultiplier={1.4}>
        New note
      </Text>
    </Pressable>
  );
}

export default function NotesScreen() {
  return (
    <>
      <Stack.Screen options={{ headerRight: () => <NewNoteButton /> }} />
      <NoteList />
    </>
  );
}

const styles = StyleSheet.create({ button: { paddingHorizontal: 8 } });
