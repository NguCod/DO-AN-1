import 'dotenv/config'
import express, { Request } from 'express'
import cors from 'cors'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import rateLimit from 'express-rate-limit'
import cloudinary from './config/cloudinary'
import { CloudinaryStorage } from 'multer-storage-cloudinary'
import { handleChatMessage } from './ai/llmService'
import { parsePriceRange, parsePriceToVND } from './utils/priceParser'

// Backward-compatible wrapper: always use the upper endpoint.
function parsePrice(priceStr: string): number {
  const price = parsePriceToVND(priceStr)
  return Number.isFinite(price) ? price : 0
}

const app = express()
app.set('trust proxy', 1) // Render uses a single proxy layer
const prisma = new PrismaClient()
const PORT = Number(process.env.PORT) || 3000
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me-' + Date.now()
const UPLOAD_DIR = path.join(__dirname, '../uploads')
const UPLOAD_BASE_URL = process.env.UPLOAD_BASE_URL || `http://localhost:${PORT}`

// Category filter helper
function buildWhere(filters: any) {
  const where: any = {}
  if (filters.category) where.series = { contains: filters.category, mode: 'insensitive' }
  if (filters.brand) where.brand = { name: filters.brand }
  if (filters.search) where.name = { contains: filters.search, mode: 'insensitive' }
  return where
}

// Build product payload from multipart fields (or JSON) + optional uploaded file (Cloudinary)
function buildProductData(req: any) {
  const body = req.body || {}
  const data: any = { ...body }
  data.brandId = Number(body.brandId)
  delete data.imageUrl
  delete data.imagePublicId
  if (body.priceVnd !== undefined && body.priceVnd !== null && body.priceVnd !== '') {
    data.priceVnd = Number(body.priceVnd)
    if (Number.isNaN(data.priceVnd)) data.priceVnd = null
  }

  if (req.file) {
    // multer-storage-cloudinary populates req.file.path and req.file.filename
    data.imageUrl = req.file.path || (req.file as any).secure_url
    data.imagePublicId = req.file.filename || (req.file as any).public_id
  } else if (body.imageUrl) {
    data.imageUrl = body.imageUrl
    data.imagePublicId = body.imagePublicId || null
  } else {
    data.imageUrl = ''
    data.imagePublicId = null
  }
  return data
}

// Auto-compute priceVnd from price string
function autoComputePriceVnd(data: any) {
  if (data.price && typeof data.price === 'string') {
    const priceRange = parsePriceRange(data.price)

    data.priceVnd = priceRange?.maxPriceVnd ?? null
    data.minPriceVnd = priceRange?.minPriceVnd ?? null
    data.maxPriceVnd = priceRange?.maxPriceVnd ?? null
  }
}

function validateProduct(data: any) {
  if (!data.name || !data.price || !data.brandId || Number.isNaN(data.brandId)) {
    return 'Thiếu thông tin bắt buộc (tên, giá, thương hiệu)'
  }

  if (!parsePriceRange(data.price)) {
    return 'Giá sản phẩm không hợp lệ'
  }

  return null
}

// Multer: store uploaded product images in Cloudinary
const cloudStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'badminton-products',
    format: async (_req: Request, _file: Express.Multer.File): Promise<string> => 'png',
    public_id: (_req: Request, file: Express.Multer.File): string => `${Date.now()}-${Math.round(Math.random() * 1e9)}`,
  } as any,
})
const upload = multer({
  storage: cloudStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    if (file.mimetype.startsWith('image/')) cb(null, true)
    else cb(new Error('Chỉ chấp nhận file ảnh'))
  },
})

const FRONTEND_URLS = (process.env.FRONTEND_URLS || process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map(u => u.trim()).filter(Boolean)
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || FRONTEND_URLS.includes(origin) || origin.endsWith('.vercel.app')) {
      callback(null, origin || FRONTEND_URLS[0] || '*')
    } else {
      console.warn('[CORS] Rejected origin:', origin, '| allowed:', FRONTEND_URLS)
      callback(new Error('Not allowed by CORS'))
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}))
app.use(express.json({ limit: '10mb' }))
app.use('/uploads', express.static(UPLOAD_DIR))

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 requests per windowMs
  message: { error: 'Quá nhiều yêu cầu đăng nhập, vui lòng thử lại sau 15 phút' },
  standardHeaders: true,
  legacyHeaders: false,
})

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 registrations per windowMs
  message: { error: 'Quá nhiều lần đăng ký, vui lòng thử lại sau 15 phút' },
  standardHeaders: true,
  legacyHeaders: false,
})

const chatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // limit each IP to 20 chat requests per minute
  message: { error: 'Quá nhiều tin nhắn, vui lòng thử lại sau 1 phút' },
  standardHeaders: true,
  legacyHeaders: false,
})

// --- Public API ---
app.get('/api/products', async (req, res) => {
  const { brand, series, search, category } = req.query
  const where: any = {}
  if (brand) where.brand = { name: brand as string }
  if (series) where.series = { contains: series as string, mode: 'insensitive' }
  if (search) {
    const s = search as string
    where.OR = [
      { name: { contains: s, mode: 'insensitive' } },
      { series: { contains: s, mode: 'insensitive' } },
      { brand: { name: { contains: s, mode: 'insensitive' } } },
    ]
  }
  if (category) {
    if (category === 'vot') {
      where.OR = [
        { category: { not: 'cau' } },
        { category: null },
      ]
    } else if (category === 'qua' || category === 'cau') {
      where.category = 'cau'
    } else {
      where.series = { contains: category as string, mode: 'insensitive' }
    }
  }
  const products = await prisma.product.findMany({
    where,
    include: { brand: true },
    orderBy: { id: 'asc' },
  })
  res.json(products)
})

app.get('/api/products/:id', async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { id: Number(req.params.id) },
    include: { brand: true },
  })
  if (!product) return res.status(404).json({ error: 'Product not found' })
  res.json(product)
})

app.get('/api/brands', async (_req, res) => {
  const brands = await prisma.brand.findMany({ include: { _count: { select: { products: true } } } })
  res.json(brands)
})

// --- AI Chat ---
app.post('/api/chat', chatLimiter, async (req, res) => {
  const { message, history = [], budget } = req.body
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Thiếu message' })
  }
  try {
    const response = await handleChatMessage(message, history, { budget: budget ? Number(budget) : undefined })
    // Never send an empty 200 body to the frontend.
    if (!response || typeof response.message !== 'string' || !response.message.trim()) {
      return res.json({ message: 'Xin lỗi, không thể tạo câu trả lời lần này. Bạn vui lòng thử lại nhé.', products: [] })
    }
    res.json(response)
  } catch (e: any) {
    res.status(500).json({ error: 'Lỗi khi xử lý yêu cầu AI' })
  }
})

// --- Customer Auth ---
const SALT_ROUNDS = 10

async function hashPassword(pwd: string): Promise<string> {
  return bcrypt.hash(pwd, SALT_ROUNDS)
}

async function comparePassword(pwd: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(pwd, hash)
  } catch {
    return pwd === hash // fallback for legacy plaintext entries
  }
}

app.post('/api/auth/register', registerLimiter, async (req, res) => {
  const { email, name, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email và mật khẩu là bắt buộc' })
  const trimmedEmail = String(email).trim().toLowerCase()
  const trimmedName = String(name || email).trim()
  if (trimmedEmail.length < 3 || !trimmedEmail.includes('@')) return res.status(400).json({ error: 'Email không hợp lệ' })
  if (String(password).length < 6) return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự' })
  try {
    const existing = await prisma.user.findUnique({ where: { email: trimmedEmail } })
    if (existing) return res.status(400).json({ error: 'Email đã tồn tại' })
    const hashed = await hashPassword(password)
    const user = await prisma.user.create({ data: { email: trimmedEmail, name: trimmedName, password: hashed } })
    const token = jwt.sign({ userId: user.id, email: user.email, role: user.role }, SECRET, { expiresIn: '24h' })
    res.json({ token, userId: user.id, email: user.email, role: user.role })
  } catch (e: any) {
    res.status(500).json({ error: 'Đăng ký thất bại' })
  }
})

app.post('/api/auth/login', authLimiter, async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email và mật khẩu là bắt buộc' })
  const user = await prisma.user.findUnique({ where: { email: String(email).trim().toLowerCase() } })
  if (!user || !(await comparePassword(String(password), user.password))) return res.status(401).json({ error: 'Sai email hoặc mật khẩu' })
  const token = jwt.sign({ userId: user.id, email: user.email, role: user.role }, SECRET, { expiresIn: '24h' })
  res.json({ token, userId: user.id, email: user.email, role: user.role })
})

