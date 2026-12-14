import mysql from 'mysql2/promise';

// Pool de conexão com o MySQL. Em produção (Hostinger) conectar em 127.0.0.1:3306
// com as credenciais do banco criado no painel. Em desenvolvimento local, use
// as variáveis de ambiente (veja server/.env.example).
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ace',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export async function preparar() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(160) NOT NULL,
      email VARCHAR(190) NOT NULL UNIQUE,
      senha_hash VARCHAR(255) NOT NULL,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS registros (
      id VARCHAR(36) NOT NULL,
      usuario_id INT NOT NULL,
      entidade VARCHAR(60) NOT NULL,
      dados JSON NOT NULL,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id, entidade, usuario_id),
      INDEX idx_usuario_entidade (usuario_id, entidade),
      CONSTRAINT fk_registros_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}

export default pool;
