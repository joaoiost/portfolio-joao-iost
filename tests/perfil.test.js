const request = require('supertest');
const { newDb } = require('pg-mem');
const db = require('../src/database/db');
const { migrar } = require('../src/database/migrate');
const app = require('../src/app');

const CHAVE = 'chave-de-teste';
const admin = { 'x-admin-key': CHAVE };

// Menor JPEG/PNG válidos o bastante para a checagem de assinatura
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(60, 1)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(60, 2)]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(60, 3)]);

const perfilValido = {
  nome: 'Fulano Teste',
  cargo: 'Dev',
  resumo: 'Resumo curto',
  sobre: 'Parágrafo um.\n\nParágrafo dois.',
  formacao: 'SI',
  atuacao: 'Restaurante',
  idiomas: 'Português',
  habilidades: 'Front-end: HTML, CSS',
  email: 'fulano@exemplo.com',
  linkedin: 'https://linkedin.com/in/fulano',
  github: ''
};

beforeEach(async () => {
  process.env.ADMIN_KEY = CHAVE;
  const { Pool } = newDb().adapters.createPg();
  db.setPool(new Pool());
  await migrar();
});

describe('Perfil: conteúdo editável do site', () => {
  test('retorna o conteúdo inicial', async () => {
    const res = await request(app).get('/api/perfil');
    expect(res.status).toBe(200);
    expect(res.body.nome).toBe('João Iost');
    expect(res.body.tem_foto).toBe(false);
    expect(res.body.habilidades).toContain('Front-end:');
  });

  test('altera o conteúdo com a chave', async () => {
    const res = await request(app).put('/api/perfil').set(admin).send(perfilValido);
    expect(res.status).toBe(200);
    expect(res.body.nome).toBe('Fulano Teste');
    expect(res.body.github).toBeNull();
    expect((await request(app).get('/api/perfil')).body.atuacao).toBe('Restaurante');
  });

  test('rejeita conteúdo inválido', async () => {
    const res = await request(app).put('/api/perfil').set(admin)
      .send({ ...perfilValido, nome: '', email: 'sem-arroba', linkedin: 'javascript:alert(1)', sobre: 'x'.repeat(2001) });
    expect(res.status).toBe(400);
    expect(res.body.erros).toHaveLength(4);
  });

  test.each(['a@b', '@dominio.com', 'a@.com', 'a@dominio.', 'a b@c.com', 'a@b@c.com'])(
    'rejeita e-mail inválido %s', async (email) => {
      const res = await request(app).put('/api/perfil').set(admin).send({ ...perfilValido, email });
      expect(res.status).toBe(400);
    }
  );

  test('bloqueia alteração sem chave', async () => {
    expect((await request(app).put('/api/perfil').send(perfilValido)).status).toBe(401);
    expect((await request(app).put('/api/perfil/foto').set('Content-Type', 'image/jpeg').send(JPEG)).status).toBe(401);
    expect((await request(app).delete('/api/perfil/foto')).status).toBe(401);
  });

  test('migração não sobrescreve o perfil editado', async () => {
    await request(app).put('/api/perfil').set(admin).send(perfilValido);
    await migrar();
    expect((await request(app).get('/api/perfil')).body.nome).toBe('Fulano Teste');
  });
});

describe('Perfil: foto', () => {
  test('sem foto retorna 404', async () => {
    expect((await request(app).get('/api/perfil/foto')).status).toBe(404);
  });

  test.each([['JPEG', JPEG, 'image/jpeg'], ['PNG', PNG, 'image/png'], ['WebP', WEBP, 'image/webp']])(
    'envia, lê e remove foto %s', async (_nome, bytes, tipo) => {
      const envio = await request(app).put('/api/perfil/foto').set(admin).set('Content-Type', tipo).send(bytes);
      expect(envio.status).toBe(204);
      expect((await request(app).get('/api/perfil')).body.tem_foto).toBe(true);

      const foto = await request(app).get('/api/perfil/foto').buffer(true).parse((r, cb) => {
        const partes = [];
        r.on('data', (p) => partes.push(p));
        r.on('end', () => cb(null, Buffer.concat(partes)));
      });
      expect(foto.status).toBe(200);
      expect(foto.headers['content-type']).toContain(tipo);
      expect(foto.headers['cache-control']).toBe('no-cache');
      const versionada = await request(app).get('/api/perfil/foto?v=1');
      expect(versionada.headers['cache-control']).toContain('immutable');
      // O pg-mem não preserva bytes fora de ASCII em BYTEA, então aqui só conferimos que a foto voltou.
      // O conteúdo byte a byte é conferido no PostgreSQL real (Neon).
      expect(foto.body.length).toBeGreaterThan(0);

      expect((await request(app).delete('/api/perfil/foto').set(admin)).status).toBe(204);
      expect((await request(app).get('/api/perfil/foto')).status).toBe(404);
    }
  );

  test('rejeita arquivo que não é imagem', async () => {
    const res = await request(app).put('/api/perfil/foto').set(admin)
      .set('Content-Type', 'image/jpeg').send(Buffer.from('<script>alert(1)</script> nao sou imagem'));
    expect(res.status).toBe(400);
  });

  test('rejeita corpo vazio ou de outro tipo', async () => {
    const res = await request(app).put('/api/perfil/foto').set(admin).send({ foto: 'x' });
    expect(res.status).toBe(400);
  });

  test('rejeita imagem acima de 2 MB', async () => {
    const grande = Buffer.concat([JPEG, Buffer.alloc(2 * 1024 * 1024 + 10)]);
    const res = await request(app).put('/api/perfil/foto').set(admin).set('Content-Type', 'image/jpeg').send(grande);
    expect(res.status).toBe(413);
  });

  test('erro de banco retorna 500 sem detalhes', async () => {
    db.setPool({ query: () => Promise.reject(new Error('falha')) });
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect((await request(app).get('/api/perfil')).status).toBe(500);
    expect((await request(app).get('/api/perfil/foto')).status).toBe(500);
    expect((await request(app).put('/api/perfil').set(admin).send(perfilValido)).status).toBe(500);
    expect((await request(app).put('/api/perfil/foto').set(admin).set('Content-Type', 'image/png').send(PNG)).status).toBe(500);
    expect((await request(app).delete('/api/perfil/foto').set(admin)).status).toBe(500);
  });

  test('perfil inexistente retorna 404', async () => {
    db.setPool({ query: () => Promise.resolve({ rows: [], rowCount: 0 }) });
    expect((await request(app).get('/api/perfil')).status).toBe(404);
  });
});
