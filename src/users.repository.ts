import type { InternalUser, UsersRepository } from './types';
// Ролі й особи беруться з серверного сховища. Немає публічної зміни ролі.
export function makeUsersRepository(seed: InternalUser[]): UsersRepository {
    const rows = seed.map(user => ({ ...user }));
    return {
        async findByEmail(email) { const user = rows.find(u => u.email === email); return user ? { ...user } : null; },
        async findById(id) { const user = rows.find(u => u.id === id); return user ? { ...user } : null; }
    };
}
