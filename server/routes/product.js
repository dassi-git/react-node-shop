const express = require("express")
const router = express.Router()
const verifyJWT = require("../middleware/verifyJwt")
const admin = require("../middleware/admin")

const productController = require("../controllers/productController")
const multer = require('multer')
const path = require('path')

// The online demo runs on a serverless host with a read-only file system,
// so uploaded images could not be saved there. Uploads are turned off in the demo.
const isServerlessDemo = Boolean(process.env.VERCEL)

// ensure uploads directory exists
const fs = require('fs')
const uploadsDir = path.join(__dirname, '..', 'public', 'uploads')
if (!isServerlessDemo && !fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true })

const imageExtensions = {
	'image/jpeg': '.jpg',
	'image/png': '.png',
	'image/webp': '.webp'
}

const storage = multer.diskStorage({
	destination: function (req, file, cb) {
		cb(null, uploadsDir)
	},
	filename: function (req, file, cb) {
		const unique = Date.now() + '-' + Math.round(Math.random() * 1E9)
		cb(null, unique + imageExtensions[file.mimetype])
	}
})
const upload = multer({
	storage: isServerlessDemo ? multer.memoryStorage() : storage,
	limits: { fileSize: 5 * 1024 * 1024, files: 8 },
	fileFilter: (req, file, cb) => {
		if (isServerlessDemo) {
			const error = new Error('Image upload is disabled in the online demo.')
			error.statusCode = 400
			return cb(error)
		}
		if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
			return cb(new Error('Only JPEG, PNG and WebP images are supported.'))
		}
		cb(null, true)
	}
})

router.get("/", productController.getAllProducts)

// Development-only seed endpoint to insert example products
if (process.env.NODE_ENV === 'development') {
	router.get('/seed', async (req, res) => {
		try {
			const Product = require('../models/Product')
			const existingCount = await Product.countDocuments()
			if (existingCount > 0) {
				return res.json({ created: [], message: 'Products already exist; nothing was changed.' })
			}
			const sample = [
				{ name: 'Sample Product A', price: 9.99, body: 'Example A', productExist: 'INSTOCK', image: '' },
				{ name: 'Sample Product B', price: 19.99, body: 'Example B', productExist: 'LOWSTOCK', image: '' },
				{ name: 'Sample Product C', price: 29.99, body: 'Example C', productExist: 'OUTOFSTOCK', image: '' }
			]
			const created = await Product.insertMany(sample)
			return res.json({ created })
		} catch (err) {
			console.error(err)
			return res.status(500).json({ message: 'Seed failed' })
		}
	})
}

router.get("/:id", productController.getId)

router.delete("/:id", [verifyJWT, admin], productController.deleteProduct)
const imageUpload = upload.fields([
	{ name: 'imageFile', maxCount: 1 },
	{ name: 'imageFiles', maxCount: 7 }
])
router.put("/", [verifyJWT, admin, imageUpload], productController.updateProduct)
router.post("/", [verifyJWT, admin, imageUpload], productController.creatProduct)

module.exports = router
