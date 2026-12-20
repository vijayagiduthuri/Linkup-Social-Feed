import multer from "multer";
import path from "path";

const storage = multer.memoryStorage();

const ALLOWED_EXTENSIONS = /\.(jpg|jpeg|png|gif|webp|avif|heic|heif|svg|bmp|tiff|tif|ico|jfif)$/i;

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const isImageMime = file.mimetype && file.mimetype.startsWith("image/");
  const isImageExt = ALLOWED_EXTENSIONS.test(ext);

  if (isImageMime || isImageExt) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
});