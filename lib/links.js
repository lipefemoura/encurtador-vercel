import { banco, chave } from './banco.js';

// Configurações que mudam por ambiente vêm de variáveis de ambiente.
const numero = (valor, padrao) => {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : padrao;
};
export const DIAS_VALIDADE = numero(process.env.DIAS_VALIDADE, 30);
export const LIMITE_POR_HORA = numero(process.env.LIMITE_POR_HORA, 20);

export const CODIGO_VALIDO = /^[a-z0-9_-]{3,32}$/;

// Caminhos que já são usados pelo próprio site e não podem virar link.
const RESERVADOS = new Set(['api', 'info', 'assets', 'novo', '404', 'index', 'favicon', 'robots']);

// Sem letras e números que se confundem (l, 1, o, 0).
const ALFABETO = 'abcdefghijkmnpqrstuvwxyz23456789';

export function gerarCodigo(tamanho = 6) {
  const bytes = crypto.getRandomValues(new Uint8Array(tamanho));
  return Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join('');
}

export function validarDestino(texto, hostDoSite) {
  let url;
  try {
    url = new URL(String(texto || '').trim());
  } catch {
    return { erro: 'Esse endereço não parece um link. Ele precisa começar com http:// ou https://.' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { erro: 'Só dá para encurtar links que começam com http:// ou https://.' };
  }
  if (url.href.length > 2048) return { erro: 'Esse link é grande demais.' };
  if (url.host === hostDoSite) return { erro: 'Esse link já é do Curtinho.' };
  return { url: url.href };
}

export function validarApelido(texto) {
  const apelido = String(texto || '').trim().toLowerCase();
  if (!CODIGO_VALIDO.test(apelido)) {
    return { erro: 'O final personalizado deve ter de 3 a 32 caracteres: letras, números, - ou _.' };
  }
  if (RESERVADOS.has(apelido)) return { erro: `"${apelido}" é reservado. Escolha outro.` };
  return { apelido };
}

export function json(dados, status = 200) {
  return Response.json(dados, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export const semBanco = () =>
  json({ erro: 'O banco de dados não está configurado neste ambiente.' }, 503);

// Limite simples por IP, também guardado no Redis (a função não lembraria sozinha).
export async function dentroDoLimite(request) {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const k = chave('limite', ip);
  const usos = await banco.incr(k);
  if (usos === 1) await banco.expire(k, 3600);
  return usos <= LIMITE_POR_HORA;
}

export async function lerLink(codigo) {
  const k = chave('link', codigo);
  const [dados, ttl] = await Promise.all([banco.hgetall(k), banco.ttl(k)]);
  if (!dados || !dados.url) return null;
  return {
    codigo,
    url: dados.url,
    cliques: Number(dados.cliques || 0),
    criadoEm: Number(dados.criadoEm),
    expiraEm: ttl > 0 ? Date.now() + ttl * 1000 : null,
  };
}
