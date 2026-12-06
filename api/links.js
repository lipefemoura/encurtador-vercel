import { banco, chave } from '../lib/banco.js';
import {
  CODIGO_VALIDO,
  DIAS_VALIDADE,
  dentroDoLimite,
  gerarCodigo,
  json,
  lerLink,
  semBanco,
  validarApelido,
  validarDestino,
} from '../lib/links.js';

// POST /api/links  { url, apelido? }  →  cria um link curto
export async function POST(request) {
  if (!banco) return semBanco();

  let corpo;
  try {
    corpo = await request.json();
  } catch {
    return json({ erro: 'Requisição inválida.' }, 400);
  }

  const destino = validarDestino(corpo.url, new URL(request.url).host);
  if (destino.erro) return json({ erro: destino.erro }, 400);

  let apelido = null;
  if (corpo.apelido) {
    const validado = validarApelido(corpo.apelido);
    if (validado.erro) return json({ erro: validado.erro }, 400);
    apelido = validado.apelido;
  }

  if (!(await dentroDoLimite(request))) {
    return json({ erro: 'Você criou muitos links na última hora. Tente mais tarde.' }, 429);
  }

  // Grava só se o código ainda não existir (HSETNX). Sem apelido, tenta códigos
  // aleatórios até achar um livre.
  const tentativas = apelido ? [apelido] : Array.from({ length: 5 }, () => gerarCodigo());
  for (const codigo of tentativas) {
    const k = chave('link', codigo);
    if (await banco.hsetnx(k, 'url', destino.url)) {
      await banco.hset(k, { criadoEm: Date.now(), cliques: 0 });
      await banco.expire(k, DIAS_VALIDADE * 24 * 3600);
      console.log(`link criado: /${codigo} -> ${destino.url}`);
      return json(await lerLink(codigo), 201);
    }
  }

  return json(
    { erro: apelido ? `O final "${apelido}" já está em uso. Escolha outro.` : 'Tente de novo.' },
    409,
  );
}

// GET /api/links?codigos=abc,meu-link  →  dados de cada link (null se não existe)
export async function GET(request) {
  if (!banco) return semBanco();

  const codigos = (new URL(request.url).searchParams.get('codigos') || '')
    .split(',')
    .map((c) => c.trim().toLowerCase())
    .filter((c) => CODIGO_VALIDO.test(c))
    .slice(0, 20);

  const links = await Promise.all(codigos.map(lerLink));
  return json({ links });
}
