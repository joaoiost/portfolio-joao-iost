// Entrada da API na Vercel (função serverless).
// O Express trata as rotas /api/*; as páginas de public/ são servidas como arquivos estáticos.
const app = require('../src/app');
const { migrar } = require('../src/database/migrate');

let preparacao = null;

module.exports = async (req, res) => {
  try {
    preparacao = preparacao || migrar();
    await preparacao;
  } catch (erro) {
    preparacao = null;
    console.error('Falha ao preparar o banco:', erro.message);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ erro: 'Banco de dados indisponível' }));
    return;
  }
  app(req, res);
};
