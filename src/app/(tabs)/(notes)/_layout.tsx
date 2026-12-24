import { Stack } from 'expo-router';

// Opens the list under a note that was opened from a link, so there's a way back.
export const unstable_settings = { anchor: 'index' };

export default function NotesLayout() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ title: 'Notes' }} />
      <Stack.Screen name="notes/new" options={{ title: 'New note' }} />
      <Stack.Screen name="notes/[id]" options={{ title: 'Edit note' }} />
    </Stack>
  );
}
