import "dotenv/config";

import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";

const ADMIN_EMAIL = "admin@fetemi.com";
const ADMIN_PASSWORD = "Password123";
const DEMO_CREATOR_EMAIL = "bellobolajithe2nd@gmail.com";
const DEMO_CREATOR_PASSWORD = "Password123";

async function main() {
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);

  await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    create: {
      email: ADMIN_EMAIL,
      passwordHash: hash,
      role: "ADMIN",
      approved: true,
      mustChangePassword: false,
    },
    update: {
      passwordHash: hash,
      role: "ADMIN",
      approved: true,
      mustChangePassword: false,
    },
  });

  console.log(`Seeded admin: ${ADMIN_EMAIL} (Password123)`);

  const demoCreatorHash = await bcrypt.hash(DEMO_CREATOR_PASSWORD, 10);
  await prisma.user.upsert({
    where: { email: DEMO_CREATOR_EMAIL },
    create: {
      email: DEMO_CREATOR_EMAIL,
      passwordHash: demoCreatorHash,
      role: "CREATOR",
      approved: true,
      mustChangePassword: false,
    },
    update: {
      passwordHash: demoCreatorHash,
      role: "CREATOR",
      approved: true,
      mustChangePassword: false,
    },
  });

  console.log(`Seeded creator: ${DEMO_CREATOR_EMAIL} (Password123)`);

  const creatorEmail = process.env.SEED_CREATOR_EMAIL?.trim().toLowerCase();
  const creatorPassword = process.env.SEED_CREATOR_PASSWORD;
  if (creatorEmail && creatorPassword) {
    const ch = await bcrypt.hash(creatorPassword, 10);
    await prisma.user.upsert({
      where: { email: creatorEmail },
      create: {
        email: creatorEmail,
        passwordHash: ch,
        role: "CREATOR",
        approved: true,
        mustChangePassword: false,
      },
      update: {
        passwordHash: ch,
        role: "CREATOR",
        approved: true,
      },
    });
    console.log(`Seeded creator: ${creatorEmail}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
