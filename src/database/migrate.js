const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');

function lerSql(nome) {
  return fs.readFileSync(path.join(__dirname, nome), 'utf8');
}

async function tabelaExiste(tabela) {
  const { rows } = await db.query(
    'SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_name = $1',
    [tabela]
  );
  return Number(rows[0].total) > 0;
}

/** Cria cada tabela e insere os dados iniciais só na primeira execução. */
async function migrar() {
  if (!(await tabelaExiste('projetos'))) {
    await db.query(lerSql('schema.sql'));
    await db.query(lerSql('seed.sql'));
  }
  if (!(await tabelaExiste('perfil'))) {
    await db.query(lerSql('perfil.sql'));
    await db.query(lerSql('perfil-seed.sql'));
  }
}

module.exports = { migrar };
