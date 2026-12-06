import { Redis } from '@upstash/redis';

// Os links ficam no Redis (Upstash), um serviço separado das funções.
// As funções não guardam nada entre uma requisição e outra: tudo que precisa
// durar é lido e gravado aqui.

const temCredenciais = Boolean(
  (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL) &&
    (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN),
);

// Em Produção ou Preview sem credenciais: banco = null e a API responde
// "banco não configurado". Na sua máquina sem credenciais: usa a memória,
// só para testar a interface.
const publicado = ['production', 'preview'].includes(process.env.VERCEL_ENV);
export const banco = temCredenciais ? Redis.fromEnv() : publicado ? null : memoriaLocal();

export const tipoDoBanco = temCredenciais ? 'redis' : banco ? 'memória local' : 'não configurado';

// O mesmo banco atende Produção, Preview e Desenvolvimento. O prefixo separa os
// dados de cada ambiente (prod:link:abc, preview:link:abc...).
export const PREFIXO = process.env.REDIS_PREFIXO || process.env.VERCEL_ENV || 'local';

export const chave = (...partes) => [PREFIXO, ...partes].join(':');

// Imita os poucos comandos do Redis que o app usa. Some ao reiniciar o servidor.
function memoriaLocal() {
  const dados = new Map();
  const expira = new Map();

  const vivo = (k) => {
    const fim = expira.get(k);
    if (fim && fim <= Date.now()) {
      dados.delete(k);
      expira.delete(k);
    }
    return dados.has(k);
  };
  const hash = (k) => (vivo(k) ? dados.get(k) : dados.set(k, {}).get(k));

  return {
    async hsetnx(k, campo, valor) {
      const h = hash(k);
      if (campo in h) return 0;
      h[campo] = valor;
      return 1;
    },
    async hset(k, campos) {
      Object.assign(hash(k), campos);
      return Object.keys(campos).length;
    },
    async hgetall(k) {
      return vivo(k) ? { ...dados.get(k) } : null;
    },
    async hincrby(k, campo, n) {
      const h = hash(k);
      h[campo] = Number(h[campo] || 0) + n;
      return h[campo];
    },
    async incr(k) {
      const valor = (vivo(k) ? dados.get(k) : 0) + 1;
      dados.set(k, valor);
      return valor;
    },
    async expire(k, segundos) {
      if (!vivo(k)) return 0;
      expira.set(k, Date.now() + segundos * 1000);
      return 1;
    },
    async ttl(k) {
      if (!vivo(k)) return -2;
      const fim = expira.get(k);
      return fim ? Math.ceil((fim - Date.now()) / 1000) : -1;
    },
  };
}
