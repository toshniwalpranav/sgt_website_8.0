import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import { sql } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import * as schema from './schema.js'
import { SCHEMA_SQL, UPGRADE_2 } from './schema-sql.js'

// Kaarya uses the website's own Neon database (DATABASE_URL). Its tables all start with k_.
const client = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null
export const db = client ? drizzle(client, { schema }) : null
export * from './schema.js'

let ready = null
/**
 * Creates Kaarya's tables the first time, and the first Main Admin from
 * ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME when nobody exists yet. Runs once per server start.
 */
export function ensureReady() {
  if (!db) return Promise.reject(Object.assign(new Error('Kaarya needs DATABASE_URL.'), { status: 503 }))
  ready ||= (async () => {
    const [{ ok }] = (await db.execute(sql`select to_regclass('public.k_meta') is not null as ok`)).rows
    if (!ok) for (const s of SCHEMA_SQL) await db.execute(sql.raw(s))
    const [{ n }] = (await db.execute(sql`select count(*)::int as n from k_users`)).rows
    const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase()
    const password = String(process.env.ADMIN_PASSWORD || '')
    if (n === 0 && email && password.length >= 8) {
      await db.insert(schema.users).values({
        name: process.env.ADMIN_NAME || 'Admin', email, passwordHash: await bcrypt.hash(password, 10),
        designation: 'Main Admin', responsibility: 'Company administration', canCreate: true, canPerf: true, canAdmin: true,
      }).onConflictDoNothing()
      console.log(`Kaarya: created Main Admin ${email}`)
    }
    const [{ p }] = (await db.execute(sql`select count(*)::int as p from k_projects`)).rows
    if (p === 0) await db.insert(schema.projects).values({ key: 'SGT', name: 'SGT Website' }).onConflictDoNothing()
    // Upgrade older databases (and finish new ones) to teams, milestones and reviewers.
    const [{ v }] = (await db.execute(sql`select value as v from k_meta where key = 'schema'`)).rows
    if (Number(v) < 2) for (const s of UPGRADE_2) await db.execute(sql.raw(s))
  })().catch((e) => { ready = null; throw e })
  return ready
}
