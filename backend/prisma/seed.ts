import { PrismaClient, Status, Priority } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const STATUSES: Status[] = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED'];
const PRIORITIES: Priority[] = ['LOW', 'MEDIUM', 'HIGH'];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)] as T;
}

function randomDate(daysRange: number): Date {
  const now = Date.now();
  const offset = (Math.random() - 0.5) * daysRange * 24 * 60 * 60 * 1000;
  return new Date(now + offset);
}

async function main() {
  console.log('Seeding test user...');

  const hashedPassword = await bcrypt.hash('loadtest123', 10);

  const user = await prisma.user.upsert({
    where: { email: 'loadtest@example.com' },
    update: { password: hashedPassword },
    create: {
      email: 'loadtest@example.com',
      password: hashedPassword,
      name: 'Load Test User',
    },
  });

  console.log('Clearing existing todos for this test user...');
  await prisma.todo.deleteMany({ where: { userId: user.id } });

  console.log(`Seeding 10,000 todos for user ${user.id}...`);

  const BATCH_SIZE = 1000;
  const TOTAL = 10000;

  for (let batch = 0; batch < TOTAL / BATCH_SIZE; batch++) {
    const data = Array.from({ length: BATCH_SIZE }, (_, i) => {
      const index = batch * BATCH_SIZE + i;
      return {
        name: `Task ${index}`,
        description: `Auto-generated task number ${index} for load testing`,
        dueDate: randomDate(60),
        status: randomFrom(STATUSES),
        priority: randomFrom(PRIORITIES),
        userId: user.id,
      };
    });

    await prisma.todo.createMany({ data });
    console.log(`Inserted batch ${batch + 1}/${TOTAL / BATCH_SIZE}`);
  }

  console.log('Done seeding.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });