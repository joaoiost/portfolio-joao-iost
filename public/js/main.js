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
        carregar();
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
    carregar();
  };

  form.addEventListener('input', debounce(recarregarDoInicio));
  form.addEventListener('change', recarregarDoInicio);
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('reset', () => setTimeout(recarregarDoInicio, 0));

  // Sem public/img/foto.jpg, mostra as iniciais no lugar da foto
  const foto = document.getElementById('foto');
  const semFoto = () => document.getElementById('foto-perfil').classList.add('sem-foto');
  if (foto.complete && foto.naturalWidth === 0) semFoto();
  else foto.addEventListener('error', semFoto);

  carregarCategorias();
  carregar();
})();
