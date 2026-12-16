import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { formatUser } from '../utils/generateToken.js';
import { roundCurrency } from '../utils/pricing.js';

const VALID_ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export const getDashboardStats = async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalProducts,
      totalOrders,
      revenueResult,
      recentOrders,
      lowStockProducts,
    ] = await Promise.all([
      User.countDocuments({ role: 'USER' }),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'CANCELLED' } } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
      ]),
      Order.find()
        .populate('userId', 'name email')
        .sort({ createdAt: -1 })
        .limit(6),
      Product.find({ stock: { $lte: 5 } })
        .sort({ stock: 1, updatedAt: -1 })
        .limit(8),
    ]);

    const totalRevenue = roundCurrency(revenueResult[0]?.totalRevenue || 0);

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue,
      },
      recentOrders,
      lowStockProducts,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAllUsers = async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const filter = {};

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const [users, orderAgg] = await Promise.all([
      User.find(filter).select('-password').sort({ createdAt: -1 }),
      Order.aggregate([
        {
          $group: {
            _id: '$userId',
            orderCount: { $sum: 1 },
            totalSpent: {
              $sum: {
                $cond: [{ $ne: ['$orderStatus', 'CANCELLED'] }, '$totalAmount', 0],
              },
            },
          },
        },
      ]),
    ]);

    const statsByUserId = new Map(
      orderAgg.map((entry) => [
        entry._id.toString(),
        {
          orderCount: entry.orderCount,
          totalSpent: roundCurrency(entry.totalSpent),
        },
      ])
    );

    const enrichedUsers = users.map((u) => {
      const formatted = formatUser(u);
      const userStats = statsByUserId.get(formatted.id) || { orderCount: 0, totalSpent: 0 };
      return {
        ...formatted,
        ...userStats,
      };
    });

    return res.status(200).json({
      success: true,
      users: enrichedUsers,
    });
  } catch (error) {
    return next(error);
  }
};

export const getUserOrderHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }

    const customer = await User.findById(id).select('-password');
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }

    const orders = await Order.find({ userId: id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      user: formatUser(customer),
      orders,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change the active status of your own account.',
      });
    }

    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const nextActive =
      typeof req.body?.isActive === 'boolean' ? req.body.isActive : !user.isActive;
    user.isActive = nextActive;
    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      message: `Account ${nextActive ? 'activated' : 'deactivated'} successfully.`,
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

export const getAllOrders = async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const filter = VALID_ORDER_STATUSES.includes(status) ? { orderStatus: status } : {};

    const orders = await Order.find(filter)
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const nextStatus = req.body?.orderStatus;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }
    if (!VALID_ORDER_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `Order status must be one of: ${VALID_ORDER_STATUSES.join(', ')}`,
      });
    }

    const order = await Order.findById(id).populate('userId', 'name email phone');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (order.orderStatus === 'CANCELLED' && nextStatus !== 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: 'Cancelled orders cannot be reopened.',
      });
    }

    if (order.orderStatus === 'DELIVERED' && nextStatus === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: 'Delivered orders cannot be cancelled.',
      });
    }

    if (nextStatus === 'CANCELLED' && order.orderStatus !== 'CANCELLED') {
      for (const item of order.items) {
        await Product.updateOne(
          { _id: item.productId },
          { $inc: { stock: item.quantity } }
        );
      }
      if (order.paymentStatus === 'PAID') {
        order.paymentStatus = 'REFUNDED';
      }
    }

    if (nextStatus === 'DELIVERED' && order.paymentMethod === 'COD') {
      order.paymentStatus = 'PAID';
    }

    order.orderStatus = nextStatus;
    await order.save();

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${nextStatus}.`,
      order,
    });
  } catch (error) {
    return next(error);
  }
};
