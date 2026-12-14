'use strict';

/* Funções compartilhadas entre o site e a área administrativa. */
const Api = {
  async requisitar(url, opcoes = {}) {
    const resposta = await fetch(url, opcoes);
    if (resposta.status === 204) return null;
    const corpo = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
      const mensagem = corpo.erros ? corpo.erros.join('; ') : corpo.erro || 'Erro na requisição';
      throw new Error(mensagem);
    }
    return corpo;
  },

  listarProjetos(parametros) {
    const query = new URLSearchParams();
    Object.entries(parametros).forEach(([chave, valor]) => {
      if (valor !== '' && valor !== undefined && valor !== null) query.set(chave, valor);
    });
    return this.requisitar(`/api/projetos?${query.toString()}`);
  },

  listarCategorias() {
    return this.requisitar('/api/projetos/categorias');
  }
};

/** Cria um elemento com texto seguro (sem innerHTML, evita XSS). */
function el(tag, props = {}, filhos = []) {
  const elemento = document.createElement(tag);
  Object.entries(props).forEach(([chave, valor]) => {
    if (chave === 'texto') elemento.textContent = valor;
    else if (chave === 'classe') elemento.className = valor;
    else elemento.setAttribute(chave, valor);
  });
  filhos.forEach((filho) => filho && elemento.appendChild(filho));
  return elemento;
}

/** Desenha os botões de paginação e chama aoMudar(pagina) no clique. */
function renderizarPaginacao(container, paginacao, aoMudar) {
  container.replaceChildren();
  const { pagina, totalPaginas } = paginacao;
  if (totalPaginas <= 1) return;

  const ul = el('ul', { classe: 'pagination justify-content-center' });
  const item = (rotulo, destino, desabilitado, atual) => {
    let classe = 'page-item';
    if (desabilitado) classe += ' disabled';
    if (atual) classe += ' active';
    const b = el('button', { type: 'button', texto: rotulo, classe: 'page-link' });
    if (desabilitado) b.disabled = true;
    if (atual) b.setAttribute('aria-current', 'page');
    b.addEventListener('click', () => aoMudar(destino));
    return el('li', { classe }, [b]);
  };

  ul.appendChild(item('‹', pagina - 1, pagina === 1, false));
  for (let p = 1; p <= totalPaginas; p++) {
    ul.appendChild(item(String(p), p, false, p === pagina));
  }
  ul.appendChild(item('›', pagina + 1, pagina === totalPaginas, false));
  container.appendChild(ul);
}

function debounce(fn, espera = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), espera);
  };
}
