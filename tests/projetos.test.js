const request = require('supertest');
const { newDb } = require('pg-mem');
const db = require('../src/database/db');
const { migrar } = require('../src/database/migrate');
const app = require('../src/app');

const CHAVE = 'chave-de-teste';
const admin = { 'x-admin-key': CHAVE };

const novoProjeto = {
  titulo: 'Projeto Teste',
  descricao: 'Descrição do projeto de teste',
  tecnologias: 'Node.js, Jest',
  categoria: 'Testes',
  ano: 2026,
  destaque: true,
  link_repo: 'https://github.com/joaoiost/teste',
  link_demo: ''
};

beforeEach(async () => {
  process.env.ADMIN_KEY = CHAVE;
  const memoria = newDb();
  const { Pool } = memoria.adapters.createPg();
  db.setPool(new Pool());
  await migrar();
});

describe('Consulta (DBE2): paginação, filtros e ordenação', () => {
  test('lista com paginação padrão', async () => {
    const res = await request(app).get('/api/projetos?limite=2');
    expect(res.status).toBe(200);
    expect(res.body.dados).toHaveLength(2);
    expect(res.body.paginacao).toEqual({ pagina: 1, limite: 2, total: 3, totalPaginas: 2 });
  });

  test('segunda página traz o restante', async () => {
    const res = await request(app).get('/api/projetos?pagina=2&limite=2');
    expect(res.body.dados).toHaveLength(1);
  });

  test('limita o tamanho máximo da página', async () => {
    const res = await request(app).get('/api/projetos?limite=9999');
    expect(res.body.paginacao.limite).toBe(50);
  });

  test('filtra por busca textual', async () => {
    const res = await request(app).get('/api/projetos?busca=adoção');
    expect(res.body.dados.map((p) => p.titulo)).toEqual(['GuardPets']);
  });

  test('filtra por categoria, tecnologia, ano e destaque', async () => {
    const res = await request(app).get('/api/projetos?categoria=Web&tecnologia=react&ano=2026&destaque=true');
    expect(res.body.paginacao.total).toBe(2);
  });

  test('filtra por não destaque', async () => {
    const res = await request(app).get('/api/projetos?destaque=false&limite=50');
    expect(res.body.dados.every((p) => p.destaque === false)).toBe(true);
  });

  test('ordena por título ascendente', async () => {
    const res = await request(app).get('/api/projetos?ordenarPor=titulo&ordem=asc&limite=50');
    const titulos = res.body.dados.map((p) => p.titulo);
    expect(titulos).toEqual([...titulos].sort((a, b) => a.localeCompare(b)));
  });

  test('ignora coluna de ordenação fora da lista branca', async () => {
    const res = await request(app).get('/api/projetos?ordenarPor=id;DROP TABLE projetos');
    expect(res.status).toBe(200);
    const depois = await request(app).get('/api/projetos');
    expect(depois.body.paginacao.total).toBe(3);
  });

  test('lista categorias distintas', async () => {
    const res = await request(app).get('/api/projetos/categorias');
    expect(res.body).toContain('Web');
  });

  test('busca por id e 404 quando não existe', async () => {
    expect((await request(app).get('/api/projetos/1')).status).toBe(200);
    expect((await request(app).get('/api/projetos/999')).status).toBe(404);
    expect((await request(app).get('/api/projetos/abc')).status).toBe(400);
  });
});

describe('Manutenção (BD2): inclusão, alteração e exclusão', () => {
  test('inclui projeto', async () => {
    const res = await request(app).post('/api/projetos').set(admin).send(novoProjeto);
    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.link_demo).toBeNull();
  });

  test('rejeita inclusão inválida', async () => {
    const res = await request(app).post('/api/projetos').set(admin)
      .send({ ...novoProjeto, titulo: '', ano: 1500, link_repo: 'javascript:alert(1)' });
    expect(res.status).toBe(400);
    expect(res.body.erros).toHaveLength(3);
  });

  test('altera projeto', async () => {
    const res = await request(app).put('/api/projetos/1').set(admin).send({ ...novoProjeto, titulo: 'Alterado' });
    expect(res.status).toBe(200);
    expect(res.body.titulo).toBe('Alterado');
  });

  test('alteração de projeto inexistente retorna 404', async () => {
    const res = await request(app).put('/api/projetos/999').set(admin).send(novoProjeto);
    expect(res.status).toBe(404);
  });

  test('alteração inválida retorna 400', async () => {
    const res = await request(app).put('/api/projetos/1').set(admin).send({});
    expect(res.status).toBe(400);
  });

  test('excluir tudo não traz os exemplos de volta', async () => {
    for (const id of [1, 2, 3]) await request(app).delete(`/api/projetos/${id}`).set(admin);
    await migrar();
    expect((await request(app).get('/api/projetos')).body.paginacao.total).toBe(0);
  });

  test('exclui projeto', async () => {
    expect((await request(app).delete('/api/projetos/1').set(admin)).status).toBe(204);
    expect((await request(app).get('/api/projetos/1')).status).toBe(404);
    expect((await request(app).delete('/api/projetos/1').set(admin)).status).toBe(404);
  });
});

describe('Segurança e erros', () => {
  test('bloqueia escrita sem chave', async () => {
    expect((await request(app).post('/api/projetos').send(novoProjeto)).status).toBe(401);
    expect((await request(app).delete('/api/projetos/1').set('x-admin-key', 'errada')).status).toBe(401);
  });

  test('desabilita escrita sem ADMIN_KEY configurada', async () => {
    delete process.env.ADMIN_KEY;
    expect((await request(app).delete('/api/projetos/1').set(admin)).status).toBe(503);
  });

  test('JSON inválido retorna 400', async () => {
    const res = await request(app).post('/api/projetos').set(admin)
      .set('Content-Type', 'application/json').send('{invalido');
    expect(res.status).toBe(400);
  });

  test('JSON inválido detectado pela Vercel também retorna 400', async () => {
    const express = require('express');
    const simulada = express();
    simulada.use((req, res, next) => next(Object.assign(new Error('Invalid JSON'), { statusCode: 400 })));
    simulada.use(app);
    // Reaproveita o tratador de erros do app montando-o depois do erro simulado
    const tratador = app._router.stack.at(-1).handle;
    simulada.use(tratador);
    const res = await request(simulada).post('/api/projetos');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ erro: 'JSON inválido' });
  });

  test('erro de banco retorna 500 sem detalhes', async () => {
    db.setPool({ query: () => Promise.reject(new Error('falha')) });
    jest.spyOn(console, 'error').mockImplementation(() => {});
    for (const rota of ['/api/projetos', '/api/projetos/categorias', '/api/projetos/1']) {
      const res = await request(app).get(rota);
      expect(res.status).toBe(500);
      expect(res.body).toEqual({ erro: 'Erro interno do servidor' });
    }
    for (const metodo of ['post', 'put', 'delete']) {
      const url = metodo === 'post' ? '/api/projetos' : '/api/projetos/1';
      expect((await request(app)[metodo](url).set(admin).send(novoProjeto)).status).toBe(500);
    }
  });

  test('rota inexistente da API retorna 404 e health ok', async () => {
    expect((await request(app).get('/api/nada')).status).toBe(404);
    expect((await request(app).get('/api/health')).body).toEqual({ status: 'ok' });
  });

  test('getPool exige DATABASE_URL', () => {
    db.setPool(null);
    const original = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    expect(() => db.getPool()).toThrow('DATABASE_URL');
    process.env.DATABASE_URL = 'postgres://u:p@localhost:5432/x';
    expect(db.getPool()).toBeDefined();
    if (original === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = original;
  });
});
