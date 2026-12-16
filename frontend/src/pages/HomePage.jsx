import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Footprints,
  Headphones,
  Home as HomeIcon,
  Laptop,
  Search,
  Shirt,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tag,
  Watch,
} from 'lucide-react';
import { useLocation, useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import ProductSkeleton from '../components/ProductSkeleton';
import { useDebounce } from '../hooks/useDebounce';
import { extractErrorMessage } from '../services/api';
import { fetchProducts } from '../services/productService';

const CATEGORY_CARDS = [
  { name: 'Electronics', icon: Headphones, color: 'bg-blue-50 text-blue-600' },
  { name: 'Mobiles', icon: Smartphone, color: 'bg-sky-50 text-sky-600' },
  { name: 'Laptops', icon: Laptop, color: 'bg-indigo-50 text-indigo-600' },
  { name: 'Fashion', icon: Shirt, color: 'bg-cyan-50 text-cyan-600' },
  { name: 'Shoes', icon: Footprints, color: 'bg-blue-50 text-blue-700' },
  { name: 'Home Appliances', icon: HomeIcon, color: 'bg-slate-100 text-slate-700' },
  { name: 'Accessories', icon: Watch, color: 'bg-indigo-50 text-indigo-700' },
];

function HomePage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isShopRoute = location.pathname === '/shop';

  const urlSearch = searchParams.get('search') || '';
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [searchInput, setSearchInput] = useState(urlSearch);
  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }
  const debouncedSearch = useDebounce(searchInput, 350);

  const selectedCategory = searchParams.get('category') || 'All';
  const sort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('minRating') || '';
  const page = Number(searchParams.get('page')) || 1;

  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(!isShopRoute);

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 8, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const currentSearch = searchParams.get('search') || '';
    if (debouncedSearch !== currentSearch) {
      const next = new URLSearchParams(searchParams);
      if (debouncedSearch.trim()) {
        next.set('search', debouncedSearch.trim());
      } else {
        next.delete('search');
      }
      next.delete('page');
      setSearchParams(next, { replace: true });
    }
  }, [debouncedSearch, searchParams, setSearchParams]);

  useEffect(() => {
    if (isShopRoute) return;
    let active = true;
    const loadFeatured = async () => {
      setFeaturedLoading(true);
      try {
        const data = await fetchProducts({ featured: 'true', limit: 4 });
        if (active) setFeaturedProducts(data.products || []);
      } catch {
        if (active) setFeaturedProducts([]);
      } finally {
        if (active) setFeaturedLoading(false);
      }
    };
    loadFeatured();
    return () => {
      active = false;
    };
  }, [isShopRoute]);

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchProducts({
          search: searchParams.get('search') || undefined,
          category: selectedCategory !== 'All' ? selectedCategory : undefined,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
          minRating: minRating || undefined,
          sort,
          page,
          limit: 8,
        });
        if (active) {
          setProducts(data.products || []);
          setPagination(data.pagination || { total: 0, page: 1, limit: 8, pages: 1 });
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load products.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCatalog();
    return () => {
      active = false;
    };
  }, [searchParams, selectedCategory, minPrice, maxPrice, minRating, sort, page]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value && value !== 'All') {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const hasActiveFilters =
    Boolean(searchParams.get('search')) ||
    selectedCategory !== 'All' ||
    Boolean(minPrice) ||
    Boolean(maxPrice) ||
    Boolean(minRating) ||
    sort !== 'newest';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {!isShopRoute && (
        <>
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500 p-8 text-white shadow-lg sm:p-12">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide uppercase backdrop-blur-xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  Season Mega Sale · Up to 35% Off
                </span>
                <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
                  Upgrade Your Everyday Tech &amp; Lifestyle
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-blue-50 sm:text-base">
                  Discover flagship mobiles, OLED laptops, smart audio, fashion essentials, and
                  appliances with verified stock and fast Cash on Delivery.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href="#catalog"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-700 shadow-sm transition hover:bg-blue-50"
                  >
                    <span>Shop Now</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => updateParam('category', 'Electronics')}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                  >
                    <Tag className="h-4 w-4" />
                    <span>Explore Deals</span>
                  </button>
                </div>
              </div>

              <div className="hidden lg:col-span-5 lg:grid lg:grid-cols-2 lg:gap-3">
                <div className="rounded-2xl bg-white/15 p-4 backdrop-blur-sm">
                  <p className="text-xs font-semibold uppercase text-blue-100">Flash Deal</p>
                  <p className="mt-1 text-2xl font-extrabold">28% OFF</p>
                  <p className="mt-1 text-xs text-blue-50">Wireless ANC Audio</p>
                </div>
                <div className="rounded-2xl bg-white/15 p-4 backdrop-blur-sm">
                  <p className="text-xs font-semibold uppercase text-blue-100">Free Shipping</p>
                  <p className="mt-1 text-2xl font-extrabold">₹999+</p>
                  <p className="mt-1 text-xs text-blue-50">Zero delivery fee</p>
                </div>
                <div className="col-span-2 flex items-center justify-between rounded-2xl bg-white p-4 text-slate-900 shadow-md">
                  <div>
                    <p className="text-xs font-bold uppercase text-blue-600">Featured Pick</p>
                    <p className="text-sm font-extrabold">ZenBook Ultra 14 OLED</p>
                    <p className="text-xs text-slate-500">Save ₹15,000 today</p>
                  </div>
                  <img
                    src="/images/products/laptop-oled.svg"
                    alt="Laptop deal"
                    className="h-16 w-16 rounded-xl object-contain"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="mt-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Shop by Category</h2>
              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => updateParam('category', 'All')}
                  className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  View All Categories
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {CATEGORY_CARDS.map((cat) => {
                const Icon = cat.icon;
                const active = selectedCategory === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => updateParam('category', active ? 'All' : cat.name)}
                    className={`flex flex-col items-center gap-2.5 rounded-2xl border p-4 text-center transition ${
                      active
                        ? 'border-blue-600 bg-blue-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-blue-200 hover:shadow-sm'
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${cat.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-bold text-slate-800">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {!hasActiveFilters && (
            <section className="mt-12">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Featured Products</h2>
                  <p className="text-sm text-slate-500">Top-rated picks curated for you</p>
                </div>
              </div>

              {featuredLoading ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {[1, 2, 3, 4].map((n) => (
                    <ProductSkeleton key={n} />
                  ))}
                </div>
              ) : featuredProducts.length > 0 ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {featuredProducts.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
              ) : null}
            </section>
          )}
        </>
      )}

      <section id="catalog" className="mt-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {selectedCategory !== 'All' ? `${selectedCategory} Products` : 'All Products'}
            </h2>
            <p className="text-sm text-slate-500">
              Showing {products.length} of {pagination.total} product(s)
            </p>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset All Filters
            </button>
          )}
        </div>

        <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-6">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by product name..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => updateParam('category', e.target.value)}
              aria-label="Filter by category"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="All">All Categories</option>
              {CATEGORY_CARDS.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => updateParam('minPrice', e.target.value)}
                placeholder="Min ₹"
                aria-label="Minimum price"
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-blue-500"
              />
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => updateParam('maxPrice', e.target.value)}
                placeholder="Max ₹"
                aria-label="Maximum price"
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={minRating}
              onChange={(e) => updateParam('minRating', e.target.value)}
              aria-label="Filter by rating"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="">Any Rating</option>
              <option value="4.5">4.5★ &amp; up</option>
              <option value="4">4.0★ &amp; up</option>
              <option value="3.5">3.5★ &amp; up</option>
            </select>

            <div className="relative">
              <SlidersHorizontal className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                aria-label="Sort products"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-500"
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <ProductSkeleton key={n} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
            <p className="text-lg font-bold text-slate-800">No products match your filters</p>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing filters or searching for another keyword.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}

        {pagination.pages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => updateParam('page', String(pagination.page - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Prev</span>
            </button>

            {Array.from({ length: pagination.pages }, (_, idx) => idx + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => updateParam('page', String(pageNum))}
                className={`h-9 w-9 rounded-xl text-sm font-bold transition ${
                  pageNum === pagination.page
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              disabled={pagination.page >= pagination.pages}
              onClick={() => updateParam('page', String(pagination.page + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export default HomePage;
