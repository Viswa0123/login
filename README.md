# BlueCart — Full-Stack E-Commerce Web Application

A complete, production-ready full-stack e-commerce application built with **React (Vite)**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MongoDB Atlas (Mongoose)**. Includes JWT authentication via HTTP-only cookies, product search & filtering, persistent shopping cart, Cash on Delivery (COD) checkout with stock validation & Atlas transactions, order tracking, user profile management, and a role-protected Admin Dashboard.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router DOM, Axios, React Context API, Lucide React
- **Backend:** Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `cors`, `helmet`, `express-rate-limit`, `multer`
- **Database:** MongoDB Atlas (Cloud Database)

---

## Project Structure

```text
├── backend/
│   ├── config/db.js                  # MongoDB Atlas connection helper
│   ├── controllers/
│   │   ├── adminController.js        # Admin analytics, orders & user status
│   │   ├── authController.js         # Register, login, logout, me, password reset
│   │   ├── cartController.js         # Cart CRUD handlers
│   │   ├── orderController.js        # Checkout & order lookup handlers
│   │   ├── productController.js      # Public catalog + admin product management
│   │   └── userController.js         # User profile handlers
│   ├── middleware/
│   │   ├── authMiddleware.js         # JWT cookie auth & requireAdmin guard
│   │   └── uploadMiddleware.js       # Multer image upload handler (/uploads)
│   ├── models/
│   │   ├── Cart.js
│   │   ├── Order.js
│   │   ├── Product.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── cartRoutes.js
│   │   ├── orderRoutes.js
│   │   ├── productRoutes.js
│   │   └── userRoutes.js
│   ├── services/
│   │   ├── cartService.js
│   │   └── orderService.js           # Transactional checkout & stock validation
│   ├── tests/ecommerce.test.js       # Full API integration test suite
│   ├── utils/
│   │   ├── generateToken.js
│   │   ├── pricing.js
│   │   └── seed.js                   # Initial products & controlled admin seeder
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── public/images/products/       # Local product illustrations
    ├── src/
    │   ├── components/
    │   ├── context/                  # AuthContext, CartContext, ToastContext
    │   ├── hooks/                    # useAuth, useCart, useToast, useDebounce
    │   ├── layouts/                  # MainLayout, AdminLayout
    │   ├── pages/                    # Auth, Store, Cart, Checkout, Orders, Admin
    │   ├── services/                 # Axios API modules
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## MongoDB Atlas Configuration

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create (or select) a cluster.
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your IP address (or `0.0.0.0/0` for development).
4. Click **Connect -> Drivers** and copy your SRV connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster-url>/ecommerce_db?retryWrites=true&w=majority
   ```
5. Put that connection string into `backend/.env` as `MONGODB_URI`.

> Note: Local MongoDB (`127.0.0.1` / `localhost`) is intentionally rejected by `backend/config/db.js`.

---

## Installation & Running Locally

### 1. Backend Setup

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` (PowerShell: `Copy-Item .env.example .env`) and configure:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_secure_random_secret
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Seed sample products (and optionally create your initial admin account safely via environment variables):

```powershell
# PowerShell example
$env:ADMIN_NAME="Admin"
$env:ADMIN_EMAIL="admin@mail.com"
$env:ADMIN_PASSWORD="Test@123"
npm run seed
```

Start the backend server:

```bash
npm run dev
```

Backend API runs on `http://localhost:5000`.

### 2. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Optionally copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000/api`).

Frontend runs on `http://localhost:5173`.

---

## Production Deployment (Vercel + Render)

### Backend Environment Variables (Render)
- `NODE_ENV=production`
- `MONGODB_URI=your_mongodb_atlas_connection_string`
- `JWT_SECRET=<strong_64_char_random_secret>` (keep constant across deploys so active sessions remain valid)
- `CLIENT_URL=https://your-app.vercel.app` (exact Vercel origin without trailing slash; comma-separated for multiple origins)
- `COOKIE_SAME_SITE=none` (automatic when `NODE_ENV=production` or `RENDER=true`)

### Frontend Environment Variables (Vercel)
- `VITE_API_URL=https://your-backend.onrender.com/api`
- `frontend/vercel.json` is included so page refreshes on client routes (`/cart`, `/orders`, `/profile`, `/admin`) do not return 404.

> **Browser Cross-Site Cookie Note:** Because `*.vercel.app` and `*.onrender.com` are different root domains, browsers with strict third-party cookie blocking (Safari ITP, Brave, Chrome Incognito) may block cross-site cookies even with `SameSite=None; Secure`. For best compatibility across all browsers, attach subdomains of the same custom domain (e.g., `shop.yourdomain.com` on Vercel and `api.yourdomain.com` on Render) and set `CLIENT_URL=https://shop.yourdomain.com`.

---

## Testing & Verification

```bash
# Frontend lint & production build
cd frontend
npm run lint
npm run build

# Backend integration tests (set TEST_MONGODB_URI to an Atlas test database)
cd backend
npm test
```

---

## REST API Endpoints

Base URL: `http://localhost:5000/api`

### Authentication & User
- `POST /auth/register` — Register a new customer (`USER` role enforced)
- `POST /auth/login` — Authenticate and set HTTP-only JWT cookie
- `POST /auth/logout` — Clear authentication cookie
- `GET /auth/me` — Verify session and return current user
- `POST /auth/forgot-password` & `POST /auth/reset-password/:token` — Password recovery
- `GET /users/profile` & `PUT /users/profile` — View and update profile details

### Products
- `GET /products` — List products (`search`, `category`, `minPrice`, `maxPrice`, `minRating`, `sort`, `featured`, `page`, `limit`)
- `GET /products/:id` — Product details and related products
- `POST /products` *(Admin)* — Create product (JSON or `multipart/form-data` image upload)
- `PUT /products/:id` *(Admin)* — Update product
- `DELETE /products/:id` *(Admin)* — Delete product

### Shopping Cart
- `GET /cart` — Get authenticated user's cart and calculated totals
- `POST /cart/add` — Add product or merge quantity (`{ productId, quantity }`)
- `PUT /cart/update` — Update item quantity (`{ productId, quantity }`)
- `DELETE /cart/remove/:productId` — Remove item from cart
- `DELETE /cart/clear` — Clear cart

### Orders & Admin
- `POST /orders` — Place Cash on Delivery order from cart (Atlas transaction + stock decrement)
- `GET /orders/my-orders` — List logged-in user's orders
- `GET /orders/:id` — Get single order (owner or admin)
- `GET /admin/dashboard` *(Admin)* — Store totals, revenue, recent orders, low-stock items
- `GET /admin/users` *(Admin)* — List registered customers and spend stats
- `GET /admin/users/:id/orders` *(Admin)* — Customer order history
- `PUT /admin/users/:id/status` *(Admin)* — Activate / deactivate customer account
- `GET /admin/orders` *(Admin)* — List all orders
- `PUT /admin/orders/:id/status` *(Admin)* — Update order status (restores stock on cancel)
