import express, { ErrorRequestHandler, RequestHandler } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { ApiError } from './api-error';
import { makeRequireAuth } from './require-auth';
import { makeRequireEventAccess } from './require-event-access';
import { makeLoginController } from './login.controller';
import { makeUploadController } from './materials.controller';
import { uploadOne } from './upload.middleware';
import type { AppDependencies } from './types';
export function createApp(deps: AppDependencies) {
    const app = express();
    app.disable('x-powered-by');
    app.use((_req, res, next) => { res.locals.requestId = randomUUID(); next(); });
    app.use(helmet({ strictTransportSecurity: false, contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } } }));
    app.use(cors({ origin: (origin, done) => done(null, origin === 'http://localhost:5173'), methods: ['GET', 'POST', 'OPTIONS'], allowedHeaders: ['Authorization', 'Content-Type'] }));
    app.use(express.json({ limit: '8kb' }));
    app.get('/health', (_req, res) => { res.json({ status: 'ok' }); });
    app.use('/auth', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
    app.post('/auth/login', makeLoginController(deps));
    app.get('/events', async (_req, res, next) => { try {
        res.json({ events: await deps.events.list() });
    }
    catch (e) {
        next(e);
    } });
    const requireAuth = makeRequireAuth(deps), requireEventAccess = makeRequireEventAccess(deps);
    const requireMultipart: RequestHandler = (req, _res, next) => {
        if (!req.is('multipart/form-data')) {
            next(new ApiError(415, 'MULTIPART_REQUIRED'));
            return;
        }
        next();
    };
    // Авторизація відбувається ДО накопичення файла в пам'яті.
    app.post('/events/:id/materials', requireAuth, requireEventAccess, requireMultipart, uploadOne, makeUploadController(deps));
    app.get('/events/:id/materials', requireAuth, requireEventAccess, async (_req, res, next) => {
        try {
            const rows = await deps.materials.listByEvent(res.locals.event.id);
            res.set('Cache-Control', 'no-store');
            res.json({ materials: rows.map(row => ({ id: row.id, size: row.size, type: row.type })) });
        }
        catch (e) {
            next(e);
        }
    });
    app.use((_req, _res, next) => next(new ApiError(404, 'ROUTE_NOT_FOUND')));
    const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
        if (res.headersSent) {
            next(err);
            return;
        }
        if (err instanceof ApiError) {
            res.status(err.status).json({ code: err.code });
            return;
        }
        if (err instanceof multer.MulterError) {
            const tooLarge = err.code === 'LIMIT_FILE_SIZE';
            res.status(tooLarge ? 413 : 400).json({ code: tooLarge ? 'FILE_TOO_LARGE' : 'INVALID_MULTIPART' });
            return;
        }
        if (err instanceof Error && (err.message === 'Multipart: Boundary not found' || err.message === 'Unexpected end of form' || err.message === 'Malformed part header')) {
            res.status(400).json({ code: 'INVALID_MULTIPART' });
            return;
        }
        if (err && err.type === 'entity.too.large') {
            res.status(413).json({ code: 'PAYLOAD_TOO_LARGE' });
            return;
        }
        if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
            res.status(400).json({ code: 'INVALID_JSON' });
            return;
        }
        deps.logger('SERVER_ERROR', res.locals.requestId);
        res.status(500).json({ code: 'INTERNAL_ERROR' });
    };
    app.use(errorHandler);
    return app;
}
