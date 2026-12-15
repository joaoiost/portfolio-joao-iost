const { urlValida, texto } = require('./comum');

const LIMITES = {
  nome: 80,
  cargo: 120,
  resumo: 400,
  sobre: 2000,
  formacao: 200,
  atuacao: 200,
  idiomas: 200,
  habilidades: 1000
};
const OBRIGATORIOS = ['nome', 'resumo', 'sobre'];

/** usuario@dominio.tld, sem espaços. Sem regex para não ter custo de backtracking. */
function emailValido(valor) {
  if (/\s/.test(valor)) return false;
  const partes = valor.split('@');
  if (partes.length !== 2) return false;
  const [usuario, dominio] = partes;
  const ponto = dominio.lastIndexOf('.');
  return usuario.length > 0 && ponto > 0 && ponto < dominio.length - 1;
}

/** Valida o corpo de alteração do perfil. Retorna { erros, perfil }. */
function validarPerfil(body = {}) {
  const erros = [];
  const perfil = {};

  Object.entries(LIMITES).forEach(([campo, max]) => {
    perfil[campo] = texto(body[campo]);
    if (OBRIGATORIOS.includes(campo) && !perfil[campo]) {
      erros.push(`O campo "${campo}" é obrigatório`);
    } else if (perfil[campo].length > max) {
      erros.push(`O campo "${campo}" deve ter no máximo ${max} caracteres`);
    }
  });

  perfil.email = texto(body.email) || null;
  if (perfil.email && (perfil.email.length > 120 || !emailValido(perfil.email))) {
    erros.push('O campo "email" deve ser um e-mail válido');
  }

  ['linkedin', 'github'].forEach((campo) => {
    perfil[campo] = texto(body[campo]) || null;
    if (perfil[campo] && (perfil[campo].length > 255 || !urlValida(perfil[campo]))) {
      erros.push(`O campo "${campo}" deve ser uma URL http(s) válida`);
    }
  });

  return { erros, perfil };
}

/** Descobre o tipo da imagem pelos primeiros bytes (não confia no cabeçalho enviado). */
function tipoImagem(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

module.exports = { validarPerfil, tipoImagem };
