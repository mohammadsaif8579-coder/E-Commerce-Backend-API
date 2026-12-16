import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createApp } from '../index.js';
import Product from '../models/Product.js';

let server;
let baseUrl;

test('API rejects unauthenticated private requests and invalid public input', async () => {
  server = await new Promise((resolve) => {
    const listener = createApp().listen(0, () => resolve(listener));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const cartResponse = await fetch(`${baseUrl}/api/cart`);
  assert.equal(cartResponse.status, 401);

  const orderResponse = await fetch(`${baseUrl}/api/orders/my-orders`);
  assert.equal(orderResponse.status, 401);

  const adminOverviewResponse = await fetch(`${baseUrl}/api/admin/overview`);
  assert.equal(adminOverviewResponse.status, 401);

  const customersResponse = await fetch(`${baseUrl}/api/customers`);
  assert.equal(customersResponse.status, 401);

  const invalidPageResponse = await fetch(`${baseUrl}/api/products?page=0`);
  assert.equal(invalidPageResponse.status, 400);

  const invalidProductIdResponse = await fetch(`${baseUrl}/api/products/not-an-id`);
  assert.equal(invalidProductIdResponse.status, 400);

  const signupResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test User', email: 'not-an-email', password: 'secure-password' }),
  });
  assert.equal(signupResponse.status, 400);
});

test('product schema rejects invalid prices, stock, and image URLs', async () => {
  const validProduct = {
    name: 'Sample',
    description: 'A sample product',
    price: 12.5,
    category: 'General',
    stock: 4,
    imageUrl: 'https://example.com/image.jpg',
  };
  const product = new Product(validProduct);
  await product.validate();
  assert.match(product.sku, /^SKU-[A-F0-9]{8}$/);
  await new Product({ ...validProduct, sku: 'COP-EL-1001' }).validate();
  await assert.rejects(new Product({ ...validProduct, price: -1 }).validate());
  await assert.rejects(new Product({ ...validProduct, stock: 1.5 }).validate());
  await assert.rejects(new Product({ ...validProduct, imageUrl: 'javascript:alert(1)' }).validate());
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
