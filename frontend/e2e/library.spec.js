import { test, expect } from '@playwright/test';
const password = process.env.TEST_PASSWORD;
test.beforeAll(() => {
  if (!password || process.env.DB_NAME !== 'bibliouniv_test') throw new Error('Use isolated test database only.');
});
async function login(page, email) {
  await page.goto('/login');
  await page.getByLabel('Adresse email').fill(email);
  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
}
test('student login, refresh and role restriction', async ({ page }) => {
  await login(page, 'yasmine.amrani@univ.dz');
  await expect(page).toHaveURL(/etudiant\/dashboard/);
  await expect(page.getByRole('heading', {name:/Bienvenue/})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', {name:/Bienvenue/})).toBeVisible();
  await page.goto('/admin/dashboard');
  await expect(page).toHaveURL(/etudiant\/dashboard/);
});
test('administrator login and session survives navigation', async ({ page }) => {
  await login(page, 'admin@bibliouniv.dz');
  await expect(page).toHaveURL(/admin\/dashboard/);
  await expect(page.getByRole('heading', {name:/Administration/})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', {name:/Administration/})).toBeVisible();
});
test('anonymous catalogue search and fallback covers', async ({ page }) => {
  await page.goto('/catalogue');
  await page.getByPlaceholder('Ex: Clean Code, Tanenbaum, 978-...').fill('Clean Code');
  await expect(page.getByRole('heading', {name:/Clean Code/})).toBeVisible();
  await expect(page.locator('.book-cover-placeholder').first()).toBeVisible();
  await expect(page.getByRole('heading',{name:/Design Patterns/})).toHaveCount(0);
});
