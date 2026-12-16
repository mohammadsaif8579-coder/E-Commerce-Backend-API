# Copper — E-Commerce

Full-stack Indian e-commerce storefront and admin workspace using React (Vite),
Tailwind CSS, Lucide icons, Express, MongoDB, and Mongoose.

## Run locally

1. Start MongoDB as a replica set (or use MongoDB Atlas). Transactions are used
   for order placement. For a local database, start `mongod` with `--replSet rs0`
   and run `rs.initiate()` once in `mongosh`.
2. Use `server/.env.example` as a template for `server/.env`, preserving any
   existing local values. Set `MONGODB_URI` to your replica-set or Atlas
   database and `JWT_SECRET` to a random secret of at least 32 characters.
3. Set `SEED_ADMIN_EMAIL` and a unique `SEED_ADMIN_PASSWORD` of at least 12
   characters in `server/.env`. Do not reuse a production password.
4. From `server/`, run `npm install`, then `npm run seed` to create the admin
   account and sample Copper catalog, customers, and orders. Run `npm run dev`
   to start the API at `http://localhost:3000`.
5. From `client/`, run `npm install` and `npm run dev` to start the UI at
   `http://localhost:5173`.
6. Optionally set `client/.env` to `VITE_API_URL=http://localhost:3000` if the
   API runs at a different origin.

Sign in with the seed admin email and password to open `/admin`. The storefront
is at `/shop`; customer sign-up and sign-in are available from the storefront.
Re-running the seed refreshes the seeded admin, sample products, demo customers,
and their demo orders.

Public registrations always receive the `customer` role. To grant administrator
access to an existing trusted user, update their role directly in MongoDB, for
example:

```js
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
```

Never expose the admin role as a public registration option.

## API

All assignment APIs are under `/api`. Private endpoints require
`Authorization: Bearer <JWT>`.

### Authentication

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Authenticated |

`POST /signup` and `POST /login` remain as compatibility aliases for the existing client.

### Products

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/products` | Admin |
| GET | `/api/products` | Public |
| GET | `/api/products/:id` | Public |
| PUT | `/api/products/:id` | Admin |
| DELETE | `/api/products/:id` | Admin |

Product listing accepts `search` (by name or SKU), `category`, `minPrice`,
`maxPrice`, `page`, and `limit`. `GET /api/products/categories` lists available
categories. Product bodies use `sku`, `name`, `description`, `price`,
`category`, `stock`, and `imageUrl`; SKU is generated when omitted.

`GET /api/admin/overview` returns admin-only store metrics, recent orders,
low-stock inventory, and customer counts. `GET /api/customers` returns a
paginated, searchable customer list (admin only).

### Cart

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/cart` | Authenticated |
| GET | `/api/cart` | Authenticated |
| PUT | `/api/cart/:productId` | Authenticated |
| DELETE | `/api/cart/:productId` | Authenticated |
| DELETE | `/api/cart` | Authenticated |

Add a product with `{ "productId": "...", "quantity": 1 }`; update with
`{ "quantity": 2 }`. Cart totals are derived from current server-side product
prices, never from client-submitted prices.

### Orders

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/orders` | Authenticated |
| GET | `/api/orders/my-orders` | Authenticated customer |
| GET | `/api/orders` | Admin |
| GET | `/api/orders/:id` | Owner or admin |
| PATCH | `/api/orders/:id/status` | Admin |

Order creation uses the signed-in user's cart and runs stock deductions, order
creation, and cart clearing in one MongoDB transaction. MongoDB must support
transactions (for example, MongoDB Atlas or a local replica set). Valid statuses
are `Pending`, `Processing`, `Shipped`, `Delivered`, and `Cancelled`.

The admin workspace supports product and inventory management, order status
updates, customer search, reports, settings, and supplier/API integration
placeholders. Supplier synchronization requires an external provider and is
not configured by the sample app.

## Deployment

Configure `MONGODB_URI`, `JWT_SECRET`, and `PORT` on the Render backend. Configure
`VITE_API_URL` in the Vercel frontend build to the deployed backend origin.
Keep database credentials and JWT secrets out of client environment variables.
