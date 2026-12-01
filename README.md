# Papan Tugas

Capstone KSM AIoT (Software Engineering). Aplikasi web untuk membagi dan memantau tugas tim.

- **Database**: PostgreSQL
- **Backend**: Node.js, Express, Prisma ORM (REST API)
- **Frontend**: HTML, CSS, dan JavaScript vanilla (disajikan oleh Express dari folder `public/`)

## Fitur

- CRUD penuh pada entitas **Task** (tambah, lihat, ubah, hapus) dan **User**
- Relasi User ke Task (satu anggota punya banyak tugas), hapus anggota ikut menghapus tugasnya
- Centang tugas selesai, filter per anggota, filter status, dan pencarian judul
- Validasi di server dan pesan error yang jelas

## Prasyarat

- Node.js 18 atau lebih baru
- PostgreSQL (lokal atau lewat Docker)

Jika memakai Docker:

```bash
docker run --name papan-tugas-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=papan_tugas -p 5432:5432 -d postgres:16
```

## Cara menjalankan

```bash
npm install
cp .env.example .env          # Windows: copy .env.example .env, lalu sesuaikan DATABASE_URL
npx prisma migrate dev --name init
npm run db:seed               # opsional, isi data contoh
npm run dev
```

Buka http://localhost:3000.

## Struktur

```
papan-tugas/
├── prisma/
│   ├── schema.prisma     # model User dan Task
│   └── seed.js           # data contoh
├── src/server.js         # REST API Express + Prisma Client
├── public/               # frontend (index.html, style.css, app.js)
├── .env.example
└── package.json
```

## Endpoint REST API

| Method | Endpoint | Fungsi |
|--------|----------|--------|
| GET | `/api/users` | Daftar anggota beserta jumlah tugas |
| POST | `/api/users` | Tambah anggota `{ name }` |
| PUT | `/api/users/:id` | Ubah nama anggota |
| DELETE | `/api/users/:id` | Hapus anggota dan tugasnya |
| GET | `/api/tasks` | Daftar tugas, filter `?userId=&done=true&q=kata` |
| GET | `/api/tasks/:id` | Detail satu tugas |
| POST | `/api/tasks` | Tambah tugas `{ title, description?, userId }` |
| PUT | `/api/tasks/:id` | Ubah sebagian atau semua field `{ title, description, done, userId }` |
| DELETE | `/api/tasks/:id` | Hapus tugas |

## Mengunggah ke GitHub

```bash
git init
git add .
git commit -m "Capstone: Papan Tugas"
git branch -M main
git remote add origin https://github.com/<username>/papan-tugas.git
git push -u origin main
```

File `.env` sudah masuk `.gitignore`, jadi kredensial database tidak ikut terunggah.

## Kesesuaian dengan ketentuan Capstone

1. CRUD penuh pada minimal 1 entitas: Task (dan User)
2. Database, Backend (REST API), dan Frontend terintegrasi penuh
3. Berjalan di localhost dan siap diunggah ke GitHub
4. Tema bebas (manajemen tugas), database PostgreSQL
5. Frontend memakai HTML, CSS, dan JavaScript vanilla
6. Siap didemokan langsung
