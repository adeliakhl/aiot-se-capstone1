import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  if ((await prisma.user.count()) > 0) {
    console.log('Data sudah ada, seed dilewati.');
    return;
  }
  await prisma.user.create({
    data: {
      name: 'Rahman',
      tasks: {
        create: [
          { title: 'Rancang skema database', description: 'Tentukan model User dan Task di schema.prisma' },
          { title: 'Buat REST API', description: 'Endpoint CRUD dengan Express dan Prisma Client', done: true },
        ],
      },
    },
  });
  await prisma.user.create({
    data: {
      name: 'Sinta',
      tasks: { create: [{ title: 'Bangun tampilan frontend', description: 'HTML, CSS, dan JavaScript vanilla' }] },
    },
  });
  console.log('Seed selesai.');
}

main().finally(() => prisma.$disconnect());
