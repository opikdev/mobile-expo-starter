/** @jest-environment node */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((path) => /\.tsx?$/.test(path))
  .map((path) => ({ path, text: readFileSync(join('src', path), 'utf8') }));

const filesWith = (pattern: RegExp) =>
  files.filter(({ text }) => pattern.test(text)).map(({ path }) => path);

test('only request.ts calls the network', () => {
  expect(filesWith(/\bfetch\(|XMLHttpRequest|axios/)).toEqual(['lib/request.ts']);
});

test('only token-store.ts keeps the session token', () => {
  expect(filesWith(/from 'expo-secure-store'|sessionStorage/).sort()).toEqual([
    'lib/token-store.ts',
    'lib/token-store.web.ts',
  ]);
  expect(filesWith(/localStorage|async-storage|react-native-mmkv/)).toEqual([]);
});

test('only api.ts files send requests, and screens stay free of them', () => {
  const callers = filesWith(/from '@\/lib\/request'/);
  expect(callers.filter((path) => !/^features\/[^/]+\/api\.ts$/.test(path))).toEqual([]);
});

test('features do not import each other', () => {
  const crossing = files.filter(({ path, text }) => {
    const own = path.match(/^features\/([^/]+)/)?.[1];
    const used = [...text.matchAll(/from '@\/features\/([^/']+)/g)].map((match) => match[1]);
    return own && used.some((feature) => feature !== own);
  });
  expect(crossing.map(({ path }) => path)).toEqual([]);
});

test('settings are read in full, because the build only fills in those', () => {
  expect(filesWith(/process\.env\[|\} = process\.env/)).toEqual([]);
});
