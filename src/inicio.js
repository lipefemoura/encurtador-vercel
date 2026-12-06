import {
  api,
  escapar,
  linkCurto,
  linksSalvos,
  plural,
  salvarLinks,
  semProtocolo,
} from './comum.js';

const $ = (id) => document.getElementById(id);
const formulario = $('formulario');
const campoUrl = $('url');
const campoApelido = $('apelido');
const botaoEnviar = $('enviar');
const erro = $('erro');

$('prefixo').textContent = `${location.host}/`;

// Quem abriu um link que não existe é mandado para cá pela função /api/abrir.
const naoEncontrado = new URLSearchParams(location.search).get('nao-encontrado');
if (naoEncontrado !== null) {
  const aviso = $('aviso');
  aviso.textContent = naoEncontrado
    ? `O link /${naoEncontrado} não existe ou já expirou.`
    : 'Esse link não existe ou já expirou.';
  aviso.hidden = false;
  history.replaceState(null, '', '/');
}

function mostrarErro(texto) {
  erro.textContent = texto;
  erro.hidden = !texto;
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mostrarErro('');

  let url = campoUrl.value.trim();
  if (!url) return mostrarErro('Cole um link para encurtar.');
  if (!/^[a-z]+:\/\//i.test(url)) url = `https://${url}`;

  botaoEnviar.disabled = true;
  botaoEnviar.textContent = 'Encurtando…';
  const { ok, dados } = await api('/api/links', {
    method: 'POST',
    body: JSON.stringify({ url, apelido: campoApelido.value.trim() || undefined }),
  });
  botaoEnviar.disabled = false;
  botaoEnviar.textContent = 'Encurtar';

  if (!ok) return mostrarErro(dados.erro || 'Algo deu errado. Tente de novo.');

  salvarLinks([dados.codigo, ...linksSalvos().filter((c) => c !== dados.codigo)]);
  mostrarResultado(dados);
  formulario.reset();
  $('personalizar').open = false;
  atualizarLista();
});

function mostrarResultado(link) {
  const curto = linkCurto(link.codigo);
  const ancora = $('link-curto');
  ancora.href = curto;
  ancora.textContent = semProtocolo(curto);
  $('destino-criado').textContent = semProtocolo(link.url);
  $('resultado').hidden = false;
  $('copiar').textContent = 'Copiar';
}

$('copiar').addEventListener('click', async () => {
  const botao = $('copiar');
  try {
    await navigator.clipboard.writeText($('link-curto').href);
    botao.textContent = 'Copiado!';
  } catch {
    botao.textContent = 'Não deu para copiar';
  }
});

async function atualizarLista() {
  const codigos = linksSalvos();
  const lista = $('lista');
  $('vazio').hidden = codigos.length > 0;
  if (!codigos.length) {
    lista.innerHTML = '';
    return;
  }

  const { ok, dados } = await api(`/api/links?codigos=${codigos.join(',')}`);
  if (!ok) {
    lista.innerHTML = `<li class="pequeno">${escapar(dados.erro || 'Não foi possível carregar seus links.')}</li>`;
    return;
  }

  // Links que expiraram somem da lista.
  const existentes = dados.links.filter(Boolean);
  if (existentes.length !== codigos.length) salvarLinks(existentes.map((l) => l.codigo));
  $('vazio').hidden = existentes.length > 0;

  lista.innerHTML = existentes
    .map((link) => {
      const curto = semProtocolo(linkCurto(link.codigo));
      return `
        <li>
          <div class="item-texto">
            <a href="/${escapar(link.codigo)}" target="_blank" rel="noopener" class="link-curto">${escapar(curto)}</a>
            <span class="destino">${escapar(semProtocolo(link.url))}</span>
          </div>
          <a class="cliques" href="/info/${escapar(link.codigo)}">${plural(link.cliques, 'clique', 'cliques')}</a>
        </li>`;
    })
    .join('');
}

atualizarLista();
// Ao voltar para a aba (depois de abrir um link), atualiza os cliques.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') atualizarLista();
});
