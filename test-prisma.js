require("dotenv").config();
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function run() {
  const count = await prisma.user.count();
  console.log("users:", count);
  await prisma.$disconnect();
  const users = await prisma.user.findMany({
    select: { id: true, email: true, username: true, createdAt: true },
    take: 10,
  });
  console.table(users);
  
}

run().catch(console.error);
