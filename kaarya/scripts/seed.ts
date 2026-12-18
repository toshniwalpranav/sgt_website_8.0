// Creates the first Main Admin and the SGT project. Safe to run again: it skips what already exists.
// Run once: `npm run seed` (reads ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_NAME from .env)
import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, users, projects } from "../src/db";

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < 8) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in .env");

  const [existing] = await db.select().from(users).where(eq(users.email, email));
  if (existing) {
    console.log(`Admin ${email} already exists. Nothing changed.`);
  } else {
    await db.insert(users).values({
      name: process.env.ADMIN_NAME || "Admin", email, passwordHash: await bcrypt.hash(password, 10),
      designation: "Main Admin", responsibility: "Company administration", canCreate: true, canPerf: true, canAdmin: true,
    });
    console.log(`Created admin ${email}.`);
  }

  const key = (process.env.FIRST_PROJECT_KEY || "SGT").toUpperCase();
  const [p] = await db.select().from(projects).where(eq(projects.key, key));
  if (!p) {
    await db.insert(projects).values({ key, name: process.env.FIRST_PROJECT_NAME || "SGT Website" });
    console.log(`Created project ${key}.`);
  }
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
