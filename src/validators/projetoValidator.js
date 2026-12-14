const { COLUNAS_ORDENACAO } = require('../repositories/projetoRepository');

const LIMITE_PADRAO = 6;
const LIMITE_MAXIMO = 50;

function inteiroPositivo(valor, padrao) {
  const n = Number.parseInt(valor, 10);
  return Number.isInteger(n) && n > 0 ? n : padrao;
}

function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function urlValida(valor) {
  try {
    const url = new URL(valor);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Normaliza os parâmetros de consulta (paginação, filtros e ordenação). */
function normalizarConsulta(query = {}) {
  const ordenarPor = Object.hasOwn(COLUNAS_ORDENACAO, query.ordenarPor) ? query.ordenarPor : 'criado';
  const ordem = query.ordem === 'asc' ? 'asc' : 'desc';

  let destaque;
  if (query.destaque === 'true') destaque = true;
  if (query.destaque === 'false') destaque = false;

  const ano = Number.parseInt(query.ano, 10);

  return {
    pagina: inteiroPositivo(query.pagina, 1),
    limite: Math.min(inteiroPositivo(query.limite, LIMITE_PADRAO), LIMITE_MAXIMO),
    busca: texto(query.busca).slice(0, 100),
    categoria: texto(query.categoria).slice(0, 40),
    tecnologia: texto(query.tecnologia).slice(0, 40),
    ano: Number.isInteger(ano) ? ano : undefined,
    destaque,
    ordenarPor,
    ordem
  };
}

function validarCampoTexto(erros, nome, valor, max) {
  if (!valor) erros.push(`O campo "${nome}" é obrigatório`);
  else if (valor.length > max) erros.push(`O campo "${nome}" deve ter no máximo ${max} caracteres`);
}

function validarLink(erros, nome, valor) {
  if (valor && (valor.length > 255 || !urlValida(valor))) {
    erros.push(`O campo "${nome}" deve ser uma URL http(s) válida`);
  }
}

/** Valida o corpo de inclusão/alteração. Retorna { erros, projeto }. */
function validarProjeto(body = {}) {
  const erros = [];
  const projeto = {
    titulo: texto(body.titulo),
    descricao: texto(body.descricao),
    tecnologias: texto(body.tecnologias),
    categoria: texto(body.categoria),
    ano: Number(body.ano),
    destaque: body.destaque === true || body.destaque === 'true',
    link_repo: texto(body.link_repo) || null,
    link_demo: texto(body.link_demo) || null
  };

  validarCampoTexto(erros, 'titulo', projeto.titulo, 120);
  validarCampoTexto(erros, 'descricao', projeto.descricao, 1000);
  validarCampoTexto(erros, 'tecnologias', projeto.tecnologias, 255);
  validarCampoTexto(erros, 'categoria', projeto.categoria, 40);

  if (!Number.isInteger(projeto.ano) || projeto.ano < 2000 || projeto.ano > 2100) {
    erros.push('O campo "ano" deve ser um número entre 2000 e 2100');
  }

  validarLink(erros, 'link_repo', projeto.link_repo);
  validarLink(erros, 'link_demo', projeto.link_demo);

  return { erros, projeto };
}

module.exports = { normalizarConsulta, validarProjeto, LIMITE_MAXIMO };
