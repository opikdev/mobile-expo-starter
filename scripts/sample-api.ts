import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname } from 'node:path';

// A small API for development and tests. It behaves as docs/api-contract.md describes, so the app
// runs before you have an API of your own.

export const demoUser = { email: 'demo@example.com', password: 'demo-password-123' };

interface User {
  id: string;
  email: string;
  password: string;
  createdAt: string;
}
interface Note {
  id: string;
  userId: string;
  title: string;
  body: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}
interface State {
  users: User[];
  notes: Note[];
  sessions: Record<string, string>;
  created: Record<string, { body: string; noteId: string }>;
}

const newId = (prefix: string) => `${prefix}_${randomUUID().replaceAll('-', '')}`;

function hash(password: string, salt = randomBytes(16).toString('hex')): string {
  return `${salt}:${scryptSync(password, salt, 32).toString('hex')}`;
}

function matches(password: string, saved: string): boolean {
  const [salt = ''] = saved.split(':');
  return timingSafeEqual(Buffer.from(hash(password, salt)), Buffer.from(saved));
}

class Problem extends Error {
  readonly status: number;
  readonly type: string;
  readonly errors: { field: string; detail: string }[] | undefined;
  constructor(status: number, type: string, detail: string, errors?: Problem['errors']) {
    super(detail);
    this.status = status;
    this.type = type;
    this.errors = errors;
  }
}

function checkFields(rules: Record<string, [value: unknown, min: number, max: number]>) {
  const errors = Object.entries(rules)
    .filter(([, [value, min, max]]) => {
      return typeof value !== 'string' || value.length < min || value.length > max;
    })
    .map(([field, [, min, max]]) => ({ field, detail: `Use ${min} to ${max} characters.` }));
  if (errors.length > 0) {
    throw new Problem(400, 'validation-failed', 'The request has invalid fields.', errors);
  }
}

// Data saved by an older version of this file may lack a kind of thing, so start each one empty.
export function createSampleApi(saved?: Partial<State>) {
  const state: State = { users: [], notes: [], sessions: {}, created: {}, ...saved };

  function addUser(email: string, password: string): User {
    const user = {
      id: newId('usr'),
      email,
      password: hash(password),
      createdAt: new Date().toISOString(),
    };
    state.users.push(user);
    return user;
  }

  function addNote(userId: string, title: string, body = ''): Note {
    const now = new Date().toISOString();
    const note = {
      id: newId('note'),
      userId,
      title,
      body,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    state.notes.unshift(note);
    return note;
  }

  if (state.users.length === 0) {
    const { id } = addUser(demoUser.email, demoUser.password);
    addNote(id, 'Try editing this', 'Select a note to change it.');
    addNote(id, 'Welcome', 'These notes are sample data.');
  }

  const publicUser = ({ id, email, createdAt }: User) => ({ id, email, createdAt });
  const publicNote = ({ userId: _, ...note }: Note) => note;
  const withNote = (status: number, note: Note) =>
    Response.json(publicNote(note), { status, headers: { ETag: `"${note.version}"` } });

  function deleteUser(user: User) {
    state.users = state.users.filter((one) => one !== user);
    state.notes = state.notes.filter((note) => note.userId !== user.id);
    for (const [token, id] of Object.entries(state.sessions)) {
      if (id === user.id) delete state.sessions[token];
    }
    for (const key of Object.keys(state.created)) {
      if (key.startsWith(`${user.id}:`)) delete state.created[key];
    }
  }

  async function answer(request: Request): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url);
    const text = await request.text();
    // Any shape can arrive. checkFields() checks what's used.
    // biome-ignore lint/suspicious/noExplicitAny: see above
    const body: any = text ? JSON.parse(text) : {};
    const route = `${request.method} ${pathname}`;

    if (route === 'GET /healthz') return new Response('ok');
    if (route === 'POST /v1/users') {
      checkFields({ email: [body.email, 3, 254], password: [body.password, 12, 128] });
      const email = body.email.toLowerCase();
      if (state.users.some((user) => user.email === email)) {
        throw new Problem(409, 'email-taken', 'That email is already registered.');
      }
      return Response.json(publicUser(addUser(email, body.password)), { status: 201 });
    }
    if (route === 'POST /v1/sessions') {
      const user = state.users.find((one) => one.email === String(body.email).toLowerCase());
      if (!user || !matches(String(body.password), user.password)) {
        throw new Problem(401, 'invalid-credentials', 'The email or password is wrong.');
      }
      const token = randomBytes(32).toString('hex');
      state.sessions[token] = user.id;
      const expiresAt = new Date(Date.now() + 7 * 86_400_000).toISOString();
      return Response.json({ token, expiresAt }, { status: 201 });
    }

    const token = request.headers.get('authorization')?.replace('Bearer ', '') ?? '';
    const user = state.users.find((one) => one.id === state.sessions[token]);
    if (!user) throw new Problem(401, 'unauthorized', 'Sign in to continue.');

    if (route === 'DELETE /v1/sessions/current') {
      delete state.sessions[token];
      return new Response(null, { status: 204 });
    }
    if (route === 'GET /v1/users/me') return Response.json(publicUser(user));
    if (route === 'DELETE /v1/users/me') {
      if (!matches(String(body.password), user.password)) {
        throw new Problem(403, 'wrong-password', 'That password is wrong.');
      }
      deleteUser(user);
      return new Response(null, { status: 204 });
    }

    const own = state.notes.filter((note) => note.userId === user.id);
    if (route === 'GET /v1/notes') {
      const limit = Number(searchParams.get('limit') ?? 20);
      const start = own.findIndex((note) => note.id === searchParams.get('cursor')) + 1;
      const page = own.slice(start, start + limit);
      const nextCursor = start + limit < own.length ? (page.at(-1)?.id ?? null) : null;
      return Response.json({ data: page.map(publicNote), meta: { limit, nextCursor } });
    }
    if (route === 'POST /v1/notes') {
      checkFields({ title: [body.title, 1, 200], body: [body.body ?? '', 0, 10_000] });
      const key = `${user.id}:${request.headers.get('idempotency-key') ?? randomUUID()}`;
      const earlier = state.created[key];
      if (earlier && earlier.body !== text) {
        throw new Problem(422, 'idempotency-key-reused', 'This key was used for another note.');
      }
      const saved = own.find((note) => note.id === earlier?.noteId);
      if (saved) return withNote(201, saved);
      const note = addNote(user.id, body.title, body.body);
      state.created[key] = { body: text, noteId: note.id };
      return withNote(201, note);
    }

    const note = own.find((one) => pathname === `/v1/notes/${one.id}`);
    if (!note) throw new Problem(404, 'not-found', 'This does not exist.');
    if (request.method === 'GET') return withNote(200, note);
    if (request.method === 'DELETE') {
      state.notes = state.notes.filter((one) => one !== note);
      return new Response(null, { status: 204 });
    }
    if (request.method === 'PATCH') {
      const version = request.headers.get('if-match');
      if (!version) throw new Problem(428, 'precondition-required', 'Send If-Match.');
      if (version !== `"${note.version}"`) {
        throw new Problem(412, 'version-mismatch', 'The note has changed.');
      }
      const next = { title: body.title ?? note.title, body: body.body ?? note.body };
      checkFields({ title: [next.title, 1, 200], body: [next.body, 0, 10_000] });
      Object.assign(note, next, { version: note.version + 1, updatedAt: new Date().toISOString() });
      return withNote(200, note);
    }
    throw new Problem(405, 'method-not-allowed', 'This method is not supported.');
  }

  async function handle(request: Request): Promise<Response> {
    const response = await answer(request).catch((error: unknown) => {
      const problem =
        error instanceof Problem ? error : new Problem(400, 'bad-request', String(error));
      const { status, type, message: detail, errors } = problem;
      return Response.json(
        { type: `urn:problem:${type}`, title: type, status, detail, errors },
        { status, headers: { 'Content-Type': 'application/problem+json' } },
      );
    });
    response.headers.set('X-Request-Id', newId('req').slice(0, 12));
    return response;
  }

  return { handle, state };
}

