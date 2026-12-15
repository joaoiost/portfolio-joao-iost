function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function urlValida(valor) {
  try {
    const url = new URL(valor);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

module.exports = { texto, urlValida };
