import express from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler, roundToCents } from '../utils/http.js';

const router = express.Router();
const DAY_IN_MS = 24 * 60 * 60 * 1000;

function percentageChange(current, previous) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

router.get(
  '/overview',
  authenticate,
  authorize('admin'),
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const currentPeriodStart = new Date(now.getTime() - 30 * DAY_IN_MS);
    const previousPeriodStart = new Date(now.getTime() - 60 * DAY_IN_MS);
    const [
      revenue,
      orderCount,
      productCount,
      currentProductCount,
      previousProductCount,
      pendingOrderCount,
      customerCount,
      recentOrders,
      lowStockProducts,
      orderPeriods,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.countDocuments(),
      Product.countDocuments(),
      Product.countDocuments({ createdAt: { $gte: currentPeriodStart } }),
      Product.countDocuments({
        createdAt: { $gte: previousPeriodStart, $lt: currentPeriodStart },
      }),
      Order.countDocuments({ status: { $in: ['Pending', 'Processing'] } }),
      User.countDocuments({ role: 'customer' }),
      Order.find()
        .populate('customer', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
      Product.find({ stock: { $lte: 5 } }).sort({ stock: 1, name: 1 }).limit(6),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: previousPeriodStart },
            status: { $ne: 'Cancelled' },
          },
        },
        {
          $group: {
            _id: {
              $cond: [{ $gte: ['$createdAt', currentPeriodStart] }, 'current', 'previous'],
            },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
      ]),
    ]);

    const periods = Object.fromEntries(orderPeriods.map((period) => [period._id, period]));
    const current = periods.current || { revenue: 0, orders: 0 };
    const previous = periods.previous || { revenue: 0, orders: 0 };

    return res.json({
      metrics: {
        revenue: {
          value: roundToCents(revenue[0]?.total || 0),
          trend: percentageChange(current.revenue, previous.revenue),
        },
        orders: {
          value: orderCount,
          trend: percentageChange(current.orders, previous.orders),
        },
        products: {
          value: productCount,
          trend: percentageChange(currentProductCount, previousProductCount),
        },
        pendingOrders: { value: pendingOrderCount },
      },
      customerCount,
      recentOrders,
      lowStockProducts,
    });
  }),
);

export default router;
