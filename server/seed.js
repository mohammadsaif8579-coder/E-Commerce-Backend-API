import 'dotenv/config';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import Order from './models/Order.js';
import Product from './models/Product.js';
import User from './models/User.js';

const products = [
  {
    sku: 'COP-EL-1001',
    name: 'Studio Wireless Headphones',
    description: 'Comfort-fit wireless headphones with rich, balanced sound and all-day battery life.',
    category: 'Electronics',
    price: 7499,
    stock: 3,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85',
  },
  {
    sku: 'COP-HM-1002',
    name: 'Stoneware Pour-over Set',
    description: 'A handmade ceramic dripper and matching carafe for a slower morning ritual.',
    category: 'Home & Living',
    price: 2899,
    stock: 12,
    imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85',
  },
  {
    sku: 'COP-EL-1003',
    name: 'Arc Table Lamp',
    description: 'A sculptural desk lamp with a warm ambient glow and a tactile matte finish.',
    category: 'Home & Living',
    price: 4299,
    stock: 4,
    imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85',
  },
  {
    sku: 'COP-AC-1004',
    name: 'Everyday Leather Tote',
    description: 'A roomy, responsibly made leather tote designed for workdays and weekends.',
    category: 'Accessories',
    price: 5990,
    stock: 18,
    imageUrl: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85',
  },
  {
    sku: 'COP-BT-1005',
    name: 'Botanical Face Serum',
    description: 'A lightweight daily serum formulated with squalane and calming botanicals.',
    category: 'Wellness',
    price: 1599,
    stock: 2,
    imageUrl: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85',
  },
  {
    sku: 'COP-HM-1006',
    name: 'Loom Cotton Throw',
    description: 'A soft, breathable throw woven from natural cotton in a timeless neutral.',
    category: 'Home & Living',
    price: 3490,
    stock: 24,
    imageUrl: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85',
  },
  {
    sku: 'COP-EL-1007',
    name: 'Portable Bluetooth Speaker',
    description: 'A compact travel speaker with clear sound, a durable shell and USB-C charging.',
    category: 'Electronics',
    price: 3199,
    stock: 5,
    imageUrl: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=85',
  },
  {
    sku: 'COP-AC-1008',
    name: 'Minimal Desk Organizer',
    description: 'Keep daily essentials close with this clean-lined oak desk organizer.',
    category: 'Accessories',
    price: 1890,
    stock: 1,
    imageUrl: 'https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=900&q=85',
  },
];

const demoCustomers = [
  { name: 'Aarav Mehta', email: 'aarav@example.com' },
  { name: 'Diya Kapoor', email: 'diya@example.com' },
  { name: 'Ishaan Rao', email: 'ishaan@example.com' },
  { name: 'Mira Shah', email: 'mira@example.com' },
  { name: 'Kabir Nair', email: 'kabir@example.com' },
];

const demoOrders = [
  { customer: 0, daysAgo: 0, status: 'Pending', lines: [[0, 1], [1, 1]] },
  { customer: 1, daysAgo: 1, status: 'Processing', lines: [[3, 1]] },
  { customer: 2, daysAgo: 2, status: 'Shipped', lines: [[5, 2]] },
  { customer: 3, daysAgo: 3, status: 'Delivered', lines: [[1, 1], [7, 1]] },
  { customer: 4, daysAgo: 5, status: 'Pending', lines: [[6, 1]] },
  { customer: 0, daysAgo: 8, status: 'Delivered', lines: [[4, 2], [2, 1]] },
  { customer: 2, daysAgo: 12, status: 'Processing', lines: [[3, 1], [5, 1]] },
  { customer: 1, daysAgo: 20, status: 'Shipped', lines: [[0, 1]] },
];

async function seed() {
  const { MONGODB_URI, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
  if (!MONGODB_URI) throw new Error('MONGODB_URI must be configured before seeding.');
  if (!SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD || SEED_ADMIN_PASSWORD.length < 12) {
    throw new Error('Set SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of at least 12 characters.');
  }

  await mongoose.connect(MONGODB_URI);
  const adminPassword = await bcrypt.hash(SEED_ADMIN_PASSWORD, 12);
  await User.findOneAndUpdate(
    { email: SEED_ADMIN_EMAIL.trim().toLowerCase() },
    {
      $set: { name: 'Copper Admin', role: 'admin', password: adminPassword },
      $setOnInsert: { email: SEED_ADMIN_EMAIL.trim().toLowerCase() },
    },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  );

  const demoPassword = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
  const customers = await Promise.all(
    demoCustomers.map(({ name, email }) =>
      User.findOneAndUpdate(
        { email },
        {
          $set: { name, role: 'customer' },
          $setOnInsert: { email, password: demoPassword },
        },
        { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
      ),
    ),
  );
  const savedProducts = await Promise.all(
    products.map(({ sku, ...product }) =>
      Product.findOneAndUpdate(
        { sku },
        { $set: { ...product, sku } },
        { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
      ),
    ),
  );

  await Order.deleteMany({ customer: { $in: customers.map(({ _id }) => _id) } });
  const orders = demoOrders.map(({ customer, daysAgo, status, lines }) => {
    const items = lines.map(([productIndex, quantity]) => {
      const product = savedProducts[productIndex];
      return { product: product._id, productName: product.name, quantity, price: product.price };
    });
    const totalAmount = items.reduce((total, item) => total + item.price * item.quantity, 0);
    return {
      customer: customers[customer]._id,
      items,
      totalAmount,
      status,
      createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
    };
  });
  await Order.insertMany(orders);

  console.log(`Seeded ${savedProducts.length} products, ${customers.length} customers and ${orders.length} orders.`);
  console.log(`Admin login: ${SEED_ADMIN_EMAIL.trim().toLowerCase()}`);
}

seed()
  .catch((error) => {
    console.error('Unable to seed the database:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
