import express from 'express';
import Product from '../models/Product.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler, HttpError, parseInteger, requireObjectId } from '../utils/http.js';

const router = express.Router();
const PRODUCT_FIELDS = ['sku', 'name', 'description', 'price', 'category', 'stock', 'imageUrl'];

function validateProductInput(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Product data must be an object.');
  }

  for (const field of Object.keys(body)) {
    if (!PRODUCT_FIELDS.includes(field)) {
      throw new HttpError(400, `Unknown product field: ${field}.`);
    }
  }
  if (partial && Object.keys(body).length === 0) {
    throw new HttpError(400, 'Provide at least one product field to update.');
  }

  const input = {};
  for (const field of PRODUCT_FIELDS) {
    if (!(field in body)) {
      if (field === 'sku') continue;
      if (!partial) throw new HttpError(400, `${field} is required.`);
      continue;
    }

    const value = body[field];
    if (['sku', 'name', 'description', 'category', 'imageUrl'].includes(field)) {
      if (typeof value !== 'string' || !value.trim()) {
        throw new HttpError(400, `${field} must be a non-empty string.`);
      }
      input[field] = field === 'sku' ? value.trim().toUpperCase() : value.trim();
    } else if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new HttpError(400, `${field} must be a number.`);
    } else if (value < 0 || (field === 'stock' && !Number.isInteger(value))) {
      throw new HttpError(400, `${field} must be ${field === 'stock' ? 'a non-negative integer' : 'non-negative'}.`);
    } else {
      input[field] = value;
    }
  }

  if ('imageUrl' in input) {
    try {
      if (!['http:', 'https:'].includes(new URL(input.imageUrl).protocol)) {
        throw new Error();
      }
    } catch {
      throw new HttpError(400, 'imageUrl must be a valid HTTP or HTTPS URL.');
    }
  }
  return input;
}

router.post(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const product = await Product.create(validateProductInput(req.body));
    return res.status(201).json({ product });
  }),
);

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await Product.distinct('category');
    return res.json({ categories: categories.sort((left, right) => left.localeCompare(right)) });
  }),
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = req.query.page === undefined ? 1 : parseInteger(req.query.page, { name: 'page', min: 1 });
    const limit = req.query.limit === undefined ? 12 : parseInteger(req.query.limit, { name: 'limit', min: 1, max: 100 });
    const minPrice = req.query.minPrice === undefined
      ? undefined
      : typeof req.query.minPrice === 'string' && req.query.minPrice.trim()
        ? Number(req.query.minPrice)
        : NaN;
    const maxPrice = req.query.maxPrice === undefined
      ? undefined
      : typeof req.query.maxPrice === 'string' && req.query.maxPrice.trim()
        ? Number(req.query.maxPrice)
        : NaN;
    if ((minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0)) ||
        (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0))) {
      throw new HttpError(400, 'Price filters must be non-negative numbers.');
    }
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new HttpError(400, 'minPrice cannot be greater than maxPrice.');
    }

    const filter = {};
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof (req.query.search ?? req.query.name) === 'string'
      ? String(req.query.search ?? req.query.name).trim()
      : '';
    if (category) filter.category = category;
    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escapedSearch, $options: 'i' } },
        { sku: { $regex: escapedSearch, $options: 'i' } },
      ];
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = minPrice;
      if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }

    const [products, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1, _id: 1 }).skip((page - 1) * limit).limit(limit),
      Product.countDocuments(filter),
    ]);
    return res.json({ products, page, limit, total, pages: Math.ceil(total / limit) });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const product = await Product.findById(requireObjectId(req.params.id, 'product id'));
    if (!product) throw new HttpError(404, 'Product not found.');
    return res.json({ product });
  }),
);

router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const productId = requireObjectId(req.params.id, 'product id');
    const product = await Product.findByIdAndUpdate(
      productId,
      { $set: validateProductInput(req.body, { partial: true }) },
      { new: true, runValidators: true },
    );
    if (!product) throw new HttpError(404, 'Product not found.');
    return res.json({ product });
  }),
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const product = await Product.findByIdAndDelete(requireObjectId(req.params.id, 'product id'));
    if (!product) throw new HttpError(404, 'Product not found.');
    return res.json({ message: 'Product deleted successfully.' });
  }),
);

export default router;
