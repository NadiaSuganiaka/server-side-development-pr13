import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
if (!existsSync('.env.local'))
    writeFileSync('.env.local', `JWT_SECRET=${randomBytes(48).toString('hex')}\n`);
console.log('Local JWT configuration ready. No existing key overwritten.');
