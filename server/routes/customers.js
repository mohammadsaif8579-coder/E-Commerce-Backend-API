import express from 'express';
import User from '../models/User.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler, parseInteger } from '../utils/http.js';

const router = express.Router();
router.use(authenticate, authorize('admin'));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = req.query.page === undefined ? 1 : parseInteger(req.query.page, { name: 'page', min: 1 });
    const limit = req.query.limit === undefined
      ? 20
      : parseInteger(req.query.limit, { name: 'limit', min: 1, max: 100 });
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const filter = { role: 'customer' };
    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escapedSearch, $options: 'i' } },
        { email: { $regex: escapedSearch, $options: 'i' } },
      ];
    }

    const [customers, total] = await Promise.all([
      User.find(filter)
        .select('name email createdAt')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);
    return res.json({ customers, page, limit, total, pages: Math.ceil(total / limit) });
  }),
);

export default router;
