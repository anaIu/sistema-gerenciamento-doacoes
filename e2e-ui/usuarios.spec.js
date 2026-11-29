const { test, expect } = require("@playwright/test");

async function abrirTela(page, perfil) {
  await page.addInitScript((perfil) => {
    localStorage.setItem("token", "token-simulado");
    localStorage.setItem("usuario", JSON.stringify({
      id: 1,
      nome: "Usuario Teste",
      perfil
    }));
  }, perfil);

  await page.route("**/*", async (route) => {
    const req = route.request();
    const caminho = new URL(req.url()).pathname;

    if (!["fetch", "xhr"].includes(req.resourceType())) {
      return route.continue();
    }

    if (caminho === "/usuarios" && req.method() === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            id_usuario: 1,
            nome: "Usuario Teste",
            email: "usuario@exemplo.test",
            perfil,
            ativo: true
          }
        ])
      });
    }

    return route.abort();
  });

  await page.goto("/usuarios.html");
}

test("Funcionario nao visualiza formulario de cadastro", async ({ page }) => {
  await abrirTela(page, "Funcionario");

  await expect(page.locator("#formUsuario")).toHaveCount(1);
  await expect(page.locator("#formUsuario")).toBeHidden();
  await expect(page.locator("#botaoPrincipal")).toBeHidden();
});

test("Funcionario nao visualiza botoes administrativos", async ({ page }) => {
  await abrirTela(page, "Funcionario");

  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody button")).toHaveCount(0);
});

test("Administrador visualiza formulario de cadastro", async ({ page }) => {
  await abrirTela(page, "Administrador");

  await expect(page.locator("#formUsuario")).toBeVisible();
  await expect(page.locator("#botaoPrincipal")).toBeVisible();
});

test("Administrador visualiza botoes administrativos", async ({ page }) => {
  await abrirTela(page, "Administrador");

  await expect(page.locator('button[data-acao="editar"]')).toBeVisible();
  await expect(page.locator('button[data-acao="excluir"]')).toBeVisible();
});
