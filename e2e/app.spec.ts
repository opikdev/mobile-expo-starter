import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const rules = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectAccessible(page: Page) {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    // The colors change a moment after the setting does.
    await expect(async () => {
      const { violations } = await new AxeBuilder({ page }).withTags(rules).analyze();
      const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html)}`);
      expect(found, `${page.url()} in ${colorScheme}`).toEqual([]);
    }).toPass({ timeout: 10_000 });
  }
}

test('works from creating an account to deleting it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible({ timeout: 60_000 });
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible();
  await page.getByLabel('Email').last().fill(`e2e-${Date.now()}@example.com`);
  await page
    .getByLabel(/^Password/)
    .last()
    .fill('a-long-password-1');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('You have no notes yet.')).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'New note' }).click();
  await page.getByLabel('Title').fill('Buy milk');
  await page.getByLabel('Note', { exact: true }).fill('Two litres');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('link', { name: /Buy milk/ }).click();
  await expect(page.getByLabel('Title')).toHaveValue('Buy milk');

  await page.reload();
  await expect(page.getByLabel('Title')).toHaveValue('Buy milk');
  await page.goto('/settings');
  await expect(page.getByText(/^Signed in as e2e-/)).toBeVisible();
  await expectAccessible(page);
  await page.getByLabel('Password to confirm').fill('a-long-password-1');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete account' }).click();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  expect(errors).toEqual([]);
});
