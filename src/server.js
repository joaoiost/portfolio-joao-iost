require('dotenv').config();
const app = require('./app');
const { migrar } = require('./database/migrate');

const PORTA = process.env.PORT || 3000;

migrar()
  .then(() => {
    app.listen(PORTA, () => console.log(`Servidor rodando em http://localhost:${PORTA}`));
  })
  .catch((erro) => {
    console.error('Falha ao preparar o banco de dados:', erro.message);
    process.exit(1);
  });
