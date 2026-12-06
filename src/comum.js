import './style.css';

// Chamada à API. Devolve { ok, status, dados }.
export async function api(caminho, opcoes = {}) {
  try {
    const resposta = await fetch(caminho, {
      ...opcoes,
      headers: { 'Content-Type': 'application/json', ...opcoes.headers },
    });
    const dados = await resposta.json().catch(() => ({}));
    return { ok: resposta.ok, status: resposta.status, dados };
  } catch {
    return { ok: false, status: 0, dados: { erro: 'Não foi possível falar com o servidor.' } };
  }
}

// Os códigos dos links criados ficam só no navegador (localStorage).
const CHAVE_LOCAL = 'curtinho:links';

export function linksSalvos() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_LOCAL));
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

export function salvarLinks(codigos) {
  localStorage.setItem(CHAVE_LOCAL, JSON.stringify(codigos.slice(0, 20)));
}

export const linkCurto = (codigo) => `${location.origin}/${codigo}`;
export const semProtocolo = (url) => url.replace(/^https?:\/\//, '');

export const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const formatarData = (ms) =>
  new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

export const plural = (n, um, varios) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;

// Rodapé com a versão publicada (commit) e o ambiente.
const NOMES_AMBIENTE = {
  production: 'Produção',
  preview: 'Preview',
  development: 'Desenvolvimento',
  local: 'Local',
};

async function preencherRodape() {
  const rodape = document.getElementById('rodape');
  if (!rodape) return;
  const { ok, dados } = await api('/api/status');
  const partes = ['Curtinho'];
  if (ok) {
    const ambiente = NOMES_AMBIENTE[dados.ambiente] || dados.ambiente;
    partes.push(`versão ${dados.commit}`);
    partes.push(dados.branch && dados.ambiente === 'preview' ? `${ambiente} (${dados.branch})` : ambiente);
    partes.push(`servidor ${dados.regiao}`);
  }
  rodape.textContent = partes.join(' · ');
}

preencherRodape();
