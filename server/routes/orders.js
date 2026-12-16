import express from 'express';
import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler, HttpError, parseInteger, requireObjectId, roundToCents } from '../utils/http.js';

const router = express.Router();
router.use(authenticate);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const session = await mongoose.startSession();
    let order;
    try {
      await session.withTransaction(async () => {
        const cart = await Cart.findOne({ user: req.user._id }).session(session);
        if (!cart?.items.length) throw new HttpError(400, 'Your cart is empty.');

        const orderItems = [];
        let totalAmount = 0;
        for (const cartItem of cart.items) {
          const product = await Product.findOneAndUpdate(
            { _id: cartItem.product, stock: { $gte: cartItem.quantity } },
            { $inc: { stock: -cartItem.quantity } },
            { new: true, session },
          );
          if (!product) {
            throw new HttpError(409, 'One or more cart items are unavailable in the requested quantity.');
          }
          const price = product.price;
          orderItems.push({
            product: product._id,
            productName: product.name,
            quantity: cartItem.quantity,
            price,
          });
          totalAmount = roundToCents(totalAmount + roundToCents(price * cartItem.quantity));
        }

        [order] = await Order.create(
          [{ customer: req.user._id, items: orderItems, totalAmount, status: 'Processing' }],
          { session },
        );
        await Cart.deleteOne({ user: req.user._id }, { session });
      });
    } finally {
      await session.endSession();
    }

    return res.status(201).json({ message: 'Order placed successfully.', order });
  }),
);

router.get(
  '/my-orders',
  asyncHandler(async (req, res) => {
    const page = req.query.page === undefined ? 1 : parseInteger(req.query.page, { name: 'page', min: 1 });
    const limit = req.query.limit === undefined ? 12 : parseInteger(req.query.limit, { name: 'limit', min: 1, max: 100 });
    const [orders, total] = await Promise.all([
      Order.find({ customer: req.user._id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Order.countDocuments({ customer: req.user._id }),
    ]);
    return res.json({ orders, page, limit, total, pages: Math.ceil(total / limit) });
  }),
);

router.get(
  '/',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const page = req.query.page === undefined ? 1 : parseInteger(req.query.page, { name: 'page', min: 1 });
    const limit = req.query.limit === undefined ? 20 : parseInteger(req.query.limit, { name: 'limit', min: 1, max: 100 });
    const [orders, total] = await Promise.all([
      Order.find()
        .populate('customer', 'name email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Order.countDocuments(),
    ]);
    return res.json({ orders, page, limit, total, pages: Math.ceil(total / limit) });
  }),
);

router.patch(
  '/:id/status',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, 'order id');
    const { status } = req.body || {};
    if (!ORDER_STATUSES.includes(status)) {
      throw new HttpError(400, `status must be one of: ${ORDER_STATUSES.join(', ')}.`);
    }
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true, runValidators: true },
    );
    if (!order) throw new HttpError(404, 'Order not found.');
    return res.json({ order });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const order = await Order.findById(requireObjectId(req.params.id, 'order id'));
    if (!order) throw new HttpError(404, 'Order not found.');
    if (req.user.role !== 'admin' && order.customer.toString() !== req.user._id.toString()) {
      throw new HttpError(403, 'You do not have permission to view this order.');
    }
    return res.json({ order });
  }),
);

export default router;
