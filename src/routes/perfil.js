const express = require('express');
const repositorio = require('../repositories/perfilRepository');
const { validarPerfil, tipoImagem } = require('../validators/perfilValidator');
const { exigirAdmin } = require('../middlewares/auth');

const router = express.Router();

// Conteúdo do site (nome, textos, habilidades, contatos)
router.get('/', async (req, res, next) => {
  try {
    const perfil = await repositorio.buscar();
    if (!perfil) {
      res.status(404).json({ erro: 'Perfil não encontrado' });
      return;
    }
    res.json(perfil);
  } catch (erro) {
    next(erro);
  }
});

router.put('/', exigirAdmin, async (req, res, next) => {
  try {
    const { erros, perfil } = validarPerfil(req.body);
    if (erros.length) {
      res.status(400).json({ erros });
      return;
    }
    res.json(await repositorio.atualizar(perfil));
  } catch (erro) {
    next(erro);
  }
});

// Foto de perfil, guardada no banco (a Vercel não tem disco permanente)
router.get('/foto', async (req, res, next) => {
  try {
    const foto = await repositorio.buscarFoto();
    if (!foto) {
      res.status(404).json({ erro: 'Sem foto' });
      return;
    }
    res.set('Cache-Control', 'public, max-age=300');
    res.type(foto.foto_tipo).send(foto.foto);
  } catch (erro) {
    next(erro);
  }
});

router.put(
  '/foto',
  exigirAdmin,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '2mb' }),
  async (req, res, next) => {
    try {
      const tipo = tipoImagem(req.body);
      if (!tipo) {
        res.status(400).json({ erro: 'Envie uma imagem JPG, PNG ou WebP' });
        return;
      }
      await repositorio.salvarFoto(req.body, tipo);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  }
);

router.delete('/foto', exigirAdmin, async (req, res, next) => {
  try {
    await repositorio.removerFoto();
    res.status(204).end();
  } catch (erro) {
    next(erro);
  }
});

module.exports = router;
