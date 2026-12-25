import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import multer from 'multer'
import { v2 as cloudinary } from 'cloudinary'
import { CloudinaryStorage } from 'multer-storage-cloudinary'
import { auth } from '../middleware/auth.js'
import { config } from '../config.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadDir = path.resolve(__dirname, '..', '..', 'uploads')
fs.mkdirSync(uploadDir, { recursive: true })

cloudinary.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
})

const cloudinaryReady = [config.cloudinary.cloudName, config.cloudinary.apiKey, config.cloudinary.apiSecret]
  .every((value) => Boolean(value) && !/^your_/i.test(value))

const storage = cloudinaryReady
  ? new CloudinaryStorage({
      cloudinary,
      params: { folder: 'aurelia/products', resource_type: 'image' },
    })
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadDir),
      filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
    })

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const imageType = /^image\//.test(file.mimetype)
    const imageExt = /\.(png|jpe?g|webp|gif)$/i.test(file.originalname)
    cb(null, imageType || imageExt)
  },
})

const router = express.Router()

router.post('/', auth, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' })
  if (cloudinaryReady) return res.json({ url: req.file.path, publicId: req.file.filename })
  res.json({
    url: `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`,
    publicId: req.file.filename,
  })
})

router.use((err, _req, res, _next) => {
  res.status(err instanceof multer.MulterError ? 400 : 500).json({ error: err.message || 'Upload failed' })
})

export default router