require("dotenv").config();
const fs = require("fs");
const path = require("path");
const axios = require("axios");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");

// Config
const CLOUDINARY_API = `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/resources/image`;
const R2_ENDPOINT = `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
const TEMP_DIR = path.join(__dirname, "temp-images");

// Ensure temp folder exists
if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR);

// AWS SDK S3 Client for R2
const r2 = new S3Client({
  region: "auto",
  endpoint: R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

// Step 1: Fetch Cloudinary image list
async function fetchCloudinaryImages(nextCursor = null, images = []) {
  const auth = {
    username: process.env.CLOUDINARY_API_KEY,
    password: process.env.CLOUDINARY_API_SECRET,
  };

  const params = { max_results: 100 };
  if (nextCursor) params.next_cursor = nextCursor;

  const res = await axios.get(CLOUDINARY_API, { auth, params });

  images.push(...res.data.resources);
  if (res.data.next_cursor) {
    return fetchCloudinaryImages(res.data.next_cursor, images);
  }
  return images;
}

// Step 2: Download image
async function downloadImage(url, outputDir) {
  const fileName = path.basename(url.split("?")[0]);
  const filePath = path.join(outputDir, fileName);

  const res = await axios({ url, method: "GET", responseType: "stream" });
  const writer = fs.createWriteStream(filePath);
  res.data.pipe(writer);

  return new Promise((resolve, reject) => {
    writer.on("finish", () => resolve({ filePath, fileName }));
    writer.on("error", reject);
  });
}

// Step 3: Upload to R2
async function uploadToR2({ filePath, fileName }) {
  const fileBuffer = fs.readFileSync(filePath);
  const contentType = getMimeType(fileName);

  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: fileName,
    Body: fileBuffer,
    ContentType: contentType,
  });

  await r2.send(command);

  return `${R2_ENDPOINT}/${process.env.R2_BUCKET_NAME}/${fileName}`;
}

// Basic MIME type inference
function getMimeType(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".gif") return "image/gif";
  return "application/octet-stream";
}

// Step 4: Full migration
(async () => {
  try {
    const images = await fetchCloudinaryImages();
    console.log(`Found ${images.length} images`);

    const urlMap = [];

    for (const image of images) {
      console.log(`Processing ${image.public_id}...`);

      const downloaded = await downloadImage(image.secure_url, TEMP_DIR);
      const newUrl = await uploadToR2(downloaded);

      urlMap.push({
        public_id: image.public_id,
        old_url: image.secure_url,
        new_url: newUrl,
      });

      fs.unlinkSync(downloaded.filePath); // Clean up
    }

    fs.writeFileSync("migration-log.json", JSON.stringify(urlMap, null, 2));
    console.log("Migration complete. Check migration-log.json for mappings.");
  } catch (err) {
    console.error("Migration failed:", err.message);
  }
})();
