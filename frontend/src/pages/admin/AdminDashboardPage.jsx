import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  IndianRupee,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchAdminDashboard } from '../../services/adminService';
import { extractErrorMessage, formatPrice, resolveImageUrl } from '../../services/api';

function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        const res = await fetchAdminDashboard();
        if (active) setData(res);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load dashboard.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
        {error}
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentOrders = data?.recentOrders || [];
  const lowStockProducts = data?.lowStockProducts || [];

  const cards = [
    {
      label: 'Total Customers',
      value: stats.totalUsers ?? 0,
      icon: Users,
      accent: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Total Products',
      value: stats.totalProducts ?? 0,
      icon: Package,
      accent: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders ?? 0,
      icon: ShoppingCart,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Revenue',
      value: formatPrice(stats.totalRevenue ?? 0),
      icon: IndianRupee,
      accent: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {card.label}
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-slate-900">{card.value}</p>
              </div>
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.accent}`}
              >
                <Icon className="h-6 w-6" />
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
            <Link
              to="/admin/orders"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View All
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="pb-2.5 font-semibold">Order</th>
                    <th className="pb-2.5 font-semibold">Customer</th>
                    <th className="pb-2.5 font-semibold">Total</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((order) => (
                    <tr key={order._id}>
                      <td className="py-3 font-mono text-xs font-bold text-slate-900">
                        {order.orderNumber}
                      </td>
                      <td className="py-3 text-slate-700">
                        {order.userId?.name || order.shippingAddress?.fullName}
                      </td>
                      <td className="py-3 font-semibold text-slate-900">
                        {formatPrice(order.totalAmount)}
                      </td>
                      <td className="py-3">
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                          {order.orderStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span>Low-Stock Products</span>
            </h2>
            <Link
              to="/admin/products"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Manage Inventory
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">All products well-stocked.</p>
          ) : (
            <div className="space-y-3">
              {lowStockProducts.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between rounded-xl border border-amber-100 bg-amber-50/50 p-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveImageUrl(item.image)}
                      alt={item.name}
                      className="h-10 w-10 rounded-lg bg-white object-contain p-1"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.category}</p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      item.stock === 0
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AdminDashboardPage;
