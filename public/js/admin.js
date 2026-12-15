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
      void carregar();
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
        void carregar();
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
      void carregar();
      void carregarCategorias();
    } catch (erro) {
      avisar(erro.message, 'erro');
    }
  });

  document.getElementById('cancelar').addEventListener('click', limparFormulario);
  buscaAdmin.addEventListener('input', debounce(() => { paginaAtual = 1; void carregar(); }));
  ordemAdmin.addEventListener('change', () => { paginaAtual = 1; void carregar(); });
  document.getElementById('filtro-admin').addEventListener('submit', (e) => e.preventDefault());

  /* ---------- Conteúdo do site (perfil) ---------- */

  const camposPerfil = ['nome', 'cargo', 'resumo', 'sobre', 'formacao', 'atuacao', 'idiomas', 'habilidades', 'email', 'linkedin', 'github'];
  const formPerfil = document.getElementById('form-perfil');
  const mensagemPerfil = document.getElementById('mensagem-perfil');
  const caixaFoto = document.getElementById('admin-foto');
  const imgFoto = document.getElementById('admin-foto-img');
  const arquivoFoto = document.getElementById('foto-arquivo');
  const LADO_FOTO = 480;

  function avisarPerfil(texto, tipo = 'ok') {
    mensagemPerfil.textContent = texto;
    mensagemPerfil.className = tipo === 'erro' ? 'alert alert-danger mt-3 mb-0' : 'alert alert-success mt-3 mb-0';
  }

  function mostrarFotoAdmin(temFoto) {
    if (!temFoto) {
      caixaFoto.classList.add('sem-foto');
      imgFoto.removeAttribute('src');
      return;
    }
    imgFoto.onload = () => caixaFoto.classList.remove('sem-foto');
    imgFoto.onerror = () => caixaFoto.classList.add('sem-foto');
    imgFoto.src = `/api/perfil/foto?v=${Date.now()}`;
  }

  async function carregarPerfil() {
    try {
      const perfil = await Api.requisitar('/api/perfil');
      camposPerfil.forEach((c) => {
        document.getElementById(`p-${c}`).value = perfil[c] ?? '';
      });
      const partes = perfil.nome.trim().split(/\s+/);
      document.getElementById('admin-foto-iniciais').textContent =
        (partes[0][0] + (partes.length > 1 ? partes.at(-1)[0] : '')).toUpperCase();
      mostrarFotoAdmin(perfil.tem_foto);
    } catch (erro) {
      avisarPerfil(`Não foi possível carregar o conteúdo: ${erro.message}`, 'erro');
    }
  }

  formPerfil.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = {};
    camposPerfil.forEach((c) => {
      dados[c] = document.getElementById(`p-${c}`).value.trim();
    });
    try {
      await Api.requisitar('/api/perfil', { method: 'PUT', headers: cabecalhos(), body: JSON.stringify(dados) });
      avisarPerfil('Conteúdo salvo. Atualize o site para ver.');
      void carregarPerfil();
    } catch (erro) {
      avisarPerfil(erro.message, 'erro');
    }
  });

  /** Lê a imagem escolhida, corta no centro em quadrado e reduz para JPEG. */
  function prepararFoto(arquivo) {
    return new Promise((resolve, reject) => {
      const leitor = new FileReader();
      leitor.onerror = () => reject(new Error('Não foi possível ler o arquivo'));
      leitor.onload = () => {
        const imagem = new Image();
        imagem.onerror = () => reject(new Error('Esse arquivo não parece ser uma imagem'));
        imagem.onload = () => {
          const lado = Math.min(imagem.naturalWidth, imagem.naturalHeight);
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = Math.min(LADO_FOTO, lado);
          canvas.getContext('2d').drawImage(
            imagem,
            (imagem.naturalWidth - lado) / 2, (imagem.naturalHeight - lado) / 2, lado, lado,
            0, 0, canvas.width, canvas.height
          );
          canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Falha ao converter a imagem'))), 'image/jpeg', 0.85);
        };
        imagem.src = leitor.result;
      };
      leitor.readAsDataURL(arquivo);
    });
  }

  arquivoFoto.addEventListener('change', async () => {
    const arquivo = arquivoFoto.files[0];
    if (!arquivo) return;
    try {
      avisarPerfil('Enviando foto…');
      const blob = await prepararFoto(arquivo);
      await Api.requisitar('/api/perfil/foto', {
        method: 'PUT',
        headers: { 'Content-Type': 'image/jpeg', 'x-admin-key': lerChave() },
        body: blob
      });
      avisarPerfil('Foto enviada. Atualize o site para ver.');
      mostrarFotoAdmin(true);
    } catch (erro) {
      avisarPerfil(erro.message, 'erro');
    } finally {
      arquivoFoto.value = '';
    }
  });

  document.getElementById('foto-remover').addEventListener('click', async () => {
    if (!confirm('Remover a foto de perfil?')) return;
    try {
      await Api.requisitar('/api/perfil/foto', { method: 'DELETE', headers: { 'x-admin-key': lerChave() } });
      avisarPerfil('Foto removida.');
      mostrarFotoAdmin(false);
    } catch (erro) {
      avisarPerfil(erro.message, 'erro');
    }
  });

  if (lerChave()) avisar('Chave já definida nesta aba.');
  void carregarPerfil();
  void carregarCategorias();
  void carregar();
})();