// Browsers ask before calling another address. Only the web preview needs this.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE',
  'Access-Control-Allow-Headers': 'authorization, content-type, idempotency-key, if-match',
  'Access-Control-Expose-Headers': 'etag, retry-after, x-request-id',
  'Access-Control-Max-Age': '600',
};

export async function startSampleApi(options: { port?: number; host?: string; file?: string }) {
  const { port = 0, host = 'localhost', file } = options;
  const saved = file && (await readFile(file, 'utf8').catch(() => undefined));
  const api = createSampleApi(saved ? JSON.parse(saved) : undefined);

  // One at a time, and only ever a whole file, even if this stops halfway.
  let saving = Promise.resolve();
  function save(to: string) {
    saving = saving
      .then(async () => {
        await mkdir(dirname(to), { recursive: true });
        await writeFile(`${to}.new`, JSON.stringify(api.state, null, 2));
        await rename(`${to}.new`, to);
      })
      .catch((error: unknown) => console.warn('Saving the sample data failed:', error));
    return saving;
  }

  async function serve(incoming: IncomingMessage, outgoing: ServerResponse) {
    if (incoming.method === 'OPTIONS') {
      outgoing.writeHead(204, cors).end();
      return;
    }
    const chunks: Buffer[] = [];
    for await (const chunk of incoming) chunks.push(chunk);
    const reads = incoming.method === 'GET' || incoming.method === 'HEAD';
    const response = await api.handle(
      new Request(`http://localhost${incoming.url}`, {
        method: incoming.method ?? 'GET',
        headers: incoming.headers as Record<string, string>,
        ...(!reads && chunks.length > 0 && { body: Buffer.concat(chunks) }),
      }),
    );
    if (file && !reads) await save(file);
    outgoing.writeHead(response.status, { ...Object.fromEntries(response.headers), ...cors });
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  }

  // A phone that loses its connection halfway must not stop the API.
  const server = createServer((incoming, outgoing) => {
    serve(incoming, outgoing).catch(() => outgoing.destroy());
  });
  await new Promise<void>((done, fail) => {
    server.once('error', fail);
    server.listen(port, host, done);
  });
  return {
    port: (server.address() as AddressInfo).port,
    stop: () =>
      new Promise<void>((done) => {
        server.close(() => done());
        server.closeAllConnections();
      }),
  };
}
