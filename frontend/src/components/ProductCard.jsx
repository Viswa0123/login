import { useState } from 'react';
import { Eye, Loader2, ShoppingCart, Star } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { formatPrice, resolveImageUrl } from '../services/api';

function ProductCard({ product }) {
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const discountPercent =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      await addToCart(product._id, 1);
      navigate('/login', { state: { from: `/products/${product._id}` } });
      return;
    }

    setAdding(true);
    try {
      await addToCart(product._id, 1);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-md">
      <Link
        to={`/products/${product._id}`}
        className="relative block h-52 overflow-hidden bg-slate-50"
      >
        <img
          src={resolveImageUrl(product.image)}
          alt={product.name}
          className="h-full w-full object-contain p-4 transition-transform duration-300 group-hover:scale-105"
        />

        {discountPercent > 0 && (
          <span className="absolute top-3 left-3 rounded-full bg-blue-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
            {discountPercent}% OFF
          </span>
        )}

        {product.isFeatured && (
          <span className="absolute top-3 right-3 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
            Featured
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
            {product.category}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {Number(product.rating || 0).toFixed(1)}
          </span>
        </div>

        <Link
          to={`/products/${product._id}`}
          className="line-clamp-1 text-base font-bold text-slate-900 hover:text-blue-600"
        >
          {product.name}
        </Link>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {product.description}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-extrabold text-slate-900">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-xs font-medium text-slate-400 line-through">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
            </div>

            {product.stock > 5 ? (
              <span className="text-xs font-semibold text-emerald-600">In Stock</span>
            ) : product.stock > 0 ? (
              <span className="text-xs font-semibold text-amber-600">
                Only {product.stock} left
              </span>
            ) : (
              <span className="text-xs font-semibold text-red-600">Out of Stock</span>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stock <= 0 || adding}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
              <span>{product.stock <= 0 ? 'Sold Out' : 'Add to Cart'}</span>
            </button>

            <Link
              to={`/products/${product._id}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <Eye className="h-4 w-4" />
              <span>View Details</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
