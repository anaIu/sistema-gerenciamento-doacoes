const { test, expect } = require("@playwright/test");

const doacoes = [
  {
    id_doacao: 1,
    tipo: "Alimento",
    quantidade: 10,
    nome_doador: "Maria Silva"
  },
  {
    id_doacao: 2,
    tipo: "Roupa",
    quantidade: 20,
    nome_doador: "Joao Santos"
  },
  {
    id_doacao: 3,
    tipo: "Roupa",
    quantidade: 5,
    nome_doador: "Maria Souza"
  }
];

const movimentacoes = [
  {
    tipo_doacao: "Alimento",
    tipo_movimentacao: "Saída",
    quantidade: 10,
    destino: "Igreja Central",
    usuario_responsavel: "Maria",
    observacao: "Entrega",
    data_movimentacao: "2026-11-28T12:00:00"
  },
  {
    tipo_doacao: "Roupa",
    tipo_movimentacao: "Saída",
    quantidade: 20,
    destino: "Abrigo Municipal",
    usuario_responsavel: "Joao",
    data_movimentacao: "2026-11-28T12:00:00"
  }
];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("token", "token-simulado");
    localStorage.setItem("usuario", JSON.stringify({
      id: 1,
      nome: "Usuario Teste",
      perfil: "Administrador"
    }));
  });

  await page.route("**/*", async (route) => {
    const req = route.request();
    const caminho = new URL(req.url()).pathname;

    if (!["fetch", "xhr"].includes(req.resourceType())) {
      return route.continue();
    }

    if (req.method() !== "GET") {
      return route.abort();
    }

    const respostas = {
      "/doacoes": doacoes,
      "/estoque": movimentacoes,
      "/doadores": [],
      "/perfil": {
        usuario: {
          nome: "Usuario Teste",
          email: "teste@exemplo.com",
          telefone: "45999990000",
          perfil: "Administrador"
        },
        organizacao: {
          nome: "Instituicao Teste",
          cnpj: "00000000000100"
        }
      }
    };

    if (Object.hasOwn(respostas, caminho)) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(respostas[caminho])
      });
    }

    return route.abort();
  });
});

test("Doações: pesquisa por nome do doador", async ({ page }) => {
  await page.goto("/doacoes.html");

  await expect(page.locator("#contadorDoacoes"))
    .toHaveText("3 de 3 doações exibidas");

  await page.fill("#pesquisaDoador", "Maria");

  await expect(page.locator("#contadorDoacoes"))
    .toHaveText("2 de 3 doações exibidas");

  await expect(page.locator("tbody tr")).toHaveCount(2);
});

test("Doações: combina pesquisa e filtro", async ({ page }) => {
  await page.goto("/doacoes.html");

  await expect(page.locator("#contadorDoacoes"))
    .toHaveText("3 de 3 doações exibidas");

  await page.fill("#pesquisaDoador", "Maria");
  await page.selectOption("#filtroTipo", "Roupa");

  await expect(page.locator("#contadorDoacoes"))
    .toHaveText("1 de 3 doações exibidas");

  await expect(page.locator("tbody"))
    .toContainText("Maria Souza");
});

test("Estoque: pesquisa por destino", async ({ page }) => {
  await page.goto("/estoque.html");

  await expect(page.locator("#contadorMovimentacoes"))
    .toHaveText("2 de 2 movimentações exibidas");

  await page.fill("#pesquisaDestino", "Igreja");

  await expect(page.locator("#contadorMovimentacoes"))
    .toHaveText("1 de 2 movimentações exibidas");

  await expect(page.locator("tbody"))
    .toContainText("Igreja Central");
});

test("Estoque: filtro por categoria", async ({ page }) => {
  await page.goto("/estoque.html");

  await expect(page.locator("#contadorMovimentacoes"))
    .toHaveText("2 de 2 movimentações exibidas");

  await page.selectOption("#filtroCategoria", "Roupa");

  await expect(page.locator("#contadorMovimentacoes"))
    .toHaveText("1 de 2 movimentações exibidas");

  await expect(page.locator("tbody"))
    .toContainText("Abrigo Municipal");
});

test("Perfil: exibe informações sem mostrar CPF", async ({ page }) => {
  await page.goto("/perfil.html");

  await expect(page.locator("#infoNome"))
    .toHaveText("Usuario Teste");

  await expect(page.locator("#infoOrganizacao"))
    .toHaveText("Instituicao Teste");

  await expect(page.locator("#infoCpf")).toHaveCount(0);

  await page.click("#botaoEditar");

  await expect(page.locator("#editBox")).toBeVisible();
  await expect(page.locator("#nome")).toBeVisible();
  await expect(page.locator("#cpf")).toHaveCount(0);
});