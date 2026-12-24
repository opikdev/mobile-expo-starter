import type { Question } from './ask';

// React Native's Alert does nothing on the web.
export const ask = async ({ title, message }: Question): Promise<boolean> =>
  window.confirm(`${title}\n\n${message}`);
