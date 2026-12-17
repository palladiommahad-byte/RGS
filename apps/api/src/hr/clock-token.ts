import { randomBytes } from 'node:crypto';

/** Secret printed in an employee's badge QR code. In its own file: the demo seed uses it too. */
export const newClockToken = () => randomBytes(24).toString('base64url');
