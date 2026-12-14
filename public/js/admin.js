'use strict';

(() => {
  const CHAVE_STORAGE = 'portfolio-admin-key';
  const campos = ['titulo', 'descricao', 'tecnologias', 'ano', 'link_repo', 'link_demo'];

  const formChave = document.getElementById('form-chave');
  const formProjeto = document.getElementById('form-projeto');
  const tituloForm = document.getElementById('titulo-form');
  const mensagem = document.getElementById('mensagem');
  const corpoTabela = document.getElementById('tabela-corpo');
  const paginacaoEl = document.getElementById('paginacao-admin');
  const buscaAdmin = document.getElementById('busca-admin');
  const ordemAdmin = document.getElementById('ordem-admin');

  let paginaAtual = 1;

  function lerChave() {
    try {
      return sessionStorage.getItem(CHAVE_STORAGE) || '';
    } catch {
      return '';
    }
  }

  function salvarChave(valor) {
    try {
      sessionStorage.setItem(CHAVE_STORAGE, valor);
    } catch {
      // Navegador sem sessionStorage: a chave não é lembrada
    }
  }

  function avisar(texto, tipo = 'ok') {
    mensagem.textContent = texto;
    mensagem.className = tipo === 'erro' ? 'alert alert-danger mt-3 mb-0' : 'alert alert-success mt-3 mb-0';
  }

  function cabecalhos() {
    return { 'Content-Type': 'application/json', 'x-admin-key': lerChave() };
  }

  function limparFormulario() {
    formProjeto.reset();
    document.getElementById('id').value = '';
    tituloForm.textContent = 'Novo projeto';
  }

  function preencherFormulario(p) {
    document.getElementById('id').value = p.id;
    campos.forEach((c) => {
      document.getElementById(c).value = p[c] ?? '';
    });
    document.getElementById('categoria-form').value = p.categoria;
    document.getElementById('destaque-form').checked = p.destaque;
    tituloForm.textContent = `Editando #${p.id}`;
    formProjeto.scrollIntoView({ behavior: 'smooth' });
  }

  function lerFormulario() {
    const dados = {};
    campos.forEach((c) => {
      dados[c] = document.getElementById(c).value.trim();
    });
    dados.ano = Number(dados.ano);
    dados.categoria = document.getElementById('categoria-form').value.trim();
    dados.destaque = document.getElementById('destaque-form').checked;
    return dados;
  }

  async function excluir(p) {
    if (!confirm(`Excluir o projeto "${p.titulo}"? Essa ação não pode ser desfeita.`)) return;
    try {
      await Api.requisitar(`/api/projetos/${p.id}`, { method: 'DELETE', headers: cabecalhos() });
      avisar(`Projeto "${p.titulo}" excluído.`);
      carregar();
    } catch (erro) {
      avisar(erro.message, 'erro');
    }
  }

  function linhaTabela(p) {
    const btnEditar = el('button', { type: 'button', classe: 'btn btn-sm btn-outline-light', texto: 'Editar' });
    btnEditar.addEventListener('click', () => preencherFormulario(p));
    const btnExcluir = el('button', { type: 'button', classe: 'btn btn-sm btn-outline-danger', texto: 'Excluir' });
    btnExcluir.addEventListener('click', () => excluir(p));

    return el('tr', {}, [
      el('td', { texto: String(p.id) }),
      el('td', { texto: p.titulo }),
      el('td', { texto: p.categoria }),
      el('td', { texto: String(p.ano) }),
      el('td', { texto: p.destaque ? 'Sim' : 'Não' }),
      el('td', {}, [el('div', { classe: 'd-flex gap-2' }, [btnEditar, btnExcluir])])
    ]);
  }

  async function carregar() {
    const [ordenarPor, ordem] = ordemAdmin.value.split(':');
    try {
      const { dados, paginacao } = await Api.listarProjetos({
        busca: buscaAdmin.value.trim(), ordenarPor, ordem, pagina: paginaAtual, limite: 8
      });
      corpoTabela.replaceChildren(...dados.map(linhaTabela));
      renderizarPaginacao(paginacaoEl, paginacao, (p) => {
        paginaAtual = p;
        carregar();
      });
    } catch (erro) {
      avisar(erro.message, 'erro');
    }
  }

  async function carregarCategorias() {
    const datalist = document.getElementById('lista-categorias');
    try {
      const categorias = await Api.listarCategorias();
      datalist.replaceChildren(...categorias.map((c) => el('option', { value: c })));
    } catch {
      // Sugestões são opcionais
    }
  }

  formChave.addEventListener('submit', (e) => {
    e.preventDefault();
    salvarChave(document.getElementById('chave').value);
    document.getElementById('chave').value = '';
    avisar('Chave definida para esta aba.');
  });

  formProjeto.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('id').value;
    try {
      const salvo = await Api.requisitar(id ? `/api/projetos/${id}` : '/api/projetos', {
        method: id ? 'PUT' : 'POST',
        headers: cabecalhos(),
        body: JSON.stringify(lerFormulario())
      });
      avisar(id ? `Projeto #${salvo.id} alterado.` : `Projeto #${salvo.id} incluído.`);
      limparFormulario();
      carregar();
      carregarCategorias();
    } catch (erro) {
      avisar(erro.message, 'erro');
    }
  });

  document.getElementById('cancelar').addEventListener('click', limparFormulario);
  buscaAdmin.addEventListener('input', debounce(() => { paginaAtual = 1; carregar(); }));
  ordemAdmin.addEventListener('change', () => { paginaAtual = 1; carregar(); });
  document.getElementById('filtro-admin').addEventListener('submit', (e) => e.preventDefault());

  if (lerChave()) avisar('Chave já definida nesta aba.');
  carregarCategorias();
  carregar();
})();
