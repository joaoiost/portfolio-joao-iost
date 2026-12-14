const { Pool } = require('pg');

let pool = null;

function getPool() {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('Variável DATABASE_URL não configurada');
    }
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  }
  return pool;
}

/** Permite trocar o pool (usado nos testes com banco em memória). */
function setPool(novoPool) {
  pool = novoPool;
}

function query(texto, parametros = []) {
  return getPool().query(texto, parametros);
}

module.exports = { query, setPool, getPool };
