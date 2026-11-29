const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(
  path.join(__dirname, "../../public/perfil.html"),
  "utf8"
);

const codigo = fs.readFileSync(
  path.join(__dirname, "../../public/js/perfil.js"),
  "utf8"
);

let contexto;
let elementos;
let requisicao;

beforeEach(async () => {
  elementos = {};

  const dadosPerfil = {
    usuario: {
      nome: "Usuario Teste",
      email: "teste@exemplo.com",
      cpf: "123.456.789-09",
      telefone: "(45) 99999-0000",
      perfil: "Administrador"
    },
    organizacao: {
      nome: "Instituicao Teste",
      cnpj: "00.000.000/0001-00"
    }
  };

  requisicao = jest.fn(async (url, opcoes) => ({
    ok: true,
    json: async () =>
      opcoes.method === "PUT"
        ? { mensagem: "Perfil atualizado com sucesso" }
        : dadosPerfil
  }));

  contexto = vm.createContext({
    document: {
      getElementById: (id) => {
        if (!elementos[id]) {
          elementos[id] = {
            value: "",
            textContent: "",
            style: {},
            addEventListener: jest.fn()
          };
        }

        return elementos[id];
      }
    },

    verificarAutenticacao: jest.fn(),
    aplicarMascara: jest.fn(),
    mascaraTelefone: (valor) => valor,
    mascaraCnpj: (valor) => valor,
    validarEmail: () => true,
    validarTelefone: () => true,
    obterToken: () => "token-teste",
    obterUsuario: () => null,
    exibirModalErro: jest.fn(),
    exibirModalSucesso: jest.fn(),
    exibirModalConfirmacao: jest.fn(),
    fetch: requisicao,
    console
  });

  vm.runInContext(codigo, contexto);
  await vm.runInContext("carregarPerfil()", contexto);
});

test("Nao exibe CPF nas informacoes do perfil", () => {
  expect(html).not.toContain('id="infoCpf"');
  expect(elementos.infoCpf).toBeUndefined();
});

test("Nao permite editar CPF pelo formulario", () => {
  expect(html).not.toContain('id="cpf"');

  vm.runInContext("editarPerfil()", contexto);

  expect(elementos.cpf).toBeUndefined();
});

test("Continua exibindo os dados pessoais", () => {
  expect(elementos.infoNome.textContent).toBe("Usuario Teste");
  expect(elementos.infoEmail.textContent).toBe("teste@exemplo.com");
});

test("Continua exibindo os dados da instituicao", () => {
  expect(elementos.infoOrganizacao.textContent)
    .toBe("Instituicao Teste");
});

test("Preserva o CPF original ao atualizar o perfil", async () => {
  vm.runInContext("editarPerfil()", contexto);

  elementos.nome.value = "Usuario Atualizado";

  await vm.runInContext("salvarPerfil()", contexto);

  const chamada = requisicao.mock.calls.find(
    ([url, opcoes]) => opcoes.method === "PUT"
  );

  expect(chamada).toBeDefined();

  const dados = JSON.parse(chamada[1].body);

  expect(dados.cpf).toBe("123.456.789-09");
  expect(dados.nome).toBe("Usuario Atualizado");
});