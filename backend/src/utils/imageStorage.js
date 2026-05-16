const fs = require("fs");
const multer = require("multer");
const path = require("path");

function sanitizeFilename(name) {
  return String(name || "image").replace(/[^\w.\-]+/g, "_");
}

function storageMode() {
  const cloudinaryConfigured =
    Boolean(process.env.CLOUDINARY_URL?.trim()) ||
    (Boolean(process.env.CLOUDINARY_CLOUD_NAME?.trim()) &&
      Boolean(process.env.CLOUDINARY_API_KEY?.trim()) &&
      Boolean(process.env.CLOUDINARY_API_SECRET?.trim()));

  const s3Configured =
    Boolean(process.env.S3_BUCKET?.trim()) &&
    Boolean(process.env.AWS_ACCESS_KEY_ID?.trim()) &&
    Boolean(process.env.AWS_SECRET_ACCESS_KEY?.trim()) &&
    Boolean(process.env.AWS_REGION?.trim());

  if (cloudinaryConfigured) return "cloudinary";
  if (s3Configured) return "s3";
  return "disk";
}

function uploadsDir() {
  return path.join(__dirname, "../../uploads");
}

/** Multer instance: disk or memory depending on storage mode. */
function createProductImageUpload() {
  const mode = storageMode();
  if (mode === "disk") {
    const dir = uploadsDir();
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return multer({
      storage: multer.diskStorage({
        destination: (_req, _file, cb) => cb(null, dir),
        filename: (_req, file, cb) =>
          cb(null, `${Date.now()}-${sanitizeFilename(file.originalname)}`),
      }),
      limits: {
        fileSize: Number(process.env.MAX_UPLOAD_MB || 8) * 1024 * 1024,
      },
    });
  }

  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: Number(process.env.MAX_UPLOAD_MB || 8) * 1024 * 1024,
    },
  });
}

function configureCloudinary() {
  const cloudinary = require("cloudinary").v2;
  const raw = process.env.CLOUDINARY_URL?.trim();
  if (raw) {
    try {
      const u = new URL(raw);
      cloudinary.config({
        cloud_name: u.hostname,
        api_key: decodeURIComponent(u.username),
        api_secret: decodeURIComponent(u.password),
        secure: true,
      });
      return cloudinary;
    } catch (_) {
      /* fall through */
    }
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

async function uploadBufferToCloudinary(buffer, originalname) {
  const cloudinary = configureCloudinary();
  const folder = process.env.CLOUDINARY_FOLDER?.trim() || "oasis-products";

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        public_id: `${Date.now()}-${sanitizeFilename(originalname).replace(/\.[^.]+$/, "")}`,
      },
      (err, result) => {
        if (err) reject(err);
        else resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });
}

function publicS3ObjectUrl(key) {
  const base = (
    process.env.S3_PUBLIC_BASE_URL?.trim() ||
    `https://${process.env.S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com`
  ).replace(/\/$/, "");
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  return `${base}/${encodedKey}`;
}

async function uploadBufferToS3(buffer, mimetype, originalname) {
  const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");

  const prefix = (process.env.S3_KEY_PREFIX || "products").replace(/^\/+|\/+$/g, "");
  const key = `${prefix}/${Date.now()}-${sanitizeFilename(originalname)}`;

  const client = new S3Client({ region: process.env.AWS_REGION });

  await client.send(
    new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimetype || "application/octet-stream",
    }),
  );

  return publicS3ObjectUrl(key);
}

/**
 * After multer runs: returns DB value for Product.image (absolute HTTPS URL or /uploads/... path).
 */
async function persistProductImage(file) {
  if (!file) return null;

  const mode = storageMode();

  if (mode === "disk") {
    return `/uploads/${file.filename}`;
  }

  if (mode === "cloudinary") {
    return uploadBufferToCloudinary(file.buffer, file.originalname);
  }

  if (mode === "s3") {
    return uploadBufferToS3(file.buffer, file.mimetype, file.originalname);
  }

  return null;
}

module.exports = {
  storageMode,
  createProductImageUpload,
  persistProductImage,
};
