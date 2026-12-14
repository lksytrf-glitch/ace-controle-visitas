import jwt from 'jsonwebtoken';

const SEGREDO = process.env.JWT_SECRET || 'troque-este-segredo-em-producao';
export const NOME_COOKIE = 'ace_token';

export function assinarToken(usuario) {
  return jwt.sign({ id: usuario.id, nome: usuario.nome, email: usuario.email }, SEGREDO, { expiresIn: '30d' });
}

export function exigirLogin(req, res, next) {
  const token = req.cookies?.[NOME_COOKIE];
  if (!token) return res.status(401).json({ erro: 'Não autenticado.' });
  try {
    req.usuario = jwt.verify(token, SEGREDO);
    next();
  } catch {
    res.status(401).json({ erro: 'Sessão inválida ou expirada.' });
  }
}

export function opcoesCookie() {
  const producao = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: producao,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  };
}
