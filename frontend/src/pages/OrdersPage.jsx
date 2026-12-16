import { useEffect, useState } from 'react';
import { Calendar, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import { extractErrorMessage, formatPrice, resolveImageUrl } from '../services/api';
import { fetchMyOrders } from '../services/orderService';

const STATUS_BADGE = {
  PLACED: 'bg-blue-100 text-blue-700',
  CONFIRMED: 'bg-indigo-100 text-indigo-700',
  SHIPPED: 'bg-amber-100 text-amber-800',
  DELIVERED: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-red-100 text-red-700',
};

function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadOrders = async () => {
      try {
        const data = await fetchMyOrders();
        if (active) setOrders(data.orders || []);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load orders.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOrders();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6">
        {[1, 2].map((n) => (
          <div key={n} className="h-44 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Orders</h1>
          <p className="text-sm text-slate-500">Track your purchases and delivery status</p>
        </div>
        <Link
          to="/shop"
          className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Shop More
        </Link>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-14 text-center">
          <Package className="mx-auto h-10 w-10 text-blue-600" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">No orders yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Your placed orders and receipts will appear here.
          </p>
          <Link
            to="/shop"
            className="mt-5 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div
              key={order._id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-3.5 text-sm">
                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-400">Order ID</p>
                    <p className="font-mono font-bold text-slate-900">{order.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-400">Order Date</p>
                    <p className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-400">Payment</p>
                    <p className="font-medium text-slate-700">
                      {order.paymentMethod} ({order.paymentStatus})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      STATUS_BADGE[order.orderStatus] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {order.orderStatus}
                  </span>
                  <span className="text-base font-extrabold text-blue-600">
                    {formatPrice(order.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-slate-100 px-5 py-2">
                {order.items.map((item, idx) => (
                  <div key={`${order._id}-${idx}`} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveImageUrl(item.image)}
                        alt={item.productName}
                        className="h-12 w-12 rounded-lg bg-slate-50 object-contain p-1"
                      />
                      <div>
                        <Link
                          to={`/products/${item.productId}`}
                          className="text-sm font-bold text-slate-900 hover:text-blue-600"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-xs text-slate-500">
                          Quantity: {item.quantity} × {formatPrice(item.price)}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-slate-800">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default OrdersPage;
