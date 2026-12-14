const db = require('../database/db');

// Lista branca de colunas para ordenação (evita SQL injection no ORDER BY)
const COLUNAS_ORDENACAO = {
  titulo: 'titulo',
  ano: 'ano',
  categoria: 'categoria',
  criado: 'criado_em',
  atualizado: 'atualizado_em'
};

const CAMPOS = 'id, titulo, descricao, tecnologias, categoria, ano, destaque, link_repo, link_demo, criado_em, atualizado_em';

function montarFiltros(filtros) {
  const condicoes = [];
  const parametros = [];

  const adicionar = (sql, valor) => {
    parametros.push(valor);
    condicoes.push(sql.replaceAll('?', `$${parametros.length}`));
  };

  if (filtros.busca) {
    adicionar('(titulo ILIKE ? OR descricao ILIKE ?)', `%${filtros.busca}%`);
  }
  if (filtros.categoria) {
    adicionar('categoria = ?', filtros.categoria);
  }
  if (filtros.tecnologia) {
    adicionar('tecnologias ILIKE ?', `%${filtros.tecnologia}%`);
  }
  if (filtros.ano) {
    adicionar('ano = ?', filtros.ano);
  }
  if (typeof filtros.destaque === 'boolean') {
    adicionar('destaque = ?', filtros.destaque);
  }

  const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';
  return { where, parametros };
}

async function listar(opcoes) {
  const { pagina, limite, ordenarPor, ordem } = opcoes;
  const { where, parametros } = montarFiltros(opcoes);

  const coluna = COLUNAS_ORDENACAO[ordenarPor] || 'criado_em';
  const direcao = ordem === 'asc' ? 'ASC' : 'DESC';
  const offset = (pagina - 1) * limite;

  const totalResult = await db.query(`SELECT COUNT(*) AS total FROM projetos ${where}`, parametros);
  const total = Number(totalResult.rows[0].total);

  const n = parametros.length;
  const dadosResult = await db.query(
    `SELECT ${CAMPOS} FROM projetos ${where}
     ORDER BY ${coluna} ${direcao}, id ${direcao}
     LIMIT $${n + 1} OFFSET $${n + 2}`,
    [...parametros, limite, offset]
  );

  return {
    dados: dadosResult.rows,
    paginacao: {
      pagina,
      limite,
      total,
      totalPaginas: Math.max(1, Math.ceil(total / limite))
    }
  };
}

async function buscarPorId(id) {
  const { rows } = await db.query(`SELECT ${CAMPOS} FROM projetos WHERE id = $1`, [id]);
  return rows[0] || null;
}

async function listarCategorias() {
  const { rows } = await db.query('SELECT DISTINCT categoria FROM projetos ORDER BY categoria');
  return rows.map((r) => r.categoria);
}

function valores(p) {
  return [p.titulo, p.descricao, p.tecnologias, p.categoria, p.ano, p.destaque, p.link_repo, p.link_demo];
}

async function criar(projeto) {
  const { rows } = await db.query(
    `INSERT INTO projetos (titulo, descricao, tecnologias, categoria, ano, destaque, link_repo, link_demo)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${CAMPOS}`,
    valores(projeto)
  );
  return rows[0];
}

async function atualizar(id, projeto) {
  const { rows } = await db.query(
    `UPDATE projetos
     SET titulo = $1, descricao = $2, tecnologias = $3, categoria = $4, ano = $5,
         destaque = $6, link_repo = $7, link_demo = $8, atualizado_em = NOW()
     WHERE id = $9
     RETURNING ${CAMPOS}`,
    [...valores(projeto), id]
  );
  return rows[0] || null;
}

async function excluir(id) {
  const resultado = await db.query('DELETE FROM projetos WHERE id = $1', [id]);
  return resultado.rowCount > 0;
}

module.exports = {
  listar,
  buscarPorId,
  listarCategorias,
  criar,
  atualizar,
  excluir,
  COLUNAS_ORDENACAO
};
