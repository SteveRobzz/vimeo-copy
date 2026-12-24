// Give an existing account a password, or change it. Useful for videos uploaded
// before sign-in existed: those all belong to dev@local.test.
//
//   pnpm set-password dev@local.test "a new password" "Channel name"
import "dotenv/config";
import { prisma } from "@vp/db";
import { hashPassword } from "@vp/core/password";

const [email, password, name] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.error('Usage: pnpm set-password <email> "<password, 8+ characters>" ["Channel name"]');
  process.exit(1);
}

const passwordHash = await hashPassword(password);
const user = await prisma.user.upsert({
  where: { email: email.toLowerCase() },
  update: { passwordHash, ...(name ? { name } : {}) },
  create: { email: email.toLowerCase(), passwordHash, name: name ?? "Creator" },
});
console.log(`Password set for ${user.email} (channel: ${user.name}).`);
await prisma.$disconnect();
