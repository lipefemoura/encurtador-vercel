import { banco, chave } from '../lib/banco.js';
import { CODIGO_VALIDO } from '../lib/links.js';

// GET /:codigo  →  o vercel.json reescreve para /api/abrir?codigo=:codigo
// Procura o link no Redis, conta o clique e redireciona para o destino.
export async function GET(request) {
  const endereco = new URL(request.url);
  const codigo = (
    endereco.searchParams.get('codigo') || endereco.pathname.split('/').filter(Boolean).pop() || ''
  ).toLowerCase();

  const link = banco && CODIGO_VALIDO.test(codigo) ? await banco.hgetall(chave('link', codigo)) : null;

  if (!link || !link.url) {
    return redirecionar(`${endereco.origin}/?nao-encontrado=${encodeURIComponent(codigo)}`);
  }

  await banco.hincrby(chave('link', codigo), 'cliques', 1);
  return redirecionar(link.url);
}

// 302 (temporário) e sem cache: cada clique passa pela função e é contado.
function redirecionar(destino) {
  return new Response(null, {
    status: 302,
    headers: { Location: destino, 'Cache-Control': 'no-store' },
  });
}
