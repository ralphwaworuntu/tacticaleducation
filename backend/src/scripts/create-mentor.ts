import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { hashPassword } from '../utils/password';

async function createMentor() {
  const email = z.email().parse(process.argv[2]?.trim().toLowerCase());
  const name = process.argv[3]?.trim() || 'Mentor';
  const password = randomBytes(18).toString('base64url');
  await prisma.user.create({
    data: {
      email, name, role: 'MENTOR', passwordHash: await hashPassword(password),
      referralCode: randomBytes(8).toString('hex'), isEmailVerified: true, emailVerifiedAt: new Date(),
    },
  });
  process.stdout.write(`Email: ${email}\nPassword: ${password}\n`);
}

createMentor().catch((error) => {
  console.error(error.code === 'P2002' ? 'Email atau kode akun sudah digunakan. Akun lama tidak diubah.' : 'Gagal membuat mentor. Periksa email dan koneksi database.');
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
