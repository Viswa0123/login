import { useState } from 'react';
import { Calendar, LogOut, Mail, Phone, User } from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

function DashboardPage() {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
  };

  const createdDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'N/A';

  return (
    <div className="dashboard-wrapper">
      <Navbar user={user} onLogout={handleLogout} loggingOut={loggingOut} />

      <main className="dashboard-content">
        <div className="card dashboard-card">
          <h1>Welcome, {user?.name}!</h1>
          <p className="subtitle">You are logged in to your account.</p>

          <div className="profile-list">
            <div className="profile-row">
              <span>
                <User size={16} /> Full Name
              </span>
              <strong>{user?.name}</strong>
            </div>

            <div className="profile-row">
              <span>
                <Mail size={16} /> Email
              </span>
              <strong>{user?.email}</strong>
            </div>

            <div className="profile-row">
              <span>
                <Phone size={16} /> Phone
              </span>
              <strong>{user?.phone || 'Not provided'}</strong>
            </div>

            <div className="profile-row">
              <span>
                <Calendar size={16} /> Account Created
              </span>
              <strong>{createdDate}</strong>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-danger"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={16} />
            <span>{loggingOut ? 'Logging out...' : 'Logout'}</span>
          </button>
        </div>
      </main>
    </div>
  );
}

export default DashboardPage;