// --- Admin Auth ---
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin'
const DEFAULT_ADMIN_HASH = '$2b$10$5QZFp35ZbcUrtzTA80MuL.jN.mwdXn8HFe6fVe6/D7D7/1/KVaHXO'
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || DEFAULT_ADMIN_HASH

app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body
  const strUser = String(username || '').trim().toLowerCase()
  if (strUser === ADMIN_USERNAME.toLowerCase()) {
    if (await comparePassword(String(password), ADMIN_PASSWORD_HASH)) {
      const token = jwt.sign({ username: ADMIN_USERNAME, role: 'admin' }, SECRET, { expiresIn: '24h' })
      return res.json({ token, username: ADMIN_USERNAME, role: 'admin' })
    }
  }
  const dbUser = await prisma.user.findUnique({ where: { email: strUser } })
  if (dbUser && dbUser.role === 'admin' && (await comparePassword(String(password), dbUser.password))) {
    const token = jwt.sign({ userId: dbUser.id, email: dbUser.email, role: 'admin' }, SECRET, { expiresIn: '24h' })
    return res.json({ token, username: dbUser.email, role: 'admin' })
  }
  return res.status(401).json({ error: 'Sai tài khoản hoặc mật khẩu' })
})

const authMiddleware = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) return res.status(401).json({ error: 'Chưa đăng nhập' })
  try {
    req.user = jwt.verify(authHeader.split(' ')[1], SECRET) as any
    next()
  } catch {
    res.status(401).json({ error: 'Token không hợp lệ' })
  }
}

const adminMiddleware = (req: any, res: any, next: any) => {
  authMiddleware(req, res, () => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Không có quyền truy cập' })
    next()
  })
}

// --- Admin Product CRUD ---
app.get('/api/admin/products', adminMiddleware, async (req: any, res: any) => {
  const { page = '1', limit = '50', search, brand, series } = req.query
  const skip = (Number(page) - 1) * Number(limit)
  const take = Number(limit)
  const where: any = {}
  if (search) where.name = { contains: search as string, mode: 'insensitive' }
  if (brand) where.brand = { name: brand as string }
  if (series) where.series = { contains: series as string, mode: 'insensitive' }
  const [products, total] = await Promise.all([
    prisma.product.findMany({ where, include: { brand: true }, skip, take, orderBy: { id: 'desc' } }),
    prisma.product.count({ where }),
  ])
  res.json({ products, total, page: Number(page), totalPages: Math.ceil(total / take) })
})

app.post('/api/admin/products', adminMiddleware, (req: any, res: any, next: any) => {
  upload.single('image')(req, res, (err: any) => {
    if (err) {
      console.error('Multer upload error:', err)
      return res.status(400).json({ error: 'Lỗi upload ảnh: ' + (err.message || err) })
    }
    next()
  })
}, async (req: any, res: any) => {
  const data = buildProductData(req)
  autoComputePriceVnd(data)
  const err = validateProduct(data)
  if (err) {
    console.error('DEBUG POST products: data.imageUrl=', data.imageUrl, '| req.file=', req.file ? { path: req.file.path, filename: req.file.filename, size: req.file.size } : undefined, '| body=', JSON.stringify(req.body).slice(0, 300))
    return res.status(400).json({ error: err })
  }
  try {
    const product = await prisma.product.create({ data, include: { brand: true } })
    res.json({ ...product, uploaded: !!req.file })
  } catch (e: any) {
    console.error('Create product error:', e?.message?.split('\n').pop(), e?.message?.split('\n')[0] || '')
    if (req.file?.public_id) cloudinary.uploader.destroy(req.file.public_id).catch(() => {})
    res.status(400).json({ error: 'Tạo sản phẩm thất bại: ' + (e?.message?.split('\n').pop() || 'lỗi không xác định') })
  }
})

app.put('/api/admin/products/:id', adminMiddleware, (req: any, res: any, next: any) => {
  upload.single('image')(req, res, (err: any) => {
    if (err) {
      console.error('Multer update upload error:', err)
      return res.status(400).json({ error: 'Lỗi upload ảnh: ' + (err.message || err) })
    }
    next()
  })
}, async (req: any, res: any) => {
  const id = Number(req.params.id)
  const data = buildProductData(req)
  autoComputePriceVnd(data)
  const err = validateProduct(data)
  if (err) return res.status(400).json({ error: err })
  try {
    // Save old public id so we can clean up the replaced image only after DB success
    const old = await prisma.product.findUnique({ where: { id }, select: { imagePublicId: true, imageUrl: true } })
    const product = await prisma.product.update({ where: { id }, data, include: { brand: true } })

    // If we replaced a Cloudinary image, delete the old one now (best effort)
    if (old?.imagePublicId && product.imagePublicId && old.imagePublicId !== product.imagePublicId) {
      cloudinary.uploader.destroy(old.imagePublicId).catch(() => {})
    }

    res.json({ ...product, uploaded: !!req.file })
  } catch (e: any) {
    res.status(400).json({ error: 'Cập nhật thất bại: ' + (e?.message?.split('\n').pop() || 'lỗi không xác định') })
  }
})

app.delete('/api/admin/products/:id', adminMiddleware, async (req, res) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: Number(req.params.id) } })
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy sản phẩm' })
    await prisma.product.delete({ where: { id: Number(req.params.id) } })
    // Only delete the Cloudinary image after the DB record is gone
    if (existing.imagePublicId) {
      cloudinary.uploader.destroy(existing.imagePublicId).catch(() => {})
    }
    res.json({ ok: true })
  } catch (e: any) {
    res.status(404).json({ error: 'Không tìm thấy sản phẩm' })
  }
})

// --- Admin Brand CRUD ---
app.get('/api/admin/brands', adminMiddleware, async (_req, res) => {
  const brands = await prisma.brand.findMany({ include: { _count: { select: { products: true } } } })
  res.json(brands)
})

app.post('/api/admin/brands', adminMiddleware, async (req, res) => {
  const { name, slug } = req.body
  if (!name) return res.status(400).json({ error: 'Tên thương hiệu là bắt buộc' })
  const brand = await prisma.brand.create({ data: { name, slug: slug || name.toLowerCase() } })
  res.json(brand)
})

app.put('/api/admin/brands/:id', adminMiddleware, async (req, res) => {
  const brand = await prisma.brand.update({ where: { id: Number(req.params.id) }, data: req.body })
  res.json(brand)
})

app.delete('/api/admin/brands/:id', adminMiddleware, async (req, res) => {
  const count = await prisma.product.count({ where: { brandId: Number(req.params.id) } })
  if (count > 0) return res.status(400).json({ error: 'Thương hiệu này đang có sản phẩm, không thể xoá' })
  await prisma.brand.delete({ where: { id: Number(req.params.id) } })
  res.json({ ok: true })
})

// --- Admin User CRUD ---
app.get('/api/admin/users', adminMiddleware, async (_req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  })
  res.json(users)
})

app.delete('/api/admin/users/:id', adminMiddleware, async (req, res) => {
  await prisma.user.delete({ where: { id: Number(req.params.id) } })
  res.json({ ok: true })
})

// --- Stats ---
async function getStats() {
  const [productCount, brandCount, seriesGroups] = await Promise.all([
    prisma.product.count(),
    prisma.brand.count(),
    prisma.product.groupBy({ by: ['series'], _count: true }),
  ])
  return {
    totalProducts: productCount,
    totalBrands: brandCount,
    totalSeries: seriesGroups.length,
    topBrands: [],
  }
}

app.get('/api/admin/stats', adminMiddleware, async (_req, res) => {
  res.json(await getStats())
})

app.get('/api/public/stats', async (_req, res) => {
  res.json(await getStats())
})

// --- Health check ---
app.get('/health', async (_req, res) => {
  let dbStatus = 'disconnected'
  try {
    await prisma.$queryRaw`SELECT 1`
    dbStatus = 'connected'
  } catch {
    dbStatus = 'disconnected'
  }
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: dbStatus,
  })
})

// Multer / file-filter errors -> readable JSON instead of HTML 500
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error('Express error middleware:', err?.stack || err?.message || err)
  res.status(400).json({ error: err?.message || 'Lỗi upload' })
})

// Generic unhandled error handler
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error('Unhandled error:', err)
  res.status(500).json({ error: 'Lỗi máy chủ nội bộ' })
})

// --- Cart API ---
app.post('/api/cart/items', authMiddleware, async (req: any, res: any) => {
  const { productId, quantity = 1 } = req.body
  const userId = req.user.userId
  if (!userId) return res.status(401).json({ error: 'Cần đăng nhập để thêm giỏ hàng' })
  let cart = await prisma.cart.findUnique({ where: { userId } })
  if (!cart) cart = await prisma.cart.create({ data: { userId } })
  const product = await prisma.product.findUnique({ where: { id: Number(productId) } })
  if (!product) return res.status(404).json({ error: 'Sản phẩm không tồn tại' })
  const existing = await prisma.cartItem.findFirst({ where: { cartId: cart.id, productId: Number(productId) } })
  if (existing) {
    await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: existing.quantity + Number(quantity) } })
  } else {
    await prisma.cartItem.create({ data: { cartId: cart.id, productId: Number(productId), quantity: Number(quantity), priceAtTime: product.price } })
  }
  const updated = await prisma.cart.findUnique({ where: { userId }, include: { items: { include: { product: true } } } })
  res.json(updated)
})

app.get('/api/cart', authMiddleware, async (req: any, res: any) => {
  const userId = req.user.userId
  if (!userId) return res.status(401).json({ error: 'Cần đăng nhập' })
  const cart = await prisma.cart.findUnique({ where: { userId }, include: { items: { include: { product: true } } } })
  res.json(cart || { items: [] })
})

app.delete('/api/cart/items/:itemId', authMiddleware, async (req: any, res: any) => {
  try {
    await prisma.cartItem.delete({ where: { id: Number(req.params.itemId) } })
    res.json({ ok: true })
  } catch {
    res.status(404).json({ error: 'Không tìm thấy sản phẩm trong giỏ' })
  }
})

app.patch('/api/cart/items/:itemId', authMiddleware, async (req: any, res: any) => {
  const itemId = Number(req.params.itemId)
  const newQty = Number(req.body?.quantity)
  const userId = req.user.userId
  if (!userId) return res.status(401).json({ error: 'Cần đăng nhập' })
  if (!Number.isInteger(newQty) || newQty <= 0) return res.status(400).json({ error: 'Số lượng không hợp lệ' })
  const item = await prisma.cartItem.findFirst({ where: { id: itemId } })
  if (!item) return res.status(404).json({ error: 'Không tìm thấy sản phẩm trong giỏ' })
  const cart = await prisma.cart.findUnique({ where: { id: item.cartId } })
  if (!cart || cart.userId !== userId) return res.status(403).json({ error: 'Không có quyền' })
  await prisma.cartItem.update({ where: { id: itemId }, data: { quantity: newQty } })
  const updated = await prisma.cart.findUnique({ where: { userId }, include: { items: { include: { product: true } } } })
  res.json(updated)
})

// --- Order API ---
app.post('/api/orders', authMiddleware, async (req: any, res: any) => {
  const userId = req.user.userId
  if (!userId) return res.status(401).json({ error: 'Cần đăng nhập' })
  const shippingAddress = typeof req.body?.shippingAddress === 'string' ? req.body.shippingAddress.trim() : undefined
  if (shippingAddress !== undefined && shippingAddress.length === 0) return res.status(400).json({ error: 'Địa chỉ giao hàng không hợp lệ' })
  const cart = await prisma.cart.findUnique({ where: { userId }, include: { items: { include: { product: true } } } })
  if (!cart || cart.items.length === 0) return res.status(400).json({ error: 'Giỏ hàng trống' })
  const totalAmount = cart.items.reduce((sum: number, item: any) => {
    const price = parsePrice(item.priceAtTime)
    return sum + price * item.quantity
  }, 0).toString()
  const order = await prisma.order.create({
    data: {
      userId,
      totalAmount,
      status: 'pending',
      shippingAddress: shippingAddress || null,
      items: { create: cart.items.map((item: any) => ({ productId: item.productId, quantity: item.quantity, priceAtTime: item.priceAtTime })) },
    },
    include: { items: { include: { product: true } } },
  })
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } })
  res.json(order)
})

app.get('/api/orders', authMiddleware, async (req: any, res: any) => {
  const userId = req.user.userId
  if (!userId) return res.status(401).json({ error: 'Cần đăng nhập' })
  const orders = await prisma.order.findMany({ where: { userId }, include: { items: { include: { product: true } } }, orderBy: { createdAt: 'desc' } })
  res.json(orders)
})

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
