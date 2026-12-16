import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { extractErrorMessage, formatPrice, resolveImageUrl } from '../services/api';
import { fetchProductById } from '../services/productService';

function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchProductById(id);
        if (active) {
          setProduct(data.product);
          setRelatedProducts(data.relatedProducts || []);
          setQuantity(1);
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Product not found.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
    };
  }, [id]);

  const handleAdd = async (goToCart = false) => {
    if (!product) return;
    if (!isAuthenticated) {
      await addToCart(product._id, quantity);
      navigate('/login', { state: { from: `/products/${product._id}` } });
      return;
    }

    setAdding(true);
    try {
      await addToCart(product._id, quantity);
      if (goToCart) navigate('/cart');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid animate-pulse gap-8 md:grid-cols-2">
          <div className="h-96 rounded-3xl bg-slate-200" />
          <div className="space-y-4">
            <div className="h-6 w-28 rounded bg-slate-200" />
            <div className="h-9 w-3/4 rounded bg-slate-200" />
            <div className="h-24 w-full rounded bg-slate-200" />
            <div className="h-12 w-48 rounded bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Product Unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">{error || 'This item could not be found.'}</p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Shop</span>
        </Link>
      </div>
    );
  }

  const discountPercent =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link
        to="/shop"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Products</span>
      </Link>

      <div className="grid gap-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
        <div className="flex items-center justify-center rounded-2xl bg-slate-50 p-8">
          <img
            src={resolveImageUrl(product.image)}
            alt={product.name}
            className="max-h-96 w-full object-contain"
          />
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
              {product.category}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {Number(product.rating || 0).toFixed(1)} Rating
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {product.name}
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
            {product.description}
          </p>

          <div className="mt-6 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-slate-900">
              {formatPrice(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <>
                <span className="text-lg font-medium text-slate-400 line-through">
                  {formatPrice(product.originalPrice)}
                </span>
                <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                  Save {discountPercent}%
                </span>
              </>
            )}
          </div>

          <div className="mt-4">
            {product.stock > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
                {product.stock <= 5
                  ? `In Stock — Only ${product.stock} left!`
                  : `In Stock (${product.stock} available)`}
              </span>
            ) : (
              <span className="text-sm font-semibold text-red-600">Currently Out of Stock</span>
            )}
          </div>

          {product.stock > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Quantity
              </p>
              <div className="inline-flex items-center rounded-xl border border-slate-300 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2.5 text-slate-700 hover:text-blue-600"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-12 text-center text-sm font-bold text-slate-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  aria-label="Increase quantity"
                  className="p-2.5 text-slate-700 hover:text-blue-600"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleAdd(false)}
              disabled={product.stock <= 0 || adding}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
              <span>{product.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleAdd(true)}
              disabled={product.stock <= 0 || adding}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-600 bg-blue-50 px-5 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Buy Now
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <Truck className="h-4 w-4 text-blue-600" />
              <span>Free shipping on orders over ₹999</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              <span>Cash on Delivery available</span>
            </div>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-5 text-xl font-bold text-slate-900">Related Products</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default ProductDetailsPage;
