import { PREFIXO, tipoDoBanco } from '../lib/banco.js';
import { json } from '../lib/links.js';

// GET /api/status  →  informações do deploy, mostradas no rodapé do site.
// As variáveis VERCEL_* são preenchidas pelo próprio Vercel em cada deploy.
export function GET() {
  return json({
    ambiente: process.env.VERCEL_ENV || 'local',
    commit: (process.env.VERCEL_GIT_COMMIT_SHA || 'dev').slice(0, 7),
    branch: process.env.VERCEL_GIT_COMMIT_REF || null,
    regiao: process.env.VERCEL_REGION || 'local',
    banco: tipoDoBanco,
    prefixo: PREFIXO,
  });
}
