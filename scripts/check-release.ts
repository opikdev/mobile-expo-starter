import { readFileSync } from 'node:fs';

interface AppConfig {
  ios: { bundleIdentifier: string };
  android: { package: string };
}

// What would make a build useless, or get it refused by a store.
export function releaseProblems(app: AppConfig, env: Record<string, string | undefined>): string[] {
  const problems: string[] = [];
  const url = env.EXPO_PUBLIC_API_URL;
  if (!url) problems.push('EXPO_PUBLIC_API_URL is not set, so the app has no API to call.');
  else if (!url.startsWith('https://')) {
    problems.push(`EXPO_PUBLIC_API_URL must start with https://, because phones block ${url}.`);
  }
  if (env.EAS_BUILD_PROFILE === 'production') {
    for (const id of new Set([app.ios.bundleIdentifier, app.android.package])) {
      if (id.startsWith('com.example.')) {
        problems.push(
          `Change the app ID ${id} in app.json. It can't change after the first release.`,
        );
      }
    }
  }
  return problems;
}

// EAS runs this before it installs anything, so a mistake costs seconds instead of a whole build.
if (import.meta.main) {
  const { expo } = JSON.parse(readFileSync('app.json', 'utf8'));
  const problems = releaseProblems(expo, process.env);
  for (const problem of problems) console.error(`Release check: ${problem}`);
  if (problems.length > 0) {
    console.error('See docs/release.md.');
    process.exitCode = 1;
  }
}
