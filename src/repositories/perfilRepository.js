const db = require('../database/db');

const CAMPOS_TEXTO = ['nome', 'cargo', 'resumo', 'sobre', 'formacao', 'atuacao', 'idiomas', 'habilidades', 'email', 'linkedin', 'github'];
const SELECAO = `${CAMPOS_TEXTO.join(', ')}, (foto IS NOT NULL) AS tem_foto, atualizado_em`;

async function buscar() {
  const { rows } = await db.query(`SELECT ${SELECAO} FROM perfil WHERE id = 1`);
  return rows[0] || null;
}

async function atualizar(perfil) {
  const sets = CAMPOS_TEXTO.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const { rows } = await db.query(
    `UPDATE perfil SET ${sets}, atualizado_em = NOW() WHERE id = 1 RETURNING ${SELECAO}`,
    CAMPOS_TEXTO.map((c) => perfil[c])
  );
  return rows[0] || null;
}

async function buscarFoto() {
  const { rows } = await db.query('SELECT foto, foto_tipo FROM perfil WHERE id = 1 AND foto IS NOT NULL');
  return rows[0] || null;
}

async function salvarFoto(bytes, tipo) {
  const { rowCount } = await db.query(
    'UPDATE perfil SET foto = $1, foto_tipo = $2, atualizado_em = NOW() WHERE id = 1',
    [bytes, tipo]
  );
  return rowCount > 0;
}

async function removerFoto() {
  await db.query('UPDATE perfil SET foto = NULL, foto_tipo = NULL, atualizado_em = NOW() WHERE id = 1');
}

module.exports = { buscar, atualizar, buscarFoto, salvarFoto, removerFoto, CAMPOS_TEXTO };
