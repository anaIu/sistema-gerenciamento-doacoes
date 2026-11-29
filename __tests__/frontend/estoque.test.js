const fs = require("fs");
const path = require("path");
const vm = require("vm");

const codigo = fs.readFileSync(
  path.join(__dirname, "../../public/js/estoque.js"),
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
    obterUsuarioId: () => 1,
    exibirModalErro: jest.fn(),
    exibirModalSucesso: jest.fn(),
    fetch: jest.fn(() => new Promise(() => {})),
    console
  });

  vm.runInContext(codigo, contexto);

  vm.runInContext(`
    movimentacoesLocais = [
      {
        tipo_doacao: "Alimento",
        tipo_movimentacao: "Saída",
        quantidade: 10,
        destino: "Igreja Central",
        usuario_responsavel: "Maria",
        data_movimentacao: "2026-11-28"
      },
      {
        tipo_doacao: "Roupa",
        tipo_movimentacao: "Saída",
        quantidade: 20,
        destino: "Abrigo Municipal",
        usuario_responsavel: "João",
        data_movimentacao: "2026-11-28"
      },
      {
        tipo_doacao: "Roupa",
        tipo_movimentacao: "Saída",
        quantidade: 5,
        destino: "Igreja Central",
        usuario_responsavel: "Maria",
        data_movimentacao: "2026-11-28"
      }
    ];
  `, contexto);
});

function filtrar(destino = "", categoria = "") {
  elementos.pesquisaDestino.value = destino;
  elementos.filtroCategoria.value = categoria;

  vm.runInContext("aplicarFiltrosEstoque()", contexto);

  return elementos.contadorMovimentacoes.textContent;
}

test("Exibe todas as movimentações sem filtros", () => {
  expect(filtrar()).toBe("3 de 3 movimentações exibidas");
});

test("Pesquisa pelo destino", () => {
  expect(filtrar("Igreja")).toBe("2 de 3 movimentações exibidas");
});

test("Filtra pela categoria de doação", () => {
  expect(filtrar("", "Roupa")).toBe("2 de 3 movimentações exibidas");
});

test("Combina pesquisa e filtro por categoria", () => {
  expect(filtrar("Igreja", "Roupa")).toBe("1 de 3 movimentações exibidas");
});

test("Ignora diferenças entre maiúsculas e minúsculas", () => {
  expect(filtrar("IGREJA")).toBe("2 de 3 movimentações exibidas");
});

test("Não encontra movimentações inexistentes", () => {
  expect(filtrar("Hospital")).toBe("0 de 3 movimentações exibidas");
});

test("Exibe as sete colunas da tabela", () => {
  filtrar("Abrigo");

  const linha = tabela.appendChild.mock.calls[0][0];

  expect(linha.appendChild).toHaveBeenCalledTimes(7);
});

test("Exibe contador zerado quando não existem movimentações", () => {
  vm.runInContext("movimentacoesLocais = []", contexto);

  expect(filtrar()).toBe("0 de 0 movimentações exibidas");
});