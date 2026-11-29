verificarAutenticacao();

let movimentacoesLocais = [];

const pesquisaDestino = document.getElementById("pesquisaDestino");
const filtroCategoria = document.getElementById("filtroCategoria");
const contadorMovimentacoes = document.getElementById("contadorMovimentacoes");

function formatarData(data) {
  const dataObj = new Date(data);
  return dataObj.toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo"
  });
}

async function carregarOpcoesDoacoes() {
  try {
    const resposta = await fetch("/doacoes", {
      headers: { Authorization: `Bearer ${obterToken()}` },
    });

    if (!resposta.ok) return;

    const doacoes = await resposta.json();
    const select = document.getElementById("idDoacao");

    select.innerHTML = '<option value="">Selecione uma doação</option>';

    doacoes
      .filter((d) => d.tipo !== "Dinheiro")
      .forEach((doacao) => {
        const op = document.createElement("option");

        op.value = doacao.id_doacao;
        op.textContent = `${doacao.id_doacao} — ${doacao.tipo} — ${doacao.nome_doador || "sem doador"}`;

        select.appendChild(op);
      });
  } catch (erro) {
    console.error("Erro ao carregar doações para o estoque:", erro);
  }
}

async function carregarMovimentacoes() {
  try {
    const resposta = await fetch("/estoque", {
      headers: { Authorization: `Bearer ${obterToken()}` },
    });

    if (!resposta.ok) {
      const dados = await resposta.json();
      contadorMovimentacoes.textContent = "Erro ao carregar movimentações.";
      exibirModalErro(dados.mensagem || "Erro ao carregar movimentações");
      return;
    }

    movimentacoesLocais = await resposta.json();
    aplicarFiltrosEstoque();

  } catch (erro) {
    console.error("Erro ao carregar movimentações:", erro);
    contadorMovimentacoes.textContent = "Erro ao carregar movimentações.";
    exibirModalErro("Erro ao carregar movimentações.");
  }
}

function popularTabela(movimentacoes) {
  const corpo = document.querySelector("#tabelaMovimentacoes tbody");
  corpo.innerHTML = "";

  contadorMovimentacoes.textContent =
    `${movimentacoes.length} de ${movimentacoesLocais.length} movimentações exibidas`;

  if (movimentacoes.length === 0) {
    const tr = document.createElement("tr");
    tr.classList.add("linha-sem-resultados");

    const td = document.createElement("td");
    td.colSpan = 7;

    td.textContent = movimentacoesLocais.length === 0
      ? "Nenhuma movimentação registrada."
      : "Nenhuma movimentação encontrada.";

    tr.appendChild(td);
    corpo.appendChild(tr);
    return;
  }

  movimentacoes.forEach((movimentacao) => {
    const tr = document.createElement("tr");

    const campos = [
      movimentacao.tipo_doacao,
      movimentacao.tipo_movimentacao,
      movimentacao.quantidade,
      movimentacao.destino,
      movimentacao.usuario_responsavel,
      movimentacao.observacao,
      formatarData(movimentacao.data_movimentacao)
    ];

    campos.forEach((valor) => {
      const td = document.createElement("td");
      td.textContent = valor === null || valor === undefined || valor === ""
        ? "-"
        : valor;

      tr.appendChild(td);
    });

    corpo.appendChild(tr);
  });
}

function aplicarFiltrosEstoque() {
  const pesquisa = pesquisaDestino.value
    .trim()
    .toLocaleLowerCase("pt-BR");

  const categoria = filtroCategoria.value;

  const resultados = movimentacoesLocais.filter((movimentacao) => {
    const destino = String(movimentacao.destino ?? "")
      .toLocaleLowerCase("pt-BR");

    const correspondeDestino = destino.includes(pesquisa);

    const correspondeCategoria =
      !categoria || movimentacao.tipo_doacao === categoria;

    return correspondeDestino && correspondeCategoria;
  });

  popularTabela(resultados);
}

async function registrarSaida() {
  const idDoacao = document.getElementById("idDoacao").value;
  const quantidade = document.getElementById("quantidade").value;
  const destino = document.getElementById("destino").value.trim();
  const observacao = document.getElementById("observacao").value;

  const erros = [];

  if (!idDoacao) erros.push("Selecione uma doação");

  if (!quantidade || Number(quantidade) <= 0) {
    erros.push("Informe uma quantidade válida");
  }

  if (!destino) erros.push("Informe o destino da saída");

  if (erros.length) {
    exibirModalErro(erros);
    return;
  }

  const idUsuario = obterUsuarioId();

  if (!idUsuario) return;

  const movimentacao = {
    quantidade,
    destino,
    observacao,
    id_doacao: idDoacao,
  };

  try {
    const resposta = await fetch("/estoque/saida", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${obterToken()}`,
      },
      body: JSON.stringify(movimentacao),
    });

    const dados = await resposta.json();

    if (resposta.ok) {
      exibirModalSucesso(dados.mensagem);

      document.getElementById("quantidade").value = "";
      document.getElementById("destino").value = "";
      document.getElementById("observacao").value = "";

      await carregarMovimentacoes();
    } else {
      exibirModalErro(dados.mensagem);
    }
  } catch (erro) {
    console.error(erro);
    exibirModalErro("Erro ao registrar saída.");
  }
}

pesquisaDestino.addEventListener("input", aplicarFiltrosEstoque);
filtroCategoria.addEventListener("change", aplicarFiltrosEstoque);

document.getElementById("botaoPrincipal")
  .addEventListener("click", registrarSaida);

carregarOpcoesDoacoes();
carregarMovimentacoes();