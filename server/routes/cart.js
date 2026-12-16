import express from 'express';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler, HttpError, parseInteger, requireObjectId, roundToCents } from '../utils/http.js';

const router = express.Router();
router.use(authenticate);

async function getCartResponse(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (cart && cart.items.some((item) => !item.product)) {
    cart.items = cart.items.filter((item) => item.product);
    await cart.save();
  }
  const items = (cart?.items || []).flatMap((item) => {
    const product = item.product;
    if (!product) return [];
    return [{
      product: {
        id: product._id.toString(),
        name: product.name,
        imageUrl: product.imageUrl,
        price: product.price,
        stock: product.stock,
      },
      quantity: item.quantity,
      lineTotal: roundToCents(product.price * item.quantity),
    }];
  });
  const total = roundToCents(items.reduce((sum, item) => sum + item.lineTotal, 0));
  return { items, total, totalCartValue: total };
}

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const productId = requireObjectId(req.body?.productId, 'product id');
    const quantity = req.body?.quantity === undefined
      ? 1
      : parseInteger(String(req.body.quantity), { name: 'quantity', min: 1, max: 10000 });
    const product = await Product.findById(productId);
    if (!product) throw new HttpError(404, 'Product not found.');
    if (product.stock < quantity) throw new HttpError(409, 'The requested quantity is not available.');

    const cart = await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $setOnInsert: { user: req.user._id, items: [] } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    const item = cart.items.find((entry) => entry.product.toString() === productId);
    if (item) {
      if (item.quantity + quantity > product.stock) {
        throw new HttpError(409, 'The requested quantity exceeds available stock.');
      }
      item.quantity += quantity;
    } else {
      cart.items.push({ product: productId, quantity });
    }
    await cart.save();
    return res.status(201).json(await getCartResponse(req.user._id));
  }),
);

router.get(
  '/',
  asyncHandler(async (req, res) => res.json(await getCartResponse(req.user._id))),
);

router.put(
  '/:productId',
  asyncHandler(async (req, res) => {
    const productId = requireObjectId(req.params.productId, 'product id');
    const quantity = parseInteger(String(req.body?.quantity), { name: 'quantity', min: 1, max: 10000 });
    const [cart, product] = await Promise.all([
      Cart.findOne({ user: req.user._id }),
      Product.findById(productId),
    ]);
    if (!cart || !cart.items.some((item) => item.product.toString() === productId)) {
      throw new HttpError(404, 'Cart item not found.');
    }
    if (!product) throw new HttpError(404, 'Product not found.');
    if (quantity > product.stock) throw new HttpError(409, 'The requested quantity exceeds available stock.');

    cart.items.find((item) => item.product.toString() === productId).quantity = quantity;
    await cart.save();
    return res.json(await getCartResponse(req.user._id));
  }),
);

router.delete(
  '/:productId',
  asyncHandler(async (req, res) => {
    const productId = requireObjectId(req.params.productId, 'product id');
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) throw new HttpError(404, 'Cart item not found.');
    cart.items = cart.items.filter((item) => item.product.toString() !== productId);
    await cart.save();
    return res.json(await getCartResponse(req.user._id));
  }),
);

router.delete(
  '/',
  asyncHandler(async (req, res) => {
    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $set: { items: [] } },
      { upsert: true, setDefaultsOnInsert: true },
    );
    return res.json({ items: [], total: 0, totalCartValue: 0 });
  }),
);

export default router;
