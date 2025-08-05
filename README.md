# 🛠 Cloudinary to Cloudflare R2 Migration Script

This Node.js script automates the migration of images from **Cloudinary** to **Cloudflare R2** using Cloudinary’s Admin API and R2’s S3-compatible API.

---

## ✨ Features

- Fetches all images from your Cloudinary account
- Downloads each image locally (temporarily)
- Uploads each image to your Cloudflare R2 bucket
- Cleans up temporary files after upload
- Logs a mapping of old Cloudinary URLs to new R2 URLs in `migration-log.json`

---

## 📦 Requirements

- Node.js (v14 or higher)
- Cloudinary API credentials
- Cloudflare R2 Access Key & Secret
- Cloudflare R2 Account ID & Bucket

---

## 🚀 Setup

### 1. **Clone or Download This Repo**

```bash
git clone https://github.com/Adejinmi/cloudinary-to-r2-migration.git
cd cloudinary-to-r2-migration
```

### 2. **Install Dependencies**

```bash
npm install
```

### 3. **Create `.env` File**

Create a `.env` file in the root directory and fill in the following:

```env
# Cloudinary credentials
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# R2 credentials
R2_ACCESS_KEY_ID=your_r2_access_key
R2_SECRET_ACCESS_KEY=your_r2_secret_key
R2_BUCKET_NAME=your_r2_bucket
R2_ACCOUNT_ID=your_account_id
```

---

## 🛠 Usage

```bash
node migrate-images.js
```

Once complete, you'll see:

- A `migration-log.json` file containing Cloudinary → R2 URL mappings
- All temporary image files automatically cleaned up

---

## 📝 Output Format (`migration-log.json`)

```json
[
  {
    "public_id": "image1",
    "old_url": "https://res.cloudinary.com/your_cloud/image/upload/v1234/image1.jpg",
    "new_url": "https://<account_id>.r2.cloudflarestorage.com/<bucket_name>/image1.jpg"
  }
]
```

You can use this file to update your app or database references.

---

## ❓ FAQ

### Q: Does this preserve folder structures?

No — all images are uploaded flat to the root of your R2 bucket. You can modify the `uploadToR2()` function to support folder keys if needed.

### Q: Can I serve images with a CDN or custom domain?

Yes — use **Cloudflare Workers** or **Cloudflare Pages Functions** to proxy R2 URLs behind your own domain.

---

## 🧰 Technologies Used

- [Node.js](https://nodejs.org/)
- [Axios](https://github.com/axios/axios)
- [AWS SDK v3](https://github.com/aws/aws-sdk-js-v3) (for R2 S3-compatible API)

---

## 📄 License

MIT © Samuel Adejinmi
