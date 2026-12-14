const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');

function lerSql(nome) {
  return fs.readFileSync(path.join(__dirname, nome), 'utf8');
}

async function tabelaExiste() {
  const { rows } = await db.query(
    "SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_name = 'projetos'"
  );
  return Number(rows[0].total) > 0;
}

/** Cria a tabela e insere os dados iniciais só na primeira execução. */
async function migrar() {
  if (await tabelaExiste()) return;
  await db.query(lerSql('schema.sql'));
  await db.query(lerSql('seed.sql'));
}

module.exports = { migrar };
