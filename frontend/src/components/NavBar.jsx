import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <span className="brand">MediSlot</span>
      <div className="nav-links">
        {user ? (
          <>
            <NavLink to="/book">Book Appointment</NavLink>
            <NavLink to="/appointments">My Appointments</NavLink>
            <span className="nav-user">{user.name || user.email}</span>
            <button className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <NavLink to="/login">Login</NavLink>
        )}
      </div>
    </nav>
  );
}

export default NavBar;
