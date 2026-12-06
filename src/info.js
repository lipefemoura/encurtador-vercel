import { api, escapar, formatarData, linkCurto, semProtocolo } from './comum.js';

// O vercel.json reescreve /info/:codigo para esta página; o código vem da URL.
const codigo = decodeURIComponent(location.pathname.split('/').filter(Boolean)[1] || '').toLowerCase();
const caixa = document.getElementById('info');

async function carregar() {
  if (!codigo) return naoExiste();

  const { ok, dados } = await api(`/api/links?codigos=${encodeURIComponent(codigo)}`);
  if (!ok) {
    caixa.innerHTML = `<p class="erro">${escapar(dados.erro || 'Não foi possível carregar.')}</p>`;
    return;
  }
  const link = dados.links[0];
  if (!link) return naoExiste();

  const curto = linkCurto(link.codigo);
  document.title = `/${link.codigo} · Curtinho`;
  caixa.innerHTML = `
    <p class="rotulo">Estatísticas do link</p>
    <h1><a class="link-curto" href="${escapar(curto)}" target="_blank" rel="noopener">${escapar(semProtocolo(curto))}</a></h1>
    <p class="destino-grande">Leva para <a href="${escapar(link.url)}" target="_blank" rel="noopener noreferrer">${escapar(link.url)}</a></p>
    <div class="numeros">
      <div><strong>${link.cliques.toLocaleString('pt-BR')}</strong><span>${link.cliques === 1 ? 'clique' : 'cliques'}</span></div>
      <div><strong>${formatarData(link.criadoEm)}</strong><span>criado em</span></div>
      <div><strong>${link.expiraEm ? formatarData(link.expiraEm) : '—'}</strong><span>expira em</span></div>
    </div>
    <a class="botao" href="/">Encurtar outro link</a>
  `;
}

function naoExiste() {
  caixa.classList.add('centro');
  caixa.innerHTML = `
    <h1>Link não encontrado</h1>
    <p class="sub">O link /${escapar(codigo)} não existe ou já expirou.</p>
    <a class="botao" href="/">Ir para o início</a>
  `;
}

carregar();
