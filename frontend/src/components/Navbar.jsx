import { LogOut } from 'lucide-react';

function Navbar({ user, onLogout, loggingOut }) {
  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span>Dashboard</span>
      </div>

      <div className="navbar-right">
        <span className="navbar-user">{user?.name}</span>
        <button
          type="button"
          className="btn-outline"
          onClick={onLogout}
          disabled={loggingOut}
        >
          <LogOut size={16} />
          <span>{loggingOut ? 'Logging out...' : 'Logout'}</span>
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
