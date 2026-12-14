import { Router } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db.js';
import { assinarToken, exigirLogin, opcoesCookie, NOME_COOKIE } from '../auth.js';

const r = Router();

r.post('/registrar', async (req, res) => {
  const { nome, email, senha } = req.body || {};
  if (!nome || !email || !senha) return res.status(400).json({ erro: 'Preencha nome, e-mail e senha.' });
  if (String(senha).length < 6) return res.status(400).json({ erro: 'A senha precisa ter ao menos 6 caracteres.' });
  const emailNormalizado = String(email).trim().toLowerCase();
  try {
    const [existentes] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [emailNormalizado]);
    if (existentes.length) return res.status(409).json({ erro: 'Já existe uma conta com este e-mail.' });
    const hash = await bcrypt.hash(senha, 12);
    const [resultado] = await pool.query(
      'INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)',
      [String(nome).trim(), emailNormalizado, hash]
    );
    const usuario = { id: resultado.insertId, nome: String(nome).trim(), email: emailNormalizado };
    res.cookie(NOME_COOKIE, assinarToken(usuario), opcoesCookie());
    res.json({ usuario });
  } catch (e) {
    res.status(500).json({ erro: 'Não foi possível criar a conta.' });
  }
});

r.post('/login', async (req, res) => {
  const { email, senha } = req.body || {};
  if (!email || !senha) return res.status(400).json({ erro: 'Informe e-mail e senha.' });
  const emailNormalizado = String(email).trim().toLowerCase();
  try {
    const [linhas] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [emailNormalizado]);
    const registro = linhas[0];
    if (!registro) return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    const ok = await bcrypt.compare(senha, registro.senha_hash);
    if (!ok) return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    const usuario = { id: registro.id, nome: registro.nome, email: registro.email };
    res.cookie(NOME_COOKIE, assinarToken(usuario), opcoesCookie());
    res.json({ usuario });
  } catch (e) {
    res.status(500).json({ erro: 'Não foi possível entrar. Tente novamente.' });
  }
});

r.post('/logout', (req, res) => {
  res.clearCookie(NOME_COOKIE);
  res.json({ ok: true });
});

r.get('/eu', exigirLogin, (req, res) => {
  res.json({ usuario: req.usuario });
});

export default r;
