import { useEffect, useState } from 'react';
import { Eye, X } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { changeOrderStatus, fetchAdminOrders } from '../../services/adminService';
import { extractErrorMessage, formatPrice, resolveImageUrl } from '../../services/api';

const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

function AdminOrdersPage() {
  const { showSuccess, showError } = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    let active = true;
    fetchAdminOrders(statusFilter)
      .then((data) => {
        if (active) setOrders(data.orders || []);
      })
      .catch((err) => {
        if (active) showError(extractErrorMessage(err, 'Failed to load orders.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, showError]);

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      const data = await changeOrderStatus(orderId, nextStatus);
      showSuccess(data.message || `Order updated to ${nextStatus}.`);
      setOrders((prev) =>
        prev.map((order) => (order._id === orderId ? data.order : order))
      );
      if (selectedOrder?._id === orderId) {
        setSelectedOrder(data.order);
      }
    } catch (err) {
      showError(extractErrorMessage(err, 'Could not update order status.'));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Order Management</h2>
          <p className="text-sm text-slate-500">
            Review customer orders and update fulfillment status
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="h-56 animate-pulse bg-slate-100" />
        ) : orders.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No orders found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order ID</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900">
                      {order.orderNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {order.userId?.name || order.shippingAddress?.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {order.userId?.email || order.shippingAddress?.email}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{order.items.length} item(s)</td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {formatPrice(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={order.orderStatus}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Order {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Placed {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-xs font-bold uppercase text-slate-400">Shipping Address</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {selectedOrder.shippingAddress?.fullName}
                </p>
                <p className="text-slate-600">
                  {selectedOrder.shippingAddress?.email} · {selectedOrder.shippingAddress?.phone}
                </p>
                <p className="text-slate-600">
                  {selectedOrder.shippingAddress?.houseAddress},{' '}
                  {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state}{' '}
                  {selectedOrder.shippingAddress?.postalCode}
                </p>
              </div>

              <div className="space-y-2">
                {selectedOrder.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveImageUrl(item.image)}
                        alt={item.productName}
                        className="h-10 w-10 rounded-lg bg-slate-50 object-contain p-1"
                      />
                      <div>
                        <p className="font-semibold text-slate-900">{item.productName}</p>
                        <p className="text-xs text-slate-500">
                          {item.quantity} × {formatPrice(item.price)}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-slate-900">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-3">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatPrice(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span>{formatPrice(selectedOrder.shippingCharge)}</span>
                </div>
                <div className="mt-2 flex justify-between text-base font-extrabold text-slate-900">
                  <span>Total ({selectedOrder.paymentMethod})</span>
                  <span className="text-blue-600">{formatPrice(selectedOrder.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminOrdersPage;
