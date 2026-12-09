import multer from 'multer';
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        // TODO B13-1: установіть ліміт 1 МіБ = 1024 * 1024 байтів.
        fileSize: 4 * 1024 * 1024,
        files: 1,
        fields: 0,
        parts: 2
    }
});
export const uploadOne = upload.single('file');
