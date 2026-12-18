import type { Request } from 'express';

/** The authenticated staff user. `riadId` is the ONLY source for tenant scoping. */
export type AuthPrincipal = {
  userId: string;
  riadId: string;
  roleId: string;
  roleKey: string;
  permissions: string[];
};

/** Who does something: a signed-in person, or the system (userId null) for automatic jobs. */
export type Actor = { riadId: string; userId: string | null };

export type AccessTokenPayload = {
  sub: string;
  riadId: string;
  roleId: string;
};

export type RequestWithPrincipal = Request & { principal?: AuthPrincipal };

/**
 * Role of the public login on a demo site (created by serverless-start.mjs with
 * SEED_DEMO=true, never on a real site). It has every right, so it sees what the owner
 * sees; but anyone can have it, so it can neither delete nor change accounts, passwords or
 * the riad settings (PermissionsGuard and change-password).
 */
export const VISITOR_ROLE_KEY = 'DEMO_VISITOR';

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';
export const REFRESH_COOKIE_PATH = '/api/v1/auth';
