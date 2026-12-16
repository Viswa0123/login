import { useState } from 'react';
import {
  ArrowRight,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { formatPrice, resolveImageUrl } from '../services/api';

function CartPage() {
  const { cart, cartLoading, updateQuantity, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState(null);

  const handleQtyChange = async (productId, nextQty) => {
    setBusyId(productId);
    try {
      await updateQuantity(productId, nextQty);
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (productId) => {
    setBusyId(productId);
    try {
      await removeFromCart(productId);
    } finally {
      setBusyId(null);
    }
  };

  if (cartLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-slate-500">
          Browse our catalog and add items to your shopping cart.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Shopping Cart</h1>
          <p className="text-sm text-slate-500">{cart.totalQuantity} item(s) in your cart</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/shop"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Continue Shopping
          </Link>
          <button
            type="button"
            onClick={() => clearCart(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear Cart</span>
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {cart.items.map((item) => {
            const isBusy = busyId === item.productId;
            return (
              <div
                key={item.productId}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <Link
                    to={`/products/${item.productId}`}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-50 p-2"
                  >
                    <img
                      src={resolveImageUrl(item.image)}
                      alt={item.name}
                      className="h-full w-full object-contain"
                    />
                  </Link>

                  <div>
                    <span className="text-xs font-semibold text-blue-600">{item.category}</span>
                    <Link
                      to={`/products/${item.productId}`}
                      className="block text-base font-bold text-slate-900 hover:text-blue-600"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-sm font-semibold text-slate-700">
                      {formatPrice(item.price)}{' '}
                      <span className="text-xs font-normal text-slate-400">each</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleQtyChange(item.productId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="p-2 text-slate-700 hover:text-blue-600 disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-9 text-center text-sm font-bold text-slate-900">
                      {isBusy ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={isBusy || item.quantity >= item.stock}
                      onClick={() => handleQtyChange(item.productId, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="p-2 text-slate-700 hover:text-blue-600 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="w-24 text-right">
                    <p className="text-base font-extrabold text-slate-900">
                      {formatPrice(item.lineTotal)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRemove(item.productId)}
                    aria-label="Remove item"
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>

            <div className="mt-4 space-y-3 border-b border-slate-200 pb-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Total Items</span>
                <span className="font-semibold text-slate-900">{cart.totalQuantity}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">
                  {formatPrice(cart.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping Charges</span>
                <span className="font-semibold text-slate-900">
                  {cart.shippingCharge === 0 ? 'FREE' : formatPrice(cart.shippingCharge)}
                </span>
              </div>
              {cart.subtotal < 999 && (
                <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
                  Add {formatPrice(999 - cart.subtotal)} more for free shipping!
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-base font-bold text-slate-900">Final Total</span>
              <span className="text-2xl font-extrabold text-blue-600">
                {formatPrice(cart.totalAmount)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default CartPage;
