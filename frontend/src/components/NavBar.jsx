import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">MediSlot</Link>
      <div className="nav-links">
        {token ? (
          <>
            {role === 'doctor' && <NavLink to="/doctor">Doctor Panel</NavLink>}
            <NavLink to="/book">Book Appointment</NavLink>
            <NavLink to="/my-appointments">My Appointments</NavLink>
            <span className="nav-user">{user?.name || user?.email}</span>
            <button className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/" end>Login</NavLink>
            <NavLink to="/register">Register</NavLink>
          </>
        )}
      </div>
    </nav>
  );
}

export default NavBar;
