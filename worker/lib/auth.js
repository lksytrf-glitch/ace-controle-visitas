import { SignJWT, jwtVerify } from 'jose';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';

export const NOME_COOKIE = 'ace_token';

function segredo(env) {
  return new TextEncoder().encode(env.JWT_SECRET || 'troque-este-segredo-em-producao');
}

export async function assinarToken(usuario, env) {
  return new SignJWT({ id: usuario.id, nome: usuario.nome, email: usuario.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(segredo(env));
}

export function definirCookieSessao(c, token) {
  setCookie(c, NOME_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: true,
    path: '/',
    maxAge: 30 * 24 * 60 * 60,
  });
}

export function limparCookieSessao(c) {
  deleteCookie(c, NOME_COOKIE, { path: '/' });
}

// Middleware Hono: exige sessão válida e expõe o usuário em c.get('usuario')
export async function exigirLogin(c, next) {
  const token = getCookie(c, NOME_COOKIE);
  if (!token) return c.json({ erro: 'Não autenticado.' }, 401);
  try {
    const { payload } = await jwtVerify(token, segredo(c.env));
    c.set('usuario', payload);
    await next();
  } catch {
    return c.json({ erro: 'Sessão inválida ou expirada.' }, 401);
  }
}
