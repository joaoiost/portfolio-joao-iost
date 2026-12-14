const crypto = require('node:crypto');

function chavesIguais(a, b) {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/** Protege as rotas de escrita (inclusão, alteração e exclusão) com a chave de administrador. */
function exigirAdmin(req, res, next) {
  const chaveConfigurada = process.env.ADMIN_KEY;
  if (!chaveConfigurada) {
    return res.status(503).json({ erro: 'Administração desabilitada: ADMIN_KEY não configurada' });
  }
  const chaveRecebida = req.get('x-admin-key') || '';
  if (!chavesIguais(chaveRecebida, chaveConfigurada)) {
    return res.status(401).json({ erro: 'Chave de administrador inválida' });
  }
  return next();
}

module.exports = { exigirAdmin };
