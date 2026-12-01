import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// ---------- Helper ----------
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const getId = (req) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'ID tidak valid');
  return id;
};

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const requireName = (value) => {
  const name = text(value);
  if (!name) throw new HttpError(400, 'Nama wajib diisi');
  if (name.length > 60) throw new HttpError(400, 'Nama maksimal 60 karakter');
  return name;
};

const requireTitle = (value) => {
  const title = text(value);
  if (!title) throw new HttpError(400, 'Judul tugas wajib diisi');
  if (title.length > 120) throw new HttpError(400, 'Judul maksimal 120 karakter');
  return title;
};

const requireUserId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'Pemilik tugas wajib dipilih');
  return id;
};

// ---------- Users ----------
app.get('/api/users', wrap(async (req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { tasks: true } } },
  });
  res.json(users);
}));

app.post('/api/users', wrap(async (req, res) => {
  const user = await prisma.user.create({ data: { name: requireName(req.body.name) } });
  res.status(201).json(user);
}));

app.put('/api/users/:id', wrap(async (req, res) => {
  const user = await prisma.user.update({
    where: { id: getId(req) },
    data: { name: requireName(req.body.name) },
  });
  res.json(user);
}));

app.delete('/api/users/:id', wrap(async (req, res) => {
  await prisma.user.delete({ where: { id: getId(req) } }); // tugas ikut terhapus (Cascade)
  res.status(204).end();
}));

// ---------- Tasks ----------
app.get('/api/tasks', wrap(async (req, res) => {
  const { userId, done, q } = req.query;
  const where = {};
  if (userId) where.userId = requireUserId(userId);
  if (done === 'true' || done === 'false') where.done = done === 'true';
  if (q) where.title = { contains: String(q), mode: 'insensitive' };

  const tasks = await prisma.task.findMany({
    where,
    include: { user: true },
    orderBy: [{ done: 'asc' }, { createdAt: 'desc' }],
  });
  res.json(tasks);
}));

app.get('/api/tasks/:id', wrap(async (req, res) => {
  const task = await prisma.task.findUnique({ where: { id: getId(req) }, include: { user: true } });
  if (!task) throw new HttpError(404, 'Tugas tidak ditemukan');
  res.json(task);
}));

app.post('/api/tasks', wrap(async (req, res) => {
  const task = await prisma.task.create({
    data: {
      title: requireTitle(req.body.title),
      description: text(req.body.description) || null,
      userId: requireUserId(req.body.userId),
    },
    include: { user: true },
  });
  res.status(201).json(task);
}));

app.put('/api/tasks/:id', wrap(async (req, res) => {
  const body = req.body;
  const data = {};
  if (body.title !== undefined) data.title = requireTitle(body.title);
  if (body.description !== undefined) data.description = text(body.description) || null;
  if (body.done !== undefined) data.done = Boolean(body.done);
  if (body.userId !== undefined) data.userId = requireUserId(body.userId);

  const task = await prisma.task.update({
    where: { id: getId(req) },
    data,
    include: { user: true },
  });
  res.json(task);
}));

app.delete('/api/tasks/:id', wrap(async (req, res) => {
  await prisma.task.delete({ where: { id: getId(req) } });
  res.status(204).end();
}));

// ---------- Error handling ----------
app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan' }));

app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.code === 'P2025') return res.status(404).json({ error: 'Data tidak ditemukan' });
  if (err.code === 'P2003') return res.status(400).json({ error: 'Pemilik tugas tidak ditemukan' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Format JSON tidak valid' });
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan pada server' });
});

const server = app.listen(PORT, () => {
  console.log(`Papan Tugas berjalan di http://localhost:${PORT}`);
});

process.on('SIGINT', async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
});
