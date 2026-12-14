const express = require('express');
const repositorio = require('../repositories/projetoRepository');
const { normalizarConsulta, validarProjeto } = require('../validators/projetoValidator');
const { exigirAdmin } = require('../middlewares/auth');

const router = express.Router();

function lerId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ erro: 'ID inválido' });
    return null;
  }
  return id;
}

// Consulta com paginação, filtros e ordenação (DBE2)
// GET /api/projetos?pagina=1&limite=6&busca=react&categoria=Web&ano=2026&destaque=true&ordenarPor=ano&ordem=desc
router.get('/', async (req, res, next) => {
  try {
    res.json(await repositorio.listar(normalizarConsulta(req.query)));
  } catch (erro) {
    next(erro);
  }
});

router.get('/categorias', async (req, res, next) => {
  try {
    res.json(await repositorio.listarCategorias());
  } catch (erro) {
    next(erro);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = lerId(req, res);
    if (id === null) return;
    const projeto = await repositorio.buscarPorId(id);
    if (!projeto) {
      res.status(404).json({ erro: 'Projeto não encontrado' });
      return;
    }
    res.json(projeto);
  } catch (erro) {
    next(erro);
  }
});

// Inclusão (BD2)
router.post('/', exigirAdmin, async (req, res, next) => {
  try {
    const { erros, projeto } = validarProjeto(req.body);
    if (erros.length) {
      res.status(400).json({ erros });
      return;
    }
    res.status(201).json(await repositorio.criar(projeto));
  } catch (erro) {
    next(erro);
  }
});

// Alteração (BD2)
router.put('/:id', exigirAdmin, async (req, res, next) => {
  try {
    const id = lerId(req, res);
    if (id === null) return;
    const { erros, projeto } = validarProjeto(req.body);
    if (erros.length) {
      res.status(400).json({ erros });
      return;
    }
    const atualizado = await repositorio.atualizar(id, projeto);
    if (!atualizado) {
      res.status(404).json({ erro: 'Projeto não encontrado' });
      return;
    }
    res.json(atualizado);
  } catch (erro) {
    next(erro);
  }
});

// Exclusão (BD2)
router.delete('/:id', exigirAdmin, async (req, res, next) => {
  try {
    const id = lerId(req, res);
    if (id === null) return;
    const excluiu = await repositorio.excluir(id);
    if (!excluiu) {
      res.status(404).json({ erro: 'Projeto não encontrado' });
      return;
    }
    res.status(204).end();
  } catch (erro) {
    next(erro);
  }
});

module.exports = router;
