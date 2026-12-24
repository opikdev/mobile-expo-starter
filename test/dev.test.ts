/** @jest-environment node */
import { readFileSync } from 'node:fs';

test('.env.example lists every setting', () => {
  const example = readFileSync('.env.example', 'utf8');
  const code = ['scripts/dev.ts', 'src/lib/api-url.ts'].map((path) => readFileSync(path, 'utf8'));
  const used = new Set(code.join('\n').match(/(?<=env\.)[A-Z][A-Z_]+/g));
  // Set by pnpm dev itself.
  used.delete('EXPO_PUBLIC_SAMPLE_API_PORT');
  const listed = [...example.matchAll(/^#? ?([A-Z][A-Z_]+)=/gm)].map((match) => match[1]);
  expect(listed.sort()).toEqual([...used].sort());
});
