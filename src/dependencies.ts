import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { makeMaterialsRepository } from './materials.repository';
import { hashPassword, verifyPassword } from './password';
import { makeTokenHelpers } from './tokens';
import { makeUsersRepository } from './users.repository';
import { makeEventsRepository } from './events.repository';
import type { AppDependencies, Role } from './types';
export const DEMO_PASSWORD = 'Demo-Password-2026!';
export const DEMO_USERS: {
    id: number;
    name: string;
    email: string;
    role: Role;
}[] = [
    { id: 2, name: 'Student Demo', email: 'student@example.com', role: 'USER' },
    { id: 3, name: 'Other Demo', email: 'other@example.com', role: 'USER' },
    { id: 1, name: 'Admin Demo', email: 'admin@example.com', role: 'ADMIN' }
];
export async function makeDemoDependencies(secret: string, storageDir = resolve('.data/materials')): Promise<AppDependencies> {
    const passwordHash = await hashPassword(DEMO_PASSWORD);
    const dummyHash = await hashPassword(randomBytes(32).toString('hex'));
    return {
        users: makeUsersRepository(DEMO_USERS.map(user => ({ ...user, passwordHash }))),
        events: makeEventsRepository(),
        materials: makeMaterialsRepository(storageDir), dummyHash, hashPassword, verifyPassword, ...makeTokenHelpers(secret),
        logger: (event, requestId) => console.log(JSON.stringify({ event, requestId }))
    };
}
