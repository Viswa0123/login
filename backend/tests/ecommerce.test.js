import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'ecommerce_integration_test_jwt_secret_minimum_32_chars';
process.env.CLIENT_URL = 'http://localhost:5173';

const { default: connectDB } = await import('../config/db.js');
const { createApp } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { default: Product } = await import('../models/Product.js');
const { default: Cart } = await import('../models/Cart.js');
const { default: Order } = await import('../models/Order.js');

const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI || process.env.MONGODB_URI;

describe('Full-Stack E-Commerce API Integration Tests', () => {
  let app;
  let userAgent;
  let otherUserAgent;
  let adminAgent;
  let laptopId;
  let mouseId;
  let placedOrderId;
  let regularUserId;

  before(async () => {
    if (!TEST_MONGO_URI || TEST_MONGO_URI === 'your_mongodb_atlas_connection_string') {
      throw new Error('Set TEST_MONGODB_URI or MONGODB_URI to run integration tests.');
    }

    await connectDB(TEST_MONGO_URI);
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Cart.deleteMany({}),
      Order.deleteMany({}),
    ]);

    app = createApp({ maxLoginAttempts: 25 });
    userAgent = request.agent(app);
    otherUserAgent = request.agent(app);
    adminAgent = request.agent(app);
  });

  after(async () => {
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Cart.deleteMany({}),
      Order.deleteMany({}),
    ]);
    if (mongoose.connection.db) {
      await mongoose.connection.db.dropDatabase();
    }
    await mongoose.disconnect();
  });

  it('GET /api/health verifies database connection', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.database, 'connected');
  });

  it('Registers customer cleanly, ignores role escalation, and prevents duplicate emails', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Customer One',
      email: 'customer1@example.com',
      phone: '+1 555 200 1000',
      password: 'Password!123',
      confirmPassword: 'Password!123',
      acceptTerms: true,
      role: 'ADMIN',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'USER');
    assert.equal(res.body.user.password, undefined);
    regularUserId = res.body.user.id;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Duplicate',
      email: 'customer1@example.com',
      password: 'Password!123',
    });
    assert.equal(dup.status, 409);

    await request(app).post('/api/auth/register').send({
      name: 'Customer Two',
      email: 'customer2@example.com',
      password: 'Password!123',
    });
  });

  it('Logs in user with HTTP-only cookie and rejects invalid credentials generically', async () => {
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'customer1@example.com',
      password: 'WrongPassword!1',
    });
    assert.equal(badLogin.status, 401);
    assert.equal(badLogin.body.message, 'Invalid email or password');

    const loginRes = await userAgent.post('/api/auth/login').send({
      email: 'customer1@example.com',
      password: 'Password!123',
      rememberMe: true,
    });
    assert.equal(loginRes.status, 200);
    const cookieHeader = (loginRes.headers['set-cookie'] || []).join(';');
    assert.match(cookieHeader, /ecom_auth_token=/);
    assert.match(cookieHeader, /HttpOnly/i);

    const meRes = await userAgent.get('/api/auth/me');
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'customer1@example.com');

    await otherUserAgent.post('/api/auth/login').send({
      email: 'customer2@example.com',
      password: 'Password!123',
    });
  });

  it('Enforces admin RBAC and lets ADMIN manage products', async () => {
    const forbiddenCreate = await userAgent.post('/api/products').send({
      name: 'Unauthorized Item',
      description: 'Should not be created by regular user',
      category: 'Electronics',
      price: 50,
      originalPrice: 60,
      image: '/images/products/headphones.svg',
      stock: 5,
    });
    assert.equal(forbiddenCreate.status, 403);

    await User.create({
      name: 'Store Admin',
      email: 'admin@example.com',
      password: 'AdminPassword!123',
      role: 'ADMIN',
      isActive: true,
    });

    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'AdminPassword!123',
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.body.user.role, 'ADMIN');

    const laptopRes = await adminAgent.post('/api/products').send({
      name: 'Pro Laptop 14',
      description: 'High performance 14-inch OLED ultrabook with 16GB RAM.',
      category: 'Laptops',
      price: 54990,
      originalPrice: 64990,
      image: '/images/products/laptop-oled.svg',
      rating: 4.9,
      stock: 5,
      isFeatured: true,
    });
    assert.equal(laptopRes.status, 201);
    laptopId = laptopRes.body.product._id;

    const mouseRes = await adminAgent.post('/api/products').send({
      name: 'Precision Wireless Mouse',
      description: 'Ergonomic silent wireless mouse with USB-C fast charging.',
      category: 'Accessories',
      price: 399,
      originalPrice: 499,
      image: '/images/products/smartwatch.svg',
      rating: 4.5,
      stock: 4,
      isFeatured: false,
    });
    assert.equal(mouseRes.status, 201);
    mouseId = mouseRes.body.product._id;
  });

  it('Supports product search, filtering, sorting, pagination, and product details', async () => {
    const searchRes = await request(app).get('/api/products?search=Laptop&category=Laptops');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.products.length, 1);
    assert.equal(searchRes.body.products[0]._id, laptopId);

    const sortAsc = await request(app).get('/api/products?sort=price_asc');
    assert.equal(sortAsc.status, 200);
    assert.equal(sortAsc.body.products[0]._id, mouseId);

    const detailsRes = await request(app).get(`/api/products/${laptopId}`);
    assert.equal(detailsRes.status, 200);
    assert.equal(detailsRes.body.product.name, 'Pro Laptop 14');
  });

  it('Persists shopping cart per user, prevents duplicates, and validates stock', async () => {
    const add1 = await userAgent.post('/api/cart/add').send({
      productId: mouseId,
      quantity: 2,
    });
    assert.equal(add1.status, 200);
    assert.equal(add1.body.cart.items.length, 1);
    assert.equal(add1.body.cart.totalQuantity, 2);
    assert.equal(add1.body.cart.shippingCharge, 49);

    const addDup = await userAgent.post('/api/cart/add').send({
      productId: mouseId,
      quantity: 1,
    });
    assert.equal(addDup.status, 200);
    assert.equal(addDup.body.cart.items.length, 1);
    assert.equal(addDup.body.cart.items[0].quantity, 3);
    assert.equal(addDup.body.cart.subtotal, 1197);
    assert.equal(addDup.body.cart.shippingCharge, 0);

    const overStock = await userAgent.post('/api/cart/add').send({
      productId: mouseId,
      quantity: 5,
    });
    assert.equal(overStock.status, 409);

    const upd = await userAgent.put('/api/cart/update').send({
      productId: mouseId,
      quantity: 2,
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.cart.totalQuantity, 2);
  });

  it('Places order, validates stock, decrements inventory, clears cart, and enforces order privacy', async () => {
    const orderRes = await userAgent.post('/api/orders').send({
      shippingAddress: {
        fullName: 'Customer One',
        email: 'customer1@example.com',
        phone: '+1 555 200 1000',
        houseAddress: '42 Market Street',
        city: 'Austin',
        state: 'TX',
        postalCode: '78701',
      },
      subtotal: 1,
      totalAmount: 1,
    });

    assert.equal(orderRes.status, 201);
    assert.match(orderRes.body.order.orderNumber, /^ORD-/);
    assert.equal(orderRes.body.order.subtotal, 798);
    assert.equal(orderRes.body.order.shippingCharge, 49);
    assert.equal(orderRes.body.order.totalAmount, 847);
    assert.equal(orderRes.body.order.paymentMethod, 'COD');
    placedOrderId = orderRes.body.order._id;

    const updatedMouse = await Product.findById(mouseId);
    assert.equal(updatedMouse.stock, 2);

    const cartAfter = await userAgent.get('/api/cart');
    assert.equal(cartAfter.status, 200);
    assert.equal(cartAfter.body.cart.items.length, 0);

    const forbiddenOrder = await otherUserAgent.get(`/api/orders/${placedOrderId}`);
    assert.equal(forbiddenOrder.status, 403);

    const myOrders = await userAgent.get('/api/orders/my-orders');
    assert.equal(myOrders.status, 200);
    assert.equal(myOrders.body.orders.length, 1);
  });

  it('Supports admin dashboard analytics, order status updates with stock restore, and user status control', async () => {
    const userDashboardAttempt = await userAgent.get('/api/admin/dashboard');
    assert.equal(userDashboardAttempt.status, 403);

    const dashRes = await adminAgent.get('/api/admin/dashboard');
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.stats.totalUsers, 2);
    assert.equal(dashRes.body.stats.totalProducts, 2);
    assert.equal(dashRes.body.stats.totalOrders, 1);
    assert.equal(dashRes.body.stats.totalRevenue, 847);
    assert.ok(dashRes.body.lowStockProducts.length >= 1);

    const cancelRes = await adminAgent.put(`/api/admin/orders/${placedOrderId}/status`).send({
      orderStatus: 'CANCELLED',
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.order.orderStatus, 'CANCELLED');

    const restoredMouse = await Product.findById(mouseId);
    assert.equal(restoredMouse.stock, 4);

    const deactivateRes = await adminAgent.put(`/api/admin/users/${regularUserId}/status`).send({
      isActive: false,
    });
    assert.equal(deactivateRes.status, 200);
    assert.equal(deactivateRes.body.user.isActive, false);

    const blockedMe = await userAgent.get('/api/auth/me');
    assert.equal(blockedMe.status, 403);
  });

  it('Enforces login rate limiting', async () => {
    const strictApp = createApp({ maxLoginAttempts: 2 });
    await request(strictApp).post('/api/auth/login').send({
      email: 'customer2@example.com',
      password: 'WrongPassword!1',
    });
    await request(strictApp).post('/api/auth/login').send({
      email: 'customer2@example.com',
      password: 'WrongPassword!1',
    });
    const blocked = await request(strictApp).post('/api/auth/login').send({
      email: 'customer2@example.com',
      password: 'WrongPassword!1',
    });
    assert.equal(blocked.status, 429);
  });

  it('Verifies full production cross-site cookie auth flow (Vercel + Render simulation)', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevClientUrl = process.env.CLIENT_URL;
    const vercelOrigin = 'https://bluecart-store.vercel.app';

    process.env.NODE_ENV = 'production';
    process.env.CLIENT_URL = `${vercelOrigin}/`;

    try {
      const prodApp = createApp({ maxLoginAttempts: 20 });
      assert.equal(prodApp.get('trust proxy'), 1);

      const regRes = await request(prodApp)
        .post('/api/auth/register')
        .set('Origin', vercelOrigin)
        .set('X-Forwarded-Proto', 'https')
        .send({
          name: 'Prod Tester',
          email: 'prod.tester@example.com',
          phone: '+91 9876543210',
          password: 'ProdPassword!123',
          confirmPassword: 'ProdPassword!123',
          acceptTerms: true,
        });
      assert.equal(regRes.status, 201);
      assert.equal(regRes.headers['access-control-allow-origin'], vercelOrigin);
      assert.equal(regRes.headers['access-control-allow-credentials'], 'true');

      const loginRes = await request(prodApp)
        .post('/api/auth/login')
        .set('Origin', vercelOrigin)
        .set('X-Forwarded-Proto', 'https')
        .send({
          email: 'prod.tester@example.com',
          password: 'ProdPassword!123',
          rememberMe: true,
        });
      assert.equal(loginRes.status, 200);
      assert.equal(loginRes.headers['access-control-allow-origin'], vercelOrigin);
      assert.equal(loginRes.headers['access-control-allow-credentials'], 'true');

      const setCookie = (loginRes.headers['set-cookie'] || []).find((c) =>
        c.startsWith('ecom_auth_token=')
      );
      assert.ok(setCookie, 'Expected ecom_auth_token cookie to be set');
      assert.match(setCookie, /HttpOnly/i);
      assert.match(setCookie, /Secure/i);
      assert.match(setCookie, /SameSite=None/i);
      assert.match(setCookie, /Path=\//i);

      const cookiePair = setCookie.split(';')[0];

      const refreshMe = await request(prodApp)
        .get('/api/auth/me')
        .set('Origin', vercelOrigin)
        .set('X-Forwarded-Proto', 'https')
        .set('Cookie', cookiePair);
      assert.equal(refreshMe.status, 200);
      assert.equal(refreshMe.body.user.email, 'prod.tester@example.com');

      const productsRes = await request(prodApp)
        .get('/api/products')
        .set('Origin', vercelOrigin)
        .set('X-Forwarded-Proto', 'https');
      assert.equal(productsRes.status, 200);
      assert.ok(productsRes.body.products.length >= 1);

      const addCartRes = await request(prodApp)
        .post('/api/cart/add')
        .set('Origin', vercelOrigin)
        .set('X-Forwarded-Proto', 'https')
        .set('Cookie', cookiePair)
        .send({ productId: mouseId, quantity: 1 });
      assert.equal(addCartRes.status, 200);
      assert.equal(addCartRes.body.cart.items.length, 1);

      const persistedCartRes = await request(prodApp)
        .get('/api/cart')
        .set('Origin', vercelOrigin)
        .set('X-Forwarded-Proto', 'https')
        .set('Cookie', cookiePair);
      assert.equal(persistedCartRes.status, 200);
      assert.equal(persistedCartRes.body.cart.items.length, 1);
      assert.equal(persistedCartRes.body.cart.totalQuantity, 1);

      const profileRes = await request(prodApp)
        .get('/api/users/profile')
        .set('Origin', vercelOrigin)
        .set('X-Forwarded-Proto', 'https')
        .set('Cookie', cookiePair);
      assert.equal(profileRes.status, 200);
      assert.equal(profileRes.body.user.email, 'prod.tester@example.com');

      const ordersRes = await request(prodApp)
        .get('/api/orders/my-orders')
        .set('Origin', vercelOrigin)
        .set('X-Forwarded-Proto', 'https')
        .set('Cookie', cookiePair);
      assert.equal(ordersRes.status, 200);
      assert.deepEqual(ordersRes.body.orders, []);

      const logoutRes = await request(prodApp)
        .post('/api/auth/logout')
        .set('Origin', vercelOrigin)
        .set('X-Forwarded-Proto', 'https')
        .set('Cookie', cookiePair);
      assert.equal(logoutRes.status, 200);

      const clearCookieHeader = (logoutRes.headers['set-cookie'] || []).find((c) =>
        c.startsWith('ecom_auth_token=')
      );
      assert.ok(clearCookieHeader, 'Expected logout to clear ecom_auth_token');
      assert.match(clearCookieHeader, /HttpOnly/i);
      assert.match(clearCookieHeader, /Secure/i);
      assert.match(clearCookieHeader, /SameSite=None/i);
      assert.match(clearCookieHeader, /Path=\//i);
      assert.match(clearCookieHeader, /Expires=Thu, 01 Jan 1970/i);

      const unauthMe = await request(prodApp)
        .get('/api/auth/me')
        .set('Origin', vercelOrigin);
      assert.equal(unauthMe.status, 401);

      const unauthCart = await request(prodApp)
        .get('/api/cart')
        .set('Origin', vercelOrigin);
      assert.equal(unauthCart.status, 401);

      const unauthProfile = await request(prodApp)
        .get('/api/users/profile')
        .set('Origin', vercelOrigin);
      assert.equal(unauthProfile.status, 401);

      const unauthOrders = await request(prodApp)
        .get('/api/orders/my-orders')
        .set('Origin', vercelOrigin);
      assert.equal(unauthOrders.status, 401);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.CLIENT_URL = prevClientUrl;
    }
  });
});
