const fs = require("fs");
const path = require("path");
const vm = require("vm");

const codigo = fs.readFileSync(
  path.join(__dirname, "../../public/js/doacoes.js"),
  "utf8"
);

let contexto;
let elementos;
let tabela;

function criarElemento() {
  return {
    value: "",
    textContent: "",
    innerHTML: "",
    style: {},
    classList: { add: jest.fn() },
    addEventListener: jest.fn(),
    appendChild: jest.fn()
  };
}

beforeEach(() => {
  elementos = {};
  tabela = criarElemento();

  contexto = vm.createContext({
    document: {
      getElementById: (id) => {
        if (!elementos[id]) {
          elementos[id] = criarElemento();
        }
        return elementos[id];
      },
      querySelector: () => tabela,
      createElement: criarElemento
    },
    verificarAutenticacao: jest.fn(),
    obterToken: () => "token-teste",
    escaparHTML: (valor) => String(valor ?? ""),
    fetch: jest.fn(async () => ({
      ok: false,
      json: async () => ({})
    })),
    exibirModalErro: jest.fn(),
    console
  });

  vm.runInContext(codigo, contexto);

  vm.runInContext(`
    doacoesLocais = [
      { id_doacao: 1, nome_doador: "Maria Silva", tipo: "Alimento" },
      { id_doacao: 2, nome_doador: "João Santos", tipo: "Roupa" },
      { id_doacao: 3, nome_doador: "Maria Souza", tipo: "Roupa" }
    ];
  `, contexto);
});

function filtrar(nome = "", tipo = "") {
  elementos.pesquisaDoador.value = nome;
  elementos.filtroTipo.value = tipo;
  vm.runInContext("aplicarFiltrosDoacoes()", contexto);
  return elementos.contadorDoacoes.textContent;
}

test("Exibe todas as doações sem filtros", () => {
  expect(filtrar()).toBe("3 de 3 doações exibidas");
});

test("Pesquisa pelo nome do doador", () => {
  expect(filtrar("Maria")).toBe("2 de 3 doações exibidas");
});

test("Filtra pelo tipo de doação", () => {
  expect(filtrar("", "Roupa")).toBe("2 de 3 doações exibidas");
});

test("Combina pesquisa e filtro por tipo", () => {
  expect(filtrar("Maria", "Roupa")).toBe("1 de 3 doações exibidas");
});

test("Ignora diferenças entre maiúsculas e minúsculas", () => {
  expect(filtrar("MARIA")).toBe("2 de 3 doações exibidas");
});

test("Não encontra doações inexistentes", () => {
  expect(filtrar("Pedro")).toBe("0 de 3 doações exibidas");
});