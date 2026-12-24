import { spawn, spawnSync } from 'node:child_process';

// Runs .maestro/ in Expo Go, on a simulator or emulator that's already running.
const appIds = { ios: 'host.exp.Exponent', android: 'host.exp.exponent' };
const platform = process.argv[2] as keyof typeof appIds;
if (!(platform in appIds)) throw new Error('Say which one: pnpm test:phone ios, or android');
if (spawnSync('maestro', ['--version']).error) {
  throw new Error('Install Maestro first: https://docs.maestro.dev/getting-started');
}

// An emulator's own network can take minutes to work, so don't depend on it.
const connection = platform === 'android' ? ['--localhost'] : [];
const dev = spawn('node', ['scripts/dev.ts', '--fresh', `--${platform}`, ...connection], {
  stdio: ['ignore', 'pipe', 'inherit'],
});
let output = '';
const url = await new Promise<string>((done, fail) => {
  const timer = setTimeout(() => fail(new Error('The app did not open in 5 minutes')), 300_000);
  dev.once('exit', () => fail(new Error('pnpm dev stopped')));
  dev.stdout.on('data', (data: Buffer) => {
    process.stdout.write(data);
    output += data;
    const opened = output.match(/Opening (exp:\/\/\S+)/)?.[1];
    // Expo says this once Expo Go is installed and open.
    if (opened && output.includes('Logs for your project')) {
      clearTimeout(timer);
      done(opened);
    }
  });
}).catch((error: unknown) => {
  dev.kill('SIGTERM');
  throw error;
});

process.on('exit', () => dev.kill('SIGTERM'));
const test = spawn(
  'maestro',
  ['test', '-e', `APP_ID=${appIds[platform]}`, '-e', `APP_URL=${url}`, '.maestro'],
  { stdio: 'inherit', env: { ...process.env, MAESTRO_CLI_NO_ANALYTICS: '1' } },
);
process.exitCode = await new Promise<number>((done) => {
  test.once('exit', (code) => done(code ?? 1));
});
dev.removeAllListeners('exit');
dev.kill('SIGTERM');
