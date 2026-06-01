import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = process.env.DB_PATH || join(__dirname, 'data.db');

const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS store (
    key TEXT PRIMARY KEY,
    value TEXT
  )`);
});

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// 托管前端静态资源
const distPath = join(__dirname, '../dist');
app.use(express.static(distPath));

app.get('/api/store', (req, res) => {
  const { key } = req.query;
  if (!key) return res.status(400).json({ error: 'Key required' });
  
  db.get(`SELECT value FROM store WHERE key = ?`, [key], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.json({ value: null });
    try {
      res.json({ value: JSON.parse(row.value) });
    } catch(e) {
      res.json({ value: row.value });
    }
  });
});

app.post('/api/store', (req, res) => {
  const { key, value } = req.body;
  if (!key) return res.status(400).json({ error: 'Key required' });

  const valueStr = typeof value === 'string' ? value : JSON.stringify(value);
  db.run(`INSERT INTO store (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, [key, valueStr], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

// 支持 React Router 单页应用，所有未捕获路由重定向到 index.html
app.use((req, res) => {
  res.sendFile(join(distPath, 'index.html'));
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
