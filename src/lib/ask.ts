import { Alert } from 'react-native';

export interface Question {
  title: string;
  message: string;
  confirm: string;
  cancel?: string;
  destructive?: boolean;
}

// Answers undefined when someone closes the dialog without choosing, as Android's back button does.
export function ask(question: Question): Promise<boolean | undefined> {
  const { title, message, confirm, cancel = 'Cancel', destructive = false } = question;
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancel, style: 'cancel', onPress: () => resolve(false) },
        {
          text: confirm,
          style: destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(undefined) },
    );
  });
}
