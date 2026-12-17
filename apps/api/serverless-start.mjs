// Start command on Vercel (see vercel.json): same image as the server, but no disk, no
// Docker Compose and frequent cold starts. Prepares the settings and the database, then
// starts the normal API.
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const e = process.env;
e.SERVERLESS = 'true';
e.API_PORT = e.PORT || '80';
e.COOKIE_SECURE ??= 'true';
e.OCR_CACHE_DIR = '/tmp/ocr';
// Only Vercel's proxy reaches the container, and it overwrites X-Forwarded-For itself.
e.TRUST_PROXY = '0.0.0.0/1, 128.0.0.0/1, ::/1, 8000::/1';
if (e.VERCEL_PROJECT_PRODUCTION_URL) e.CORS_ORIGINS ??= `https://${e.VERCEL_PROJECT_PRODUCTION_URL}`;
// Direct connection (Neon names it ..._UNPOOLED): migrations need it, and one container
// keeps its own small pool.
const url = new URL(e.DATABASE_URL_UNPOOLED || e.DATABASE_URL || missing('DATABASE_URL'));
url.searchParams.set('connection_limit', '5');
url.searchParams.set('connect_timeout', '20'); // a sleeping database takes a moment to wake
e.DATABASE_URL = url.toString();

const demo = e.SEED_DEMO === 'true';
// The seeds create sample accounts and data only outside production mode.
const run = (bin, ...args) =>
  execFileSync(`./node_modules/.bin/${bin}`, args, { stdio: 'inherit', env: { ...e, NODE_ENV: demo ? 'development' : 'production' } });

// One container prepares the database at a time (a lock lives as long as its connection).
url.searchParams.set('connection_limit', '1');
const db = new PrismaClient({ log: [], datasourceUrl: url.toString() });
await db.$executeRaw`SELECT pg_advisory_lock(72616401)`;

// Skipped when nothing is pending: the check takes milliseconds, Prisma's command seconds.
const wanted = readdirSync('prisma/migrations', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const applied = await db
  .$queryRaw`SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`
  .catch(() => []);
const done = new Set(applied.map((m) => m.migration_name));
if (wanted.some((m) => !done.has(m))) run('prisma', 'migrate', 'deploy');

// New database: create the riad and its accounts (SEED_*). Never touches an existing one.
// SEED_DEMO=true: a test site, with one account per role and three months of sample data.
if (demo) {
  if ((e.SEED_DEFAULT_PASSWORD ?? '').length < 10 || e.SEED_DEFAULT_PASSWORD === 'Demo1234!') {
    throw new Error('SEED_DEMO needs SEED_DEFAULT_PASSWORD (10+ characters): this site is on the internet.');
  }
  // Employees are the last thing the demo seed creates: none means it never finished.
  if ((await db.employee.count()) === 0) {
    run('tsx', 'prisma/seed.ts');
    run('tsx', 'prisma/seed-demo.ts');
  }
  await ensureVisitor();
} else if ((await db.user.count()) === 0) run('tsx', 'prisma/seed.ts');
await db.$disconnect(); // also releases the lock

await import('./dist/main.js');

/**
 * Public login of the demo site, shown on the EvoSolutions site after the demo form: sees
 * everything except accounts, settings and the journal (see VISITOR_ROLE_KEY in the API).
 */
async function ensureVisitor() {
  const domain = e.SEED_OWNER_EMAIL?.trim().toLowerCase().split('@')[1] || 'evoriad.com';
  const email = `demo@${domain}`;
  if (await db.user.findUnique({ where: { email }, select: { id: true } })) return;
  const riad = await db.riad.findFirstOrThrow({ orderBy: { createdAt: 'asc' } });
  const hidden = ['users.manage', 'settings.riad', 'tax.settings', 'audit.read'];
  const permissions = await db.permission.findMany({ where: { code: { notIn: hidden } } });
  const role = { riadId: riad.id, key: 'DEMO_VISITOR' };
  await db.user.create({
    data: {
      riad: { connect: { id: riad.id } },
      name: 'Visiteur démo',
      email,
      passwordHash: await argon2.hash('DemoEvo2026'),
      role: {
        connectOrCreate: {
          where: { riadId_key: role },
          create: { ...role, nameFr: 'Visiteur démo', nameAr: 'زائر', permissions: { create: permissions.map((p) => ({ permissionId: p.id })) } },
        },
      },
    },
  });
}

function missing(name) {
  throw new Error(`${name} is not set: connect a Postgres database to this Vercel project (Storage tab).`);
}
