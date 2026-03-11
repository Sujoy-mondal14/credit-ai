const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;
const path = require('path');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configure Multer Storage for Cloudinary
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    // Generate a unique identifier for the file
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).replace('.', ''); // remove dot
    
    // You can specify allowed formats or folders here
    return {
      folder: 'creditintel_documents',
      // Format can be forced, or let Cloudinary auto-detect based on original extension
      // For PDFs and non-images, raw resource_type is sometimes needed, or auto.
      resource_type: 'auto',
      public_id: `${file.fieldname}-${uniqueSuffix}`,
    };
  },
});

const fileFilter = (req, file, cb) => {
  console.log(`Received file for Cloudinary: ${file.originalname} (mimetype: ${file.mimetype})`);
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

module.exports = upload;
