/** @jest-environment node */
import { releaseProblems } from '../scripts/check-release.ts';

const app = (id: string) => ({ ios: { bundleIdentifier: id }, android: { package: id } });
const production = { EAS_BUILD_PROFILE: 'production' };

test('lets a finished app through', () => {
  const env = { ...production, EXPO_PUBLIC_API_URL: 'https://api.acme.com' };
  expect(releaseProblems(app('com.acme.notes'), env)).toEqual([]);
});

test('stops a build without an API, with an unsafe one, or with the sample app ID', () => {
  expect(releaseProblems(app('com.acme.notes'), production)).toHaveLength(1);
  const unsafe = { EXPO_PUBLIC_API_URL: 'http://api.acme.com' };
  expect(releaseProblems(app('com.example.app'), unsafe)).toHaveLength(1);
  expect(releaseProblems(app('com.example.app'), { ...production, ...unsafe })).toHaveLength(2);
});
