import { ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';

const CURRENT_YEAR = new Date().getFullYear();

function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-slate-50">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div>
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <span className="text-lg font-extrabold text-slate-900">
              Blue<span className="text-blue-600">Cart</span>
            </span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Modern online storefront with fast checkout, verified inventory, and Cash on
            Delivery across top tech and lifestyle categories.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
            Shop Categories
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>
              <Link to="/shop?category=Electronics" className="hover:text-blue-600">
                Electronics
              </Link>
            </li>
            <li>
              <Link to="/shop?category=Mobiles" className="hover:text-blue-600">
                Mobiles
              </Link>
            </li>
            <li>
              <Link to="/shop?category=Laptops" className="hover:text-blue-600">
                Laptops
              </Link>
            </li>
            <li>
              <Link to="/shop?category=Fashion" className="hover:text-blue-600">
                Fashion &amp; Shoes
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
            Customer Account
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>
              <Link to="/cart" className="hover:text-blue-600">
                Shopping Cart
              </Link>
            </li>
            <li>
              <Link to="/orders" className="hover:text-blue-600">
                My Orders
              </Link>
            </li>
            <li>
              <Link to="/profile" className="hover:text-blue-600">
                User Profile
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        &copy; {CURRENT_YEAR} BlueCart Commerce. Free shipping on orders over ₹999.
      </div>
    </footer>
  );
}

export default Footer;
