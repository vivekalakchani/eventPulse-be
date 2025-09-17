const multer = require("multer");
const path = require("path");
const { S3Client } = require("@aws-sdk/client-s3");
const multerS3 = require("multer-s3");

const SECRETACCESSKEY = process.env.SECRETACCESSKEY;
const ACCESSKEY_ID = process.env.ACCESSKEY_ID;
const REGION = process.env.REGION;
const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME;

const s3 = new S3Client({
  credentials: {
    secretAccessKey: SECRETACCESSKEY,
    accessKeyId: ACCESSKEY_ID,
  },
  region: REGION,
});

const storage = multerS3({
  s3: s3,
  bucket: S3_BUCKET_NAME,
  contentType: multerS3.AUTO_CONTENT_TYPE,
  metadata: function (req, file, cb) {
    cb(null, { fieldName: file.fieldname });
  },
  key: function (req, file, cb) {
    const extname = path.extname(file.originalname).toLowerCase();
    let uploadPath;

    if ([".mp4", ".mov", ".avi", ".mkv", ".wmv", ".webm"].includes(extname)) {
      uploadPath = `sessions/videos/${Date.now().toString()}-${file.originalname}`;
    } else if (
      [".jpeg", ".jpg", ".png", ".gif", ".bmp", ".tiff"].includes(extname)
    ) {
      uploadPath = `sessions/banner/${Date.now().toString()}-${file.originalname}`;
    } else {
      return cb(new Error("Error: Only images and videos are allowed!"));
    }

    cb(null, uploadPath);
  },
});

const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    const extname = path.extname(file.originalname).toLowerCase();
    const validExtensions = [
      ".jpeg",
      ".jpg",
      ".png",
      ".gif",
      ".bmp",
      ".tiff",
      ".mp4",
      ".mov",
      ".avi",
      ".mkv",
      ".wmv",
      ".webm",
    ];

    if (validExtensions.includes(extname)) {
      return cb(null, true);
    } else {
      return cb(new Error("Error: Only images and videos are allowed!"));
    }
  },
});

const uploadMiddleWare = upload;

module.exports = uploadMiddleWare;
