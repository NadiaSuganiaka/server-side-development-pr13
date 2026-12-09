// Готове локальне сховище. originalname не передається й не використовується.
import { mkdir, open, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { MaterialRecord, MaterialsRepository } from './types';
export function makeMaterialsRepository(storageDir: string): MaterialsRepository {
    const rows: MaterialRecord[] = [];
    return {
        async savePng(eventId, buffer) {
            await mkdir(storageDir, { recursive: true });
            const id = randomUUID(), storedName = id + '.png', filePath = join(storageDir, storedName);
            // wx: якщо ім'я вже існує, наявний файл не відкривається й не видаляється.
            const handle = await open(filePath, 'wx', 0o600);
            try {
                await handle.writeFile(buffer);
                await handle.close();
                const row: MaterialRecord = { id, eventId, size: buffer.length, type: 'image/png', storedName };
                rows.push(row);
                return { ...row };
            }
            catch (error) {
                await handle.close().catch(() => { });
                await unlink(filePath).catch(() => { });
                throw error;
            }
        },
        async listByEvent(eventId) { return rows.filter(row => row.eventId === eventId).map(row => ({ ...row })); }
    };
}
