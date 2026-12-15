'use strict';

(() => {
  const form = document.getElementById('filtros');
  const lista = document.getElementById('lista-projetos');
  const resumo = document.getElementById('resumo');
  const paginacaoEl = document.getElementById('paginacao');
  const selectCategoria = document.getElementById('categoria');

  let paginaAtual = 1;

  function lerFiltros() {
    const [ordenarPor, ordem] = document.getElementById('ordenacao').value.split(':');
    return {
      busca: document.getElementById('busca').value.trim(),
      tecnologia: document.getElementById('tecnologia').value.trim(),
      categoria: selectCategoria.value,
      destaque: document.getElementById('destaque').checked ? 'true' : '',
      ordenarPor,
      ordem,
      pagina: paginaAtual,
      limite: 6
    };
  }

  function link(href, texto) {
    return el('a', { href, texto, target: '_blank', rel: 'noopener noreferrer', classe: 'btn btn-sm btn-outline-success me-2' });
  }

  function cardProjeto(p) {
    const tecnologias = el('div', { classe: 'd-flex flex-wrap gap-1 mb-3' },
      p.tecnologias.split(',').map((t) => el('span', { classe: 'badge text-bg-secondary', texto: t.trim() })));

    const links = el('div', {}, [
      p.link_repo ? link(p.link_repo, 'Código') : null,
      p.link_demo ? link(p.link_demo, 'Demo') : null
    ]);

    const card = el('article', { classe: p.destaque ? 'card h-100 card-projeto card-destaque' : 'card h-100 card-projeto' }, [
      el('div', { classe: 'card-body d-flex flex-column' }, [
        el('div', { classe: 'd-flex justify-content-between small mb-2' }, [
          el('span', { classe: 'text-success fw-semibold text-uppercase', texto: p.categoria }),
          el('span', { classe: 'text-body-secondary', texto: String(p.ano) })
        ]),
        el('h3', { classe: 'h5 card-title', texto: p.titulo }),
        el('p', { classe: 'card-text text-body-secondary flex-grow-1', texto: p.descricao }),
        tecnologias,
        links
      ])
    ]);
    return el('div', { classe: 'col-md-6 col-lg-4' }, [card]);
  }

  async function carregar() {
    lista.setAttribute('aria-busy', 'true');
    try {
      const { dados, paginacao } = await Api.listarProjetos(lerFiltros());
      lista.replaceChildren(...dados.map(cardProjeto));
      if (dados.length === 0) {
        lista.replaceChildren(el('p', { classe: 'text-body-secondary', texto: 'Nenhum projeto encontrado com esses filtros.' }));
      }
      resumo.textContent = `${paginacao.total} projeto(s) · página ${paginacao.pagina} de ${paginacao.totalPaginas}`;
      renderizarPaginacao(paginacaoEl, paginacao, (p) => {
        paginaAtual = p;
        void carregar();
        document.getElementById('projetos').scrollIntoView({ behavior: 'smooth' });
      });
    } catch (erro) {
      lista.replaceChildren(el('div', { classe: 'alert alert-danger', texto: `Não foi possível carregar os projetos: ${erro.message}` }));
    } finally {
      lista.removeAttribute('aria-busy');
    }
  }

  async function carregarCategorias() {
    try {
      const categorias = await Api.listarCategorias();
      categorias.forEach((c) => selectCategoria.appendChild(el('option', { value: c, texto: c })));
    } catch {
      // Sem categorias o filtro continua funcionando com "Todas"
    }
  }

  const recarregarDoInicio = () => {
    paginaAtual = 1;
    void carregar();
  };

  form.addEventListener('input', debounce(recarregarDoInicio));
  form.addEventListener('change', recarregarDoInicio);
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('reset', () => setTimeout(recarregarDoInicio, 0));

  /* ---------- Conteúdo editável (vem de /api/perfil) ---------- */

  function definirTexto(id, valor) {
    const elemento = document.getElementById(id);
    if (elemento && valor !== undefined && valor !== null) elemento.textContent = valor;
  }

  function definirLink(id, href, texto) {
    const elemento = document.getElementById(id);
    if (!elemento) return;
    elemento.hidden = !href;
    if (href) elemento.href = href;
    if (texto) elemento.textContent = texto;
  }

  function iniciais(nome) {
    const partes = nome.trim().split(/\s+/);
    const ultima = partes.length > 1 ? partes.at(-1)[0] : '';
    return (partes[0][0] + ultima).toUpperCase();
  }

  function mostrarFoto(perfil) {
    const caixa = document.getElementById('foto-perfil');
    const foto = document.getElementById('foto');
    foto.alt = `Foto de ${perfil.nome}`;
    if (!perfil.tem_foto) {
      caixa.classList.add('sem-foto');
      return;
    }
    foto.addEventListener('load', () => caixa.classList.remove('sem-foto'), { once: true });
    foto.addEventListener('error', () => caixa.classList.add('sem-foto'), { once: true });
    foto.src = `/api/perfil/foto?v=${encodeURIComponent(perfil.atualizado_em)}`;
  }

  /** "Grupo: item, item" por linha → cards de habilidades. */
  function mostrarHabilidades(texto) {
    const grupos = texto.split('\n').map((linha) => linha.trim()).filter(Boolean).map((linha) => {
      const [titulo, ...resto] = linha.split(':');
      const itens = resto.join(':').split(',').map((i) => i.trim()).filter(Boolean);
      return { titulo: titulo.trim(), itens };
    });
    if (!grupos.length) return;
    document.getElementById('perfil-habilidades').replaceChildren(...grupos.map((g) =>
      el('div', { classe: 'col-sm-6 col-lg-3' }, [
        el('div', { classe: 'card h-100' }, [
          el('div', { classe: 'card-body d-flex flex-wrap gap-1 align-content-start' }, [
            el('h3', { classe: 'h5 w-100', texto: g.titulo }),
            ...g.itens.map((i) => el('span', { classe: 'badge text-bg-secondary', texto: i }))
          ])
        ])
      ])));
  }

  async function carregarPerfil() {
    try {
      const perfil = await Api.requisitar('/api/perfil');
      document.title = `${perfil.nome} — Portfólio`;
      definirTexto('perfil-nome', perfil.nome);
      definirTexto('perfil-cargo', perfil.cargo);
      definirTexto('perfil-resumo', perfil.resumo);
      definirTexto('perfil-formacao', perfil.formacao);
      definirTexto('perfil-atuacao', perfil.atuacao);
      definirTexto('perfil-idiomas', perfil.idiomas);
      definirTexto('perfil-rodape', `© ${new Date().getFullYear()} ${perfil.nome}`);
      definirTexto('foto-iniciais', iniciais(perfil.nome));

      const paragrafos = perfil.sobre.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
      document.getElementById('perfil-sobre').replaceChildren(...paragrafos.map((p) => el('p', { texto: p })));

      mostrarHabilidades(perfil.habilidades);
      definirLink('contato-email', perfil.email ? `mailto:${perfil.email}` : '', perfil.email);
      definirLink('contato-linkedin', perfil.linkedin);
      definirLink('contato-github', perfil.github);
      mostrarFoto(perfil);
    } catch {
      // Sem a API, o site mostra o texto que já está no HTML
    }
  }

  void carregarPerfil();
  void carregarCategorias();
  void carregar();
})();
