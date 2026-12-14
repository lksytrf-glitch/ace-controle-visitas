import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { preparar } from './db.js';
import rotasAutenticacao from './rotas/autenticacao.js';
import rotasEntidades from './rotas/entidades.js';
import rotasArquivos from './rotas/arquivos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors({ origin: process.env.ORIGEM_PERMITIDA || true, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.use('/api/auth', rotasAutenticacao);
app.use('/api/entidades', rotasEntidades);
app.use('/api/arquivos', rotasArquivos);

// Em produção, o build do React (dist/) é servido pelo mesmo processo Node.
const pastaDist = path.join(process.cwd(), 'dist');
app.use(express.static(pastaDist));
app.get('/*rota', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
  res.sendFile(path.join(pastaDist, 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erro: err.message || 'Erro interno.' });
});

const PORTA = process.env.PORT || 4000;

preparar()
  .then(() => {
    app.listen(PORTA, () => console.log(`ACE server rodando na porta ${PORTA}`));
  })
  .catch((e) => {
    console.error('Falha ao preparar o banco de dados:', e.message);
    process.exit(1);
  });
