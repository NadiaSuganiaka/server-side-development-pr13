import type { RequestHandler } from 'express';
import type { AppDependencies, EventRecord } from './types';
import { ApiError } from './api-error';
import { isPng } from './is-png';
export function makeUploadController(deps: AppDependencies): RequestHandler {
    return async (req, res, next) => {
        try {
            const file = req.file;
            if (!file) {
                throw new ApiError(400, 'FILE_REQUIRED');
            }
            if (!isPng(file.buffer)) {
                throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE');
            }
            const event: EventRecord = res.locals.event;
            const material = await deps.materials.savePng(event.id, file.buffer);
            res.status(201).json({ id: material.id, size: material.size, type: material.type });
        }
        catch (error) {
            next(error);
        }
    };
}
