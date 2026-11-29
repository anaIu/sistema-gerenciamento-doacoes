const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }) => {
  await page.route("**/login", (route) => route.abort());
  await page.goto("/login.html");
});

test("Exibe os elementos da tela de login", async ({ page }) => {
  await expect(page.locator(".login-card")).toBeVisible();
  await expect(page.locator("#email")).toBeVisible();
  await expect(page.locator("#senha")).toBeVisible();
  await expect(page.locator("#botaoLogin")).toBeVisible();
});

test("Exibe erro quando os campos estão vazios", async ({ page }) => {
  await page.click("#botaoLogin");

  await expect(page.locator(".modal-box.erro"))
    .toContainText("Informe e-mail e senha");
});

test("Rejeita e-mail inválido", async ({ page }) => {
  await page.fill("#email", "emailinvalido");
  await page.fill("#senha", "SenhaTeste123");
  await page.click("#botaoLogin");

  await expect(page.locator(".modal-box.erro"))
    .toContainText("Informe um e-mail válido");
});

test("Possui link para criar conta", async ({ page }) => {
  await expect(page.getByRole("link", { name: "Criar conta" }))
    .toHaveAttribute("href", "criar-conta.html");
});

test("Exibe cartão ampliado no computador", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const tamanho = await page.locator(".login-card").boundingBox();

  expect(tamanho.width).toBeGreaterThanOrEqual(500);
});

test("Adapta a tela para dispositivos móveis", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });

  await expect(page.locator("#botaoLogin")).toBeVisible();

  const tamanho = await page.locator(".login-card").boundingBox();

  expect(tamanho.x).toBeGreaterThanOrEqual(0);
  expect(tamanho.x + tamanho.width).toBeLessThanOrEqual(375);
});