import { Router } from 'express';
import multer from 'multer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { exigirLogin } from '../auth.js';

const PASTA_UPLOADS = path.resolve(process.cwd(), 'uploads');

const armazenamento = multer.diskStorage({
  destination: (req, file, cb) => {
    const pastaUsuario = path.join(PASTA_UPLOADS, String(req.usuario.id));
    fs.mkdirSync(pastaUsuario, { recursive: true });
    cb(null, pastaUsuario);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg') || '.jpg';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage: armazenamento,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB por foto
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Apenas imagens são aceitas.'));
    cb(null, true);
  },
});

const r = Router();
r.use(exigirLogin);

r.post('/', upload.single('arquivo'), (req, res) => {
  if (!req.file) return res.status(400).json({ erro: 'Nenhum arquivo enviado.' });
  const url = `/uploads/${req.usuario.id}/${req.file.filename}`;
  res.status(201).json({ file_uri: url });
});

export default r;
