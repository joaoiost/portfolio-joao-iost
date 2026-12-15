const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const projetosRouter = require('./routes/projetos');
const perfilRouter = require('./routes/perfil');

const app = express();

app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // Libera só o CDN do Bootstrap além do próprio site
        scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", 'https://cdn.jsdelivr.net'],
        imgSrc: ["'self'", 'data:']
      }
    }
  })
);
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/projetos', projetosRouter);
app.use('/api/perfil', perfilRouter);

app.use('/api', (req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' });
});

// Tratamento centralizado de erros: não expõe detalhes internos ao cliente
// eslint-disable-next-line no-unused-vars
app.use((erro, req, res, next) => {
  // Na Vercel, o JSON inválido é detectado pela própria plataforma (statusCode 400, "Invalid JSON")
  const jsonVercel = erro.statusCode === 400 && /json/i.test(erro.message);
  if (erro.type === 'entity.parse.failed' || jsonVercel) {
    res.status(400).json({ erro: 'JSON inválido' });
    return;
  }
  if (erro.type === 'entity.too.large') {
    res.status(413).json({ erro: 'Arquivo grande demais' });
    return;
  }
  console.error(erro);
  res.status(500).json({ erro: 'Erro interno do servidor' });
});

module.exports = app;
