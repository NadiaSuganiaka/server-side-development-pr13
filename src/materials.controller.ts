import type { RequestHandler } from 'express';
import type { AppDependencies, EventRecord } from './types';
import { ApiError } from './api-error';
import { isPng } from './is-png';
export function makeUploadController(deps: AppDependencies): RequestHandler {
    return async (req, res, next) => {
        try {
            // TODO B13-2 (три невеликі дії):
            // 1. Немає req.file -> 400 FILE_REQUIRED; !isPng(buffer) -> 415 UNSUPPORTED_MEDIA_TYPE.
            // 2. Подія готова у res.locals.event. Викличте deps.materials.savePng(event.id, file.buffer).
            // 3. Поверніть 201 з явним вибором id, size, type. Без buffer/path/storedName.
            throw new ApiError(501, 'IMPLEMENTATION_REQUIRED');
        }
        catch (error) {
            next(error);
        }
    };
}
