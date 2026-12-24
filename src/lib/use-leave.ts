import { useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import { ask } from './ask';

// Asks before a screen with unsaved changes closes. Returns a function that closes it without
// asking, for after saving.
export function useLeave(dirty: boolean): () => void {
  const navigation = useNavigation();
  const [leaving, setLeaving] = useState(false);
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  const stopAsking = usePreventRemove(dirty && !leaving, async ({ repeat }) => {
    const sure = await ask({
      title: 'Discard your changes?',
      message: 'What you typed isn’t saved yet.',
      confirm: 'Discard',
      cancel: 'Keep editing',
      destructive: true,
    });
    if (!sure) return;
    setLeaving(true);
    repeat();
  });

  return () => {
    setLeaving(true);
    stopAsking();
    // Only this screen. A slow save must not close the one that someone opened since.
    if (open.current) navigation.goBack();
  };
}
