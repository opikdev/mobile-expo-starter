/** @jest-environment node */
import { connect } from 'node:net';
import { createSampleApi, demoUser, startSampleApi } from '../scripts/sample-api.ts';

const { handle, state } = createSampleApi();

async function call(token: string, method: string, path: string, body?: unknown, headers = {}) {
  const response = await handle(
    new Request(`http://localhost${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...headers },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    }),
  );
  const text = await response.text();
  return { status: response.status, headers: response.headers, body: text && JSON.parse(text) };
}

async function signIn(credentials: { email: string; password: string }) {
  return (await call('', 'POST', '/v1/sessions', credentials)).body.token as string;
}

test('keeps people out of each other’s notes', async () => {
  const other = { email: 'other@example.com', password: 'other-password-1' };
  expect((await call('', 'POST', '/v1/users', other)).status).toBe(201);
  const token = await signIn(other);
  const path = `/v1/notes/${state.notes[0]?.id}`;
  expect((await call(token, 'GET', '/v1/notes')).body.data).toEqual([]);
  for (const method of ['GET', 'PATCH', 'DELETE']) {
    const result = await call(token, method, path, method === 'PATCH' ? { title: 'x' } : undefined);
    expect(result).toMatchObject({ status: 404, body: { type: 'urn:problem:not-found' } });
  }
  expect((await call('', 'GET', '/v1/notes')).status).toBe(401);
});

test('answers a repeated request once, and refuses the key for another note', async () => {
  const token = await signIn(demoUser);
  const key = { 'Idempotency-Key': 'one' };
  const first = await call(token, 'POST', '/v1/notes', { title: 'Once' }, key);
  const second = await call(token, 'POST', '/v1/notes', { title: 'Once' }, key);
  expect(second.body.id).toBe(first.body.id);
  expect((await call(token, 'POST', '/v1/notes', { title: 'Other' }, key)).status).toBe(422);
});

test('never answers with a password or an owner', async () => {
  const token = await signIn(demoUser);
  expect(Object.keys((await call(token, 'GET', '/v1/users/me')).body)).toEqual([
    'id',
    'email',
    'createdAt',
  ]);
  expect((await call(token, 'GET', '/v1/notes')).body.data[0]).not.toHaveProperty('userId');
  expect(state.users[0]?.password).not.toContain(demoUser.password);
});

test('survives a phone that loses its connection, and a request that makes no sense', async () => {
  const api = await startSampleApi({});
  await new Promise<void>((done) => {
    const phone = connect(api.port, 'localhost', () => {
      phone.write('POST /v1/notes HTTP/1.1\r\nHost: x\r\nContent-Length: 100\r\n\r\nhalf');
      setTimeout(() => phone.destroy(), 50);
    });
    phone.once('close', () => done());
  });
  await new Promise<void>((done) => {
    const odd = connect(api.port, 'localhost', () => {
      odd.write('GET /v1/notes HTTP/1.1\r\nHost: x\r\nContent-Length: 2\r\n\r\nhi');
    });
    odd.once('data', () => odd.destroy());
    odd.once('close', () => done());
  });
  expect((await fetch(`http://localhost:${api.port}/healthz`)).status).toBe(200);
  await api.stop();
});
