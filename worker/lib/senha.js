// Hash de senha com PBKDF2 via Web Crypto (nativo no runtime do Cloudflare Workers/Pages).
// Evitamos bcrypt aqui porque seu custo de CPU pode estourar o limite de tempo de execução
// do Worker; PBKDF2 com Web Crypto é leve e amplamente aceito para isso.

const ITERACOES = 100000;

function paraHex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function deHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  return bytes;
}

export async function hashSenha(senha) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: sal, iterations: ITERACOES, hash: 'SHA-256' }, chave, 256);
  return `pbkdf2$${ITERACOES}$${paraHex(sal)}$${paraHex(bits)}`;
}

export async function verificarSenha(senha, armazenado) {
  const partes = String(armazenado || '').split('$');
  if (partes.length !== 4 || partes[0] !== 'pbkdf2') return false;
  const [, iteracoesStr, salHex, hashHex] = partes;
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: deHex(salHex), iterations: Number(iteracoesStr), hash: 'SHA-256' },
    chave,
    256
  );
  const calculado = paraHex(bits);
  if (calculado.length !== hashHex.length) return false;
  // comparação em tempo constante
  let diff = 0;
  for (let i = 0; i < calculado.length; i++) diff |= calculado.charCodeAt(i) ^ hashHex.charCodeAt(i);
  return diff === 0;
}
