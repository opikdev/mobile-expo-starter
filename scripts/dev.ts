import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { demoUser, startSampleApi } from './sample-api.ts';

const defaultPort = 8081;

const shellPort = process.env.PORT;
if (existsSync('.env')) process.loadEnvFile('.env');

const isFree = (port: number) =>
  new Promise<boolean>((done) => {
    const server = createServer();
    server.once('error', () => done(false));
    server.listen(port, () => server.close(() => done(true)));
  });

// A port set in the shell is a request, so a taken one is an error. Otherwise try the next one.
async function choosePort(): Promise<number> {
  let port = Number(shellPort || process.env.PORT || defaultPort);
  while (!(await isFree(port))) {
    if (shellPort) throw new Error(`Port ${port} is taken. Set PORT to a free one.`);
    port += 1;
  }
  return port;
}

// --fresh starts with new sample data, and leaves the saved data alone.
const args = process.argv.slice(2);
const fresh = args.includes('--fresh');

const port = await choosePort();
const env: NodeJS.ProcessEnv = { ...process.env };
// On every address of this computer, so a phone on the same network reaches it.
const api = env.EXPO_PUBLIC_API_URL
  ? undefined
  : await startSampleApi({ host: '0.0.0.0', ...(!fresh && { file: '.data/sample-api.json' }) });
if (api) env.EXPO_PUBLIC_SAMPLE_API_PORT = String(api.port);

// Over the cable, Android reaches this computer without a network. Expo only does this for its own port.
if (api && args.includes('--localhost') && args.includes('--android')) {
  const { ANDROID_HOME } = process.env;
  const adb = ANDROID_HOME ? `${ANDROID_HOME}/platform-tools/adb` : 'adb';
  const { status } = spawnSync(adb, ['reverse', `tcp:${api.port}`, `tcp:${api.port}`], {
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  if (status !== 0) {
    throw new Error('Connect one Android phone or start one emulator, and set ANDROID_HOME.');
  }
}

const cli = createRequire(import.meta.url).resolve('expo/bin/cli');
const expo = spawn(
  process.execPath,
  [cli, 'start', '--port', String(port), ...args.filter((arg) => arg !== '--fresh')],
  {
    stdio: 'inherit',
    env,
  },
);
let exited = false;
const finished = new Promise<number>((done) => {
  expo.once('exit', (code) => {
    exited = true;
    done(code ?? 1);
  });
});
// Never leave Expo running alone, whatever stops this script.
process.on('exit', () => expo.kill('SIGTERM'));
let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(signal, () => {
    stopping = true;
    expo.kill('SIGTERM');
  });
}

const url = `http://localhost:${port}`;
while (!exited) {
  const status = await fetch(`${url}/status`).catch(() => undefined);
  if (status?.ok) {
    const account = api ? `\nSign in as ${demoUser.email} with ${demoUser.password}` : '';
    console.log(`\nApp ready on ${url}${account}\nOn a phone, scan the code above\n`);
    break;
  }
  await new Promise((done) => setTimeout(done, 200));
}
const code = await finished;
await api?.stop();
process.exitCode = stopping ? 0 : code;
