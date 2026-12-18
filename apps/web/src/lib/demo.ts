/**
 * Public login of a demo site, already filled in on the sign-in page: the visitor account
 * created by apps/api/serverless-start.mjs. Set by next.config.ts, only for a Vercel site
 * with SEED_DEMO=true: null on every real riad.
 */
const email = process.env.NEXT_PUBLIC_DEMO_EMAIL;

export const DEMO_LOGIN = email ? { email, password: 'DemoEvo2026' } : null;

/** Role of that account (VISITOR_ROLE_KEY in the API). */
export const DEMO_ROLE_KEY = 'DEMO_VISITOR';
