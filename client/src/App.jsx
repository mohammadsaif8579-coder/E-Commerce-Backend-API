import { useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, LogOut, ShoppingBag, UserRound } from 'lucide-react';
import AddingCart from './pages/AddingCart';
import Admin from './pages/Admin';
import CartDrawer from './components/CartDrawer';
import Home from './pages/Home';
import Login from './pages/Login';
import MyOrders from './pages/MyOrders';
import Product from './pages/Product';
import Signup from './pages/Signup';

function RequireAuth({ children }) {
  const location = useLocation();
  if (!localStorage.getItem('auth-token')) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
}

function StorefrontHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const [cartOpen, setCartOpen] = useState(false);
  const token = localStorage.getItem('auth-token');
  const storedUser = localStorage.getItem('auth-user');
  let user = null;
  try {
    user = storedUser ? JSON.parse(storedUser) : null;
  } catch {
    localStorage.removeItem('auth-user');
  }
  const hideHeader = location.pathname.startsWith('/admin') ||
    ['/login', '/signup'].includes(location.pathname);
  if (hideHeader) return null;

  function logout() {
    localStorage.removeItem('auth-token');
    localStorage.removeItem('auth-user');
    navigate('/shop');
  }

  return (
    <>
      <header className="store-header">
        <Link className="store-brand" to="/shop" aria-label="Copper home">
          <span className="brand-mark">c</span>
          <span>copper<span className="brand-period">.</span></span>
        </Link>
        <nav className="store-nav" aria-label="Store navigation">
          <Link to="/shop">Shop</Link>
          {token && <Link to="/my-orders">My orders</Link>}
        </nav>
        <div className="store-header-actions">
          <button
            type="button"
            className="store-cart-button"
            onClick={() => token ? setCartOpen(true) : navigate('/login')}
          >
            <ShoppingBag size={17} strokeWidth={1.8} />
            <span>Cart</span>
          </button>
          {token ? (
            <div className="store-account">
              <span className="account-avatar">{user?.name?.slice(0, 1) || 'C'}</span>
              <span className="store-account-name">{user?.name || 'Account'}</span>
              <button className="icon-button store-logout" type="button" aria-label="Log out" onClick={logout}>
                <LogOut size={16} />
              </button>
              {user?.role === 'admin' && (
                <Link className="admin-shortcut" to="/admin">Admin <ArrowUpRight size={14} /></Link>
              )}
            </div>
          ) : (
            <Link className="store-login-link" to="/login">Sign in <UserRound size={15} /></Link>
          )}
        </div>
      </header>
      <CartDrawer key={cartOpen ? 'open' : 'closed'} open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}

function AppRoutes() {
  return (
    <>
      <StorefrontHeader />
      <Routes>
        <Route path="/" element={<Navigate to="/shop" replace />} />
        <Route path="/shop" element={<Home />} />
        <Route path="/home" element={<Navigate to="/shop" replace />} />
        <Route path="/product/:id" element={<Product />} />
        <Route
          path="/cart"
          element={
            <RequireAuth>
              <AddingCart />
            </RequireAuth>
          }
        />
        <Route
          path="/my-orders"
          element={
            <RequireAuth>
              <MyOrders />
            </RequireAuth>
          }
        />
        <Route path="/admin/*" element={<Admin />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/shop" replace />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
