import multer from 'multer';
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 1024 * 1024,
        files: 1,
        fields: 0,
        parts: 2
    }
});
export const uploadOne = upload.single('file');
