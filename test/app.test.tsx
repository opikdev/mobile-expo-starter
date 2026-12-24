import { act, fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { restoreSession } from '@/lib/session';
import { demoUser } from '../scripts/sample-api.ts';
import { mockFiles, mockSecureStore, reportConnection, server } from './setup';

const user = userEvent.setup();
const demoNotes = () => server.api.state.notes;

// Calls the sample API directly, as another device would.
function otherDevice(method: string, path: string, body?: unknown, headers = {}) {
  const [token] = Object.keys(server.api.state.sessions);
  return server.api.handle(
    new Request(`https://api.example.com${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...headers },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    }),
  );
}

async function open(initialUrl = '/') {
  // The session outlives a test, so read it again, as a newly started app does.
  await restoreSession();
  return renderRouter('./src/app', { initialUrl });
}

async function openSignedIn(url?: string) {
  await otherDevice('POST', '/v1/sessions', demoUser);
  mockSecureStore.set('session-token', Object.keys(server.api.state.sessions)[0] ?? '');
  await open(url);
}

// Answers the next dialog. Android's back button closes it without an answer.
const dismiss = 'dismiss';
const answer = (label: string) =>
  jest.spyOn(Alert, 'alert').mockImplementationOnce((_title, _message, buttons, options) => {
    if (label === dismiss) options?.onDismiss?.();
    else buttons?.find((button) => button.text === label)?.onPress?.();
  });

// The list draws only the rows in view, so count what it holds.
const demoNotesShown = () => screen.getByTestId('notes').props.data?.length;

// Also finds text that iOS screen readers hear as part of a field's name.
const seeText = async (text: RegExp) =>
  expect(await screen.findByText(text, { includeHiddenElements: true })).toBeOnTheScreen();

const press = async (name: string) => user.press(await screen.findByRole('button', { name }));

async function fill(label: string | RegExp, text: string) {
  const field = await screen.findByLabelText(label);
  await user.clear(field);
  await user.type(field, text);
}

describe('account', () => {
  test('signs in, keeps the token in secure storage, and signs out everywhere', async () => {
    await open();
    await fill('Email', demoUser.email);
    await fill('Password', demoUser.password);
    await press('Sign in');
    expect(await screen.findByText('Welcome')).toBeOnTheScreen();
    expect([...mockSecureStore.values()]).toEqual(Object.keys(server.api.state.sessions));

    await screen.unmount();
    await open('/settings');
    expect(await screen.findByText(`Signed in as ${demoUser.email}`)).toBeOnTheScreen();
    await press('Sign out');
    expect(await screen.findByLabelText('Email')).toBeOnTheScreen();
    expect(mockSecureStore.size).toBe(0);
  });

  test('creates an account, after showing what to fix', async () => {
    await open('/sign-up');
    await fill('Email', 'demo');
    await fill(/^Password/, 'short');
    await press('Create account');
    await seeText(/Enter an email address/);
    await seeText(/Use 12 characters/);
    expect(server.requests).toHaveLength(0);

    await fill(/^Email/, demoUser.email);
    await fill(/^Password/, 'a-long-password-1');
    await press('Create account');
    expect(await screen.findByText(/already exists/)).toBeOnTheScreen();

    await fill('Email', 'new@example.com');
    await press('Create account');
    expect(await screen.findByText('You have no notes yet.')).toBeOnTheScreen();
  });

  test('deletes the account and everything in it', async () => {
    await openSignedIn('/settings');
    await otherDevice('POST', '/v1/notes', { title: 'Mine' }, { 'Idempotency-Key': 'one' });
    await fill('Password to confirm', 'wrong');
    answer('Delete');
    await press('Delete account');
    expect(await screen.findByText(/That password is wrong/)).toBeOnTheScreen();

    await fill('Password to confirm', demoUser.password);
    answer('Cancel');
    await press('Delete account');
    expect(server.api.state.users).toHaveLength(1);

    answer('Delete');
    await press('Delete account');
    expect(await screen.findByLabelText('Email')).toBeOnTheScreen();
    expect(server.api.state).toEqual({ users: [], notes: [], sessions: {}, created: {} });
    expect(mockSecureStore.size).toBe(0);
  });

  test('shows nothing of the last account to the next one', async () => {
    const next = { email: 'next@example.com', password: 'next-password-1' };
    await otherDevice('POST', '/v1/users', next);
    await openSignedIn();
    await screen.findByText('Welcome');
    await act(() => router.navigate('/settings'));
    await press('Sign out');
    await fill('Email', next.email);
    await fill('Password', next.password);
    await press('Sign in');
    expect(await screen.findByText('You have no notes yet.')).toBeOnTheScreen();
    expect(screen.queryByText('Welcome')).toBeNull();
  });

  test('asks to sign in when the session has ended', async () => {
    await openSignedIn();
    await screen.findByText('Welcome');
    server.api.state.sessions = {};
    await press('New note');
    await fill('Title', 'Too late');
    await press('Save');
    expect(await screen.findByLabelText('Email')).toBeOnTheScreen();
    expect(mockSecureStore.size).toBe(0);
  });

  test('forgets the session of an earlier install', async () => {
    mockFiles.clear();
    await openSignedIn();
    expect(await screen.findByLabelText('Email')).toBeOnTheScreen();
    expect(mockSecureStore.size).toBe(0);
    expect(mockFiles.has('installed')).toBe(true);
  });
});

describe('notes', () => {
  test('adds a note once, also when the first try fails halfway', async () => {
    await openSignedIn('/notes/new');
    await press('Save');
    await seeText(/Give the note a title/);

    await fill(/^Title/, 'Buy milk');
    server.loseNextAnswer = true;
    await press('Save');
    expect(await screen.findByText(/Can’t reach the server/)).toBeOnTheScreen();
    await press('Save');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Save' })).toBeNull());
    expect(demoNotes().filter((note) => note.title === 'Buy milk')).toHaveLength(1);
  });

  test.each([
    ['Save mine', 'Mine'],
    ['Load the other', 'Theirs'],
  ])('asks before it overwrites another change: %s', async (choice, expected) => {
    const id = demoNotes()[0]?.id ?? '';
    await openSignedIn(`/notes/${id}`);
    await fill('Title', 'Mine');
    await otherDevice('PATCH', `/v1/notes/${id}`, { title: 'Theirs' }, { 'If-Match': '"1"' });
    const alert = answer(choice);
    await press('Save');
    await waitFor(() => expect(alert).toHaveBeenCalled());
    await waitFor(() => expect(demoNotes()[0]?.title).toBe(expected));
    if (choice === 'Load the other') {
      expect(await screen.findByDisplayValue('Theirs')).toBeOnTheScreen();
    }
  });

  test('keeps what was typed when the question is closed, or the next save fails', async () => {
    const id = demoNotes()[0]?.id ?? '';
    await openSignedIn(`/notes/${id}`);
    await fill('Title', 'Mine');
    await otherDevice('PATCH', `/v1/notes/${id}`, { title: 'Theirs' }, { 'If-Match': '"1"' });
    const alert = answer(dismiss);
    await press('Save');
    await waitFor(() => expect(alert).toHaveBeenCalled());
    expect(screen.getByDisplayValue('Mine')).toBeOnTheScreen();

    jest.spyOn(Alert, 'alert').mockImplementationOnce((_title, _message, buttons) => {
      server.offline = true;
      buttons?.find((button) => button.text === 'Save mine')?.onPress?.();
    });
    await press('Save');
    await seeText(/Can’t reach the server/);
    expect(screen.getByDisplayValue('Mine')).toBeOnTheScreen();
    expect(demoNotes()[0]?.title).toBe('Theirs');
  });

  test('asks before it discards what was typed', async () => {
    await openSignedIn('/notes/new');
    await fill('Title', 'Half a thought');
    const alert = answer('Keep editing');
    await act(() => router.back());
    expect(alert).toHaveBeenCalledTimes(1);
    expect(screen.getByDisplayValue('Half a thought')).toBeOnTheScreen();

    answer('Discard');
    await act(() => router.back());
    expect(await screen.findByText('Welcome')).toBeOnTheScreen();
    expect(screen).toHavePathname('/');
  });

  test('a slow save does not close the screen that someone opened since', async () => {
    let release = () => {};
    await openSignedIn('/notes/new');
    await fill('Title', 'Slow');
    server.hold = {
      method: 'POST',
      until: new Promise((done) => {
        release = done;
      }),
    };
    await press('Save');
    answer('Discard');
    await act(() => router.back());
    const id = demoNotes().find((note) => note.title === 'Welcome')?.id;
    await act(() => router.push(`/notes/${id}`));
    expect(await screen.findByDisplayValue('Welcome')).toBeOnTheScreen();
    await act(async () => {
      release();
      // Time only moves when a test moves it here.
      await jest.advanceTimersByTimeAsync(1000);
    });
    expect(screen).toHavePathname(`/notes/${id}`);
  });

  test('deletes a note after asking', async () => {
    const id = demoNotes()[0]?.id ?? '';
    await openSignedIn(`/notes/${id}`);
    answer('Cancel');
    await press('Delete note');
    expect(demoNotes()).toHaveLength(2);
    answer('Delete');
    await press('Delete note');
    await waitFor(() => expect(demoNotes()).toHaveLength(1));
  });

  test('says so when a note is missing', async () => {
    await openSignedIn('/notes/note_missing');
    expect(await screen.findByText(/doesn’t exist, or it was deleted/)).toBeOnTheScreen();
  });

  test('offers to try again when the phone is offline', async () => {
    server.offline = true;
    await openSignedIn();
    await act(() => reportConnection(false));
    // Tabs load ahead, so each one may show the button.
    const button = async () => {
      const name = 'Try again';
      const [first] = await screen.findAllByRole('button', { name }, { timeout: 10_000 });
      if (!first) throw new Error('No button');
      return first;
    };
    await user.press(await button());
    const again = await button();
    expect(screen.getAllByText(/Can’t reach the server/)[0]).toBeOnTheScreen();
    server.offline = false;
    await user.press(again);
    expect(await screen.findByText('Welcome')).toBeOnTheScreen();
  }, 20_000);

  test('loads older notes at the end of the list', async () => {
    await otherDevice('POST', '/v1/sessions', demoUser);
    for (let index = 0; index < 25; index += 1) {
      await otherDevice('POST', '/v1/notes', { title: `Note ${index}` });
    }
    await openSignedIn();
    await screen.findByText('Note 24');
    expect(screen.queryByText('Welcome')).toBeNull();
    // There's no real scrolling here, so say that the end is in sight.
    await fireEvent(screen.getByTestId('notes'), 'endReached', { distanceFromEnd: 0 });
    await waitFor(() => expect(demoNotesShown()).toBe(27));
  });
});
