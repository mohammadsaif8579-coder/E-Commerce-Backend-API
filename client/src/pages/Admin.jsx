import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BadgeIndianRupee, Bell, Boxes,
  ChartNoAxesCombined, Check, ChevronDown, CircleHelp, ClipboardList, CreditCard,
  FileText, Headphones, LayoutDashboard, LogOut, Menu, Package, Plus, Search, Settings,
  ShoppingCart, SlidersHorizontal, Sparkles, Store, Truck, Users, X,
} from 'lucide-react';
import { deleteJson, getJson, patchJson, postJson, putJson } from '../api';
import { formatDate, formatINR } from '../format';

const navigationGroups = [
  {
    label: 'OVERVIEW',
    links: [{ label: 'Dashboard', path: '/admin', icon: LayoutDashboard }],
  },
  {
    label: 'CATALOG',
    links: [
      { label: 'Inventory', path: '/admin/inventory', icon: Boxes },
      { label: 'Products', path: '/admin/products', icon: Package },
    ],
  },
  {
    label: 'COMMERCE',
    links: [
      { label: 'Orders', path: '/admin/orders', icon: ShoppingCart },
      { label: 'Customers', path: '/admin/customers', icon: Users },
    ],
  },
  {
    label: 'INTEGRATIONS',
    links: [
      { label: 'Suppliers', path: '/admin/suppliers', icon: Truck },
      { label: 'API Sync', path: '/admin/api-sync', icon: Activity },
    ],
  },
  {
    label: 'PREFERENCES',
    links: [{ label: 'Settings', path: '/admin/settings', icon: Settings }],
  },
];

const orderStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const dashboardDate = new Date();

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('auth-user') || 'null');
  } catch {
    return null;
  }
}

function Sidebar({ user, onLogout, onSupport, open, onClose }) {
  return (
    <>
      {open && <button className="admin-mobile-scrim" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`admin-sidebar ${open ? 'admin-sidebar-open' : ''}`}>
        <Link className="admin-brand" to="/admin" onClick={onClose}>
          <span className="brand-mark">c</span>
          <span>copper<span className="brand-period">.</span></span>
          <span className="admin-plan-label">STUDIO</span>
        </Link>
        <div className="admin-profile-card">
          <div className="admin-profile-avatar">{user?.name?.slice(0, 1) || 'A'}</div>
          <div className="admin-profile-text">
            <strong>{user?.name || 'Store Admin'}</strong>
            <span>ADMINISTRATOR</span>
          </div>
          <ChevronDown size={15} />
        </div>
        <nav className="admin-navigation" aria-label="Admin navigation">
          {navigationGroups.map((group) => (
            <div className="admin-nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.links.map(({ label, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={path === '/admin'}
                  onClick={onClose}
                  className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  <span>{label}</span>
                  {label === 'Orders' && <span className="nav-indicator" />}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link className="sidebar-utility-link" to="/shop"><Store size={17} /> View storefront <ArrowUpRight size={14} /></Link>
          <button className="sidebar-utility-link" type="button" onClick={onSupport}>
            <CircleHelp size={17} /> Help &amp; Docs <ArrowUpRight size={14} />
          </button>
          <button className="sidebar-logout" type="button" onClick={onLogout}><LogOut size={17} /> Log out</button>
          <div className="sidebar-version">COPPER COMMERCE <span>·</span> v1.0</div>
        </div>
      </aside>
    </>
  );
}

function AdminHeader({ user, title, search, onSearch, onMenu, onLogout }) {
  return (
    <header className="admin-header">
      <button className="admin-mobile-menu icon-button" type="button" aria-label="Open navigation" onClick={onMenu}>
        <Menu size={19} />
      </button>
      <div className="admin-breadcrumb"><span>Home</span><span className="breadcrumb-divider">/</span><strong>{title}</strong></div>
      <div className="admin-header-actions">
        <label className="admin-global-search">
          <Search size={16} />
          <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search anything..." />
          <kbd>⌘ K</kbd>
        </label>
        <button className="admin-header-icon" type="button" aria-label="Notifications">
          <Bell size={18} />
          <i />
        </button>
        <span className="header-divider" />
        <button className="header-user-button" type="button" onClick={onLogout} title="Log out">
          <span className="header-user-avatar">{user?.name?.slice(0, 1) || 'A'}</span>
          <span><strong>{user?.name || 'Admin'}</strong><small>Store owner</small></span>
          <ChevronDown size={15} />
        </button>
      </div>
    </header>
  );
}

function StatusPill({ status }) {
  const statusClass = status?.toLowerCase().replace(/\s+/g, '-') || 'pending';
  return <span className={`status-pill status-${statusClass}`}>{status}</span>;
}

function Trend({ value }) {
  const positive = value >= 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`metric-trend ${positive ? 'trend-up' : 'trend-down'}`}>
      <Icon size={14} /> {Math.abs(value)}%
    </span>
  );
}

function Dashboard({ onAddProduct, onSupport, refreshKey }) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const firstName = getStoredUser()?.name?.split(' ')[0] || 'there';
  const hour = dashboardDate.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  useEffect(() => {
    let active = true;
    getJson('/api/admin/overview')
      .then((result) => {
        if (active) setOverview(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const metrics = overview?.metrics;

  return (
    <>
      <section className="welcome-banner">
        <div className="welcome-copy">
          <p className="eyebrow"><Sparkles size={14} /> YOUR STORE AT A GLANCE</p>
          <h1>{greeting}, {firstName}<span className="welcome-period">.</span></h1>
          <p>Here’s what’s happening with your store today. Let’s make it a good one.</p>
          <span className="welcome-date">{formatDate(dashboardDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </div>
        <div className="welcome-action">
          <div className="welcome-decoration welcome-decoration-one" />
          <div className="welcome-decoration welcome-decoration-two" />
          <button className="button-primary" type="button" onClick={onAddProduct}>
            <Plus size={17} /> Quick add product <ArrowRight size={16} />
          </button>
          <span>GOOD THINGS START WITH A FIRST STEP</span>
        </div>
      </section>

      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="section-title-row">
        <div><p className="eyebrow">YOUR STORE</p><h2>At a glance</h2></div>
        <button type="button" className="period-filter"><SlidersHorizontal size={14} /> Last 30 days <ChevronDown size={14} /></button>
      </div>

      <section className="metric-grid" aria-label="Store metrics">
        <MetricCard title="Total revenue" value={formatINR(metrics?.revenue.value)} trend={metrics?.revenue.trend} icon={BadgeIndianRupee} tint="coral" loading={loading} />
        <MetricCard title="Total orders" value={metrics?.orders.value?.toLocaleString('en-IN')} trend={metrics?.orders.trend} icon={ShoppingCart} tint="blue" loading={loading} />
        <MetricCard title="Active products" value={metrics?.products.value?.toLocaleString('en-IN')} trend={metrics?.products.trend} icon={Package} tint="sage" loading={loading} />
        <MetricCard title="Pending orders" value={metrics?.pendingOrders.value?.toLocaleString('en-IN')} icon={ClipboardList} tint="amber" loading={loading} badge={`${metrics?.pendingOrders.value ?? 0} new`} />
      </section>

      <section className="quick-actions-section">
        <div className="section-title-row compact"><div><p className="eyebrow">MAKE IT HAPPEN</p><h2>Quick actions</h2></div></div>
        <div className="quick-action-list">
          <button type="button" className="quick-action-button quick-action-primary" onClick={onAddProduct}><Plus size={16} /> Add product</button>
          <Link className="quick-action-button" to="/admin/orders"><ShoppingCart size={16} /> Manage orders <ArrowUpRight size={13} /></Link>
          <Link className="quick-action-button" to="/admin/suppliers"><Truck size={16} /> Sync suppliers <ArrowUpRight size={13} /></Link>
          <Link className="quick-action-button" to="/admin/reports"><ChartNoAxesCombined size={16} /> View reports <ArrowUpRight size={13} /></Link>
          <button type="button" className="quick-action-button" onClick={onSupport}><Headphones size={16} /> Customer support <ArrowUpRight size={13} /></button>
        </div>
      </section>

      <section className="dashboard-data-grid">
        <div className="admin-card">
          <div className="card-heading">
            <div><p className="eyebrow">THE LATEST</p><h3>Recent orders</h3></div>
            <Link to="/admin/orders" className="card-heading-link">View all <ArrowRight size={14} /></Link>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>ORDER</th><th>CUSTOMER</th><th>PRODUCT</th><th>AMOUNT</th><th>STATUS</th></tr></thead>
              <tbody>
                {(overview?.recentOrders || []).map((order) => (
                  <tr key={order._id}>
                    <td><span className="table-order-id">#{order._id.slice(-4).toUpperCase()}</span></td>
                    <td><span className="customer-name-cell">{order.customer?.name || 'Customer'}</span></td>
                    <td><span className="table-product-name">{order.items[0]?.productName}{order.items.length > 1 ? ` +${order.items.length - 1}` : ''}</span></td>
                    <td className="amount-cell">{formatINR(order.totalAmount)}</td>
                    <td><StatusPill status={order.status} /></td>
                  </tr>
                ))}
                {!loading && !overview?.recentOrders?.length && <tr><td colSpan="5" className="table-empty">Your first order will appear here.</td></tr>}
                {loading && <tr><td colSpan="5" className="table-empty">Gathering your latest orders…</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-card inventory-alert-card">
          <div className="card-heading">
            <div><p className="eyebrow">KEEP AN EYE ON</p><h3>Inventory alerts</h3></div>
            <Link to="/admin/inventory" className="card-heading-link">Manage <ArrowRight size={14} /></Link>
          </div>
          <div className="inventory-alert-list">
            {(overview?.lowStockProducts || []).map((product) => (
              <div className="inventory-alert-row" key={product._id}>
                <div className="inventory-product-identity">
                  <span className="inventory-product-thumbnail"><img src={product.imageUrl} alt="" /></span>
                  <span><strong>{product.name}</strong><small>{product.sku}</small></span>
                </div>
                <span className="inventory-stock">{product.stock} left</span>
                <span className={`stock-level ${product.stock <= 3 ? 'stock-low' : 'stock-medium'}`}>
                <i /> {product.stock <= 3 ? 'Low' : 'Medium'}
                </span>
              </div>
            ))}
            {!loading && !overview?.lowStockProducts?.length && <p className="inventory-clear"><Check size={17} /> All stocked up. Nice work.</p>}
            {loading && <p className="inventory-clear">Checking inventory…</p>}
          </div>
        </div>
      </section>
    </>
  );
}

function MetricCard({ title, value, trend, icon: Icon, tint, loading, badge }) {
  return (
    <article className={`metric-card metric-${tint}`}>
      <div className="metric-card-top"><span className="metric-icon"><Icon size={17} strokeWidth={1.8} /></span><span className="metric-caption">{title}</span></div>
      <div className="metric-value">{loading ? <span className="metric-skeleton" /> : value ?? '—'}</div>
      <div className="metric-footer">
        {trend !== undefined ? <><Trend value={trend} /><span>vs. last 30 days</span></> : badge ? <span className="pending-count-badge"><i /> {badge}</span> : <span>In your collection</span>}
      </div>
    </article>
  );
}

function ProductModal({ product, onClose, onSaved }) {
  const [form, setForm] = useState({
    sku: product?.sku || '',
    name: product?.name || '',
    description: product?.description || '',
    price: product?.price ?? '',
    category: product?.category || '',
    stock: product?.stock ?? '',
    imageUrl: product?.imageUrl || '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const payload = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
    };
    if (!payload.sku.trim()) delete payload.sku;
    try {
      if (product) await putJson(`/api/products/${product._id}`, payload);
      else await postJson('/api/products', payload);
      onSaved();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
        <div className="modal-heading">
          <div><p className="eyebrow">{product ? 'UPDATE YOUR CATALOG' : 'GROW YOUR COLLECTION'}</p><h2 id="product-modal-title">{product ? 'Edit product' : 'Add a product'}</h2></div>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}><X size={19} /></button>
        </div>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <form className="product-form" onSubmit={submit}>
          <label>Product name<input name="name" value={form.name} onChange={update} required maxLength="150" /></label>
          <div className="form-grid-two">
            <label>SKU<input name="sku" value={form.sku} onChange={update} placeholder="Auto-generated if blank" maxLength="50" /></label>
            <label>Category<input name="category" value={form.category} onChange={update} required maxLength="100" /></label>
          </div>
          <label>Description<textarea name="description" rows="3" value={form.description} onChange={update} required maxLength="5000" /></label>
          <div className="form-grid-two">
            <label>Price (₹)<input type="number" name="price" value={form.price} onChange={update} min="0" step="0.01" required /></label>
            <label>Stock<input type="number" name="stock" value={form.stock} onChange={update} min="0" step="1" required /></label>
          </div>
          <label>Image URL<input type="url" name="imageUrl" value={form.imageUrl} onChange={update} required /></label>
          <div className="modal-actions"><button type="button" className="button-secondary" onClick={onClose}>Cancel</button><button type="submit" className="button-primary" disabled={busy}>{busy ? 'Saving…' : product ? 'Save changes' : 'Add product'} <ArrowRight size={15} /></button></div>
        </form>
      </section>
    </div>
  );
}

function SupportModal({ onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="product-modal support-modal" role="dialog" aria-modal="true" aria-labelledby="support-modal-title">
        <div className="modal-heading">
          <div><p className="eyebrow">HERE WHEN YOU NEED US</p><h2 id="support-modal-title">Copper help &amp; docs</h2></div>
          <button type="button" className="icon-button" aria-label="Close help" onClick={onClose}><X size={19} /></button>
        </div>
        <p className="support-intro">A few quick pointers for keeping your store running smoothly.</p>
        <div className="support-topic"><Package size={17} /><span><strong>Manage your catalog</strong><small>Add products, edit details, and update stock from Products or Inventory.</small></span></div>
        <div className="support-topic"><ShoppingCart size={17} /><span><strong>Update an order</strong><small>Open Orders to review customer purchases and update their status.</small></span></div>
        <div className="support-topic"><Settings size={17} /><span><strong>Need more help?</strong><small>For account or deployment-specific questions, contact the person who set up this Copper workspace.</small></span></div>
        <div className="modal-actions"><button type="button" className="button-primary" onClick={onClose}>Got it <Check size={15} /></button></div>
      </section>
    </div>
  );
}

function ProductsPage({ search, refreshKey, onProductChange, inventoryOnly }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [savingId, setSavingId] = useState('');

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ limit: '100' });
    if (search.trim()) query.set('search', search.trim());
    getJson(`/api/products?${query}`)
      .then(({ products: result }) => {
        if (active) setProducts(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, refreshKey]);

  async function remove(product) {
    if (!window.confirm(`Remove "${product.name}" from the catalog?`)) return;
    setSavingId(product._id);
    setError('');
    try {
      await deleteJson(`/api/products/${product._id}`);
      onProductChange();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId('');
    }
  }

  const visibleProducts = inventoryOnly
    ? products.filter((product) => product.stock <= 5).sort((left, right) => left.stock - right.stock)
    : products;

  return (
    <section className="admin-content-card">
      <div className="admin-page-heading">
        <div><p className="eyebrow">{inventoryOnly ? 'STOCK HEALTH' : 'YOUR COLLECTION'}</p><h1>{inventoryOnly ? 'Inventory' : 'Products'}</h1><p>{inventoryOnly ? 'A quick pulse check on the pieces that need a restock.' : 'Keep your product collection considered and up to date.'}</p></div>
        <button type="button" className="button-primary" onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={16} /> Add product</button>
      </div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-table-wrap">
        <table className="admin-table management-table">
          <thead><tr><th>PRODUCT</th><th>SKU</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>STATUS</th><th /></tr></thead>
          <tbody>
            {visibleProducts.map((product) => (
              <tr key={product._id}>
                <td><span className="product-table-cell"><img src={product.imageUrl} alt="" /><strong>{product.name}</strong></span></td>
                <td className="muted-cell">{product.sku || '—'}</td>
                <td className="muted-cell">{product.category}</td>
                <td className="amount-cell">{formatINR(product.price)}</td>
                <td className="amount-cell">{product.stock}</td>
                <td><span className={`stock-level ${product.stock === 0 ? 'stock-low' : product.stock <= 5 ? 'stock-medium' : 'stock-good'}`}><i /> {product.stock === 0 ? 'Out of stock' : product.stock <= 5 ? 'Low stock' : 'In stock'}</span></td>
                <td><div className="table-actions"><button type="button" className="small-action" onClick={() => { setEditing(product); setModalOpen(true); }}>Edit</button><button type="button" className="small-action danger-action" disabled={savingId === product._id} onClick={() => remove(product)}>Remove</button></div></td>
              </tr>
            ))}
            {!loading && visibleProducts.length === 0 && <tr><td colSpan="7" className="table-empty">{inventoryOnly ? 'No low-stock pieces. Your shelves are looking good.' : 'No products match your search.'}</td></tr>}
            {loading && <tr><td colSpan="7" className="table-empty">Loading your collection…</td></tr>}
          </tbody>
        </table>
      </div>
      {modalOpen && <ProductModal product={editing} onClose={() => setModalOpen(false)} onSaved={() => { setModalOpen(false); onProductChange(); }} />}
    </section>
  );
}

function OrdersPage({ search }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState('');

  useEffect(() => {
    let active = true;
    getJson('/api/orders?limit=100')
      .then(({ orders: result }) => {
        if (active) setOrders(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updateStatus(order, status) {
    setSavingId(order._id);
    setError('');
    try {
      const { order: updated } = await patchJson(`/api/orders/${order._id}/status`, { status });
      setOrders((current) => current.map((item) => item._id === updated._id ? { ...item, status: updated.status } : item));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId('');
    }
  }

  const filteredOrders = orders.filter((order) => {
    const query = search.trim().toLowerCase();
    return !query || [
      order._id,
      order.customer?.name,
      order.customer?.email,
      ...order.items.map((item) => item.productName),
    ].some((value) => value?.toLowerCase().includes(query));
  });

  return (
    <section className="admin-content-card">
      <div className="admin-page-heading"><div><p className="eyebrow">THE ORDER BOOK</p><h1>Orders</h1><p>Every Copper delivery, from first click to front door.</p></div><span className="page-stat">{orders.length} total orders</span></div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-table-wrap">
        <table className="admin-table management-table">
          <thead><tr><th>ORDER</th><th>CUSTOMER</th><th>ITEMS</th><th>DATE</th><th>TOTAL</th><th>STATUS</th><th>UPDATE</th></tr></thead>
          <tbody>
            {filteredOrders.map((order) => (
              <tr key={order._id}>
                <td><span className="table-order-id">#{order._id.slice(-8).toUpperCase()}</span></td>
                <td><span className="customer-name-cell">{order.customer?.name || 'Customer'}<small>{order.customer?.email || ''}</small></span></td>
                <td><span className="table-product-name">{order.items.map((item) => item.productName).join(', ')}</span></td>
                <td className="muted-cell">{formatDate(order.createdAt)}</td>
                <td className="amount-cell">{formatINR(order.totalAmount)}</td>
                <td><StatusPill status={order.status} /></td>
                <td><select className="status-select" aria-label={`Update order status ${order._id}`} value={order.status} disabled={savingId === order._id} onChange={(event) => updateStatus(order, event.target.value)}>{orderStatuses.map((status) => <option key={status}>{status}</option>)}</select></td>
              </tr>
            ))}
            {!loading && filteredOrders.length === 0 && <tr><td colSpan="7" className="table-empty">No orders found.</td></tr>}
            {loading && <tr><td colSpan="7" className="table-empty">Loading orders…</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CustomersPage({ search }) {
  const [customers, setCustomers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ limit: '100' });
    if (search.trim()) query.set('search', search.trim());
    getJson(`/api/customers?${query}`)
      .then((result) => {
        if (!active) return;
        setCustomers(result.customers);
        setTotal(result.total);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search]);

  return (
    <section className="admin-content-card">
      <div className="admin-page-heading"><div><p className="eyebrow">YOUR COMMUNITY</p><h1>Customers</h1><p>Get to know the people who make Copper what it is.</p></div><span className="page-stat">{total} customers</span></div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-table-wrap">
        <table className="admin-table management-table">
          <thead><tr><th>CUSTOMER</th><th>EMAIL</th><th>JOINED</th><th>ACCOUNT</th></tr></thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer._id}>
                <td><span className="customer-identity"><span className="customer-avatar">{customer.name.slice(0, 1)}</span><strong>{customer.name}</strong></span></td>
                <td className="muted-cell">{customer.email}</td>
                <td className="muted-cell">{formatDate(customer.createdAt)}</td>
                <td><span className="account-status"><i /> Active</span></td>
              </tr>
            ))}
            {!loading && customers.length === 0 && <tr><td colSpan="4" className="table-empty">No customers found.</td></tr>}
            {loading && <tr><td colSpan="4" className="table-empty">Finding your people…</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ReportsPage() {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson('/api/admin/overview').then(setOverview).catch((requestError) => setError(requestError.message));
  }, []);
  const metrics = overview?.metrics;
  return (
    <section className="admin-content-card">
      <div className="admin-page-heading"><div><p className="eyebrow">A LITTLE PERSPECTIVE</p><h1>Store reports</h1><p>Your store performance, in one simple snapshot.</p></div><span className="page-stat"><ChartNoAxesCombined size={15} /> Last 30 days</span></div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="report-metrics">
        <div><span>Gross revenue</span><strong>{metrics ? formatINR(metrics.revenue.value) : '—'}</strong><small>All-time, excluding cancelled orders</small></div>
        <div><span>Orders placed</span><strong>{metrics?.orders.value ?? '—'}</strong><small>{metrics?.orders.trend ?? 0}% change over the last 30 days</small></div>
        <div><span>Active products</span><strong>{metrics?.products.value ?? '—'}</strong><small>Products currently in your catalog</small></div>
        <div><span>Customers</span><strong>{overview?.customerCount ?? '—'}</strong><small>Your growing Copper community</small></div>
      </div>
    </section>
  );
}

function IntegrationPage({ sync }) {
  const [message, setMessage] = useState('');
  return (
    <section className="admin-content-card">
      <div className="admin-page-heading"><div><p className="eyebrow">CONNECTED COMMERCE</p><h1>{sync ? 'API Sync' : 'Suppliers'}</h1><p>{sync ? 'Keep your tools in step with your Copper store.' : 'A considered supply chain starts with great partners.'}</p></div><span className="page-stat"><Activity size={15} /> {sync ? 'Sync status' : 'Partner network'}</span></div>
      <div className="integration-empty">
        <span className="integration-icon">{sync ? <Activity size={24} /> : <Truck size={24} />}</span>
        <p className="eyebrow">{sync ? 'NO CONNECTIONS YET' : 'YOUR PARTNERS, IN ONE PLACE'}</p>
        <h2>{sync ? 'Your integrations are ready when you are.' : 'Supplier connections are coming soon.'}</h2>
        <p>{sync ? 'Connect an API integration when your store is ready. No external sync is configured yet.' : 'Manage products and stock from your catalog today. Supplier integrations will be available here.'}</p>
        {message && <span className="integration-message" role="status">{message}</span>}
        <button type="button" className="button-secondary" onClick={() => setMessage(sync ? 'No integrations are connected. Your catalog is up to date.' : 'Supplier management is not configured for this store yet.')}>
          {sync ? <><Activity size={15} /> Check sync status</> : <><Plus size={15} /> Add a supplier</>}
        </button>
      </div>
    </section>
  );
}

function SettingsPage({ user }) {
  return (
    <section className="admin-content-card">
      <div className="admin-page-heading"><div><p className="eyebrow">YOUR WORKSPACE</p><h1>Settings</h1><p>Your Copper store details and account preferences.</p></div><span className="page-stat"><Settings size={15} /> Preferences</span></div>
      <div className="settings-grid">
        <article className="settings-card"><span className="settings-card-icon"><Users size={18} /></span><p className="eyebrow">STORE OWNER</p><h3>{user?.name || 'Admin'}</h3><p>{user?.email}</p><span className="settings-role">Administrator</span></article>
        <article className="settings-card"><span className="settings-card-icon"><CreditCard size={18} /></span><p className="eyebrow">STORE CURRENCY</p><h3>Indian Rupee</h3><p>All product prices and order totals are displayed in INR.</p><span className="settings-role">₹ INR</span></article>
        <article className="settings-card"><span className="settings-card-icon"><FileText size={18} /></span><p className="eyebrow">API ENDPOINT</p><h3>Connected</h3><p>Store data is loaded directly from your Copper commerce API.</p><span className="settings-role settings-connected"><i /> Live connection</span></article>
      </div>
      <div className="settings-note"><CircleHelp size={17} /><span>Need to update account credentials? Sign out and use the store sign-in page to manage your account securely.</span></div>
    </section>
  );
}

function Admin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(getStoredUser);
  const [checking, setChecking] = useState(true);
  const [authError, setAuthError] = useState('');
  const [search, setSearch] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const currentPath = location.pathname.replace(/\/+$/, '') || '/admin';
  const sectionName = currentPath.split('/').pop();

  useEffect(() => {
    let active = true;
    getJson('/api/auth/me')
      .then(({ user: currentUser }) => {
        if (!active) return;
        if (currentUser.role !== 'admin') {
          navigate('/shop', { replace: true });
          return;
        }
        setUser(currentUser);
        localStorage.setItem('auth-user', JSON.stringify(currentUser));
      })
      .catch((requestError) => {
        if (!active) return;
        setAuthError(requestError.message);
        navigate('/login', { replace: true });
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  function logout() {
    localStorage.removeItem('auth-token');
    localStorage.removeItem('auth-user');
    navigate('/login', { replace: true });
  }

  function productChanged() {
    setRefreshKey((current) => current + 1);
  }

  const titleMap = {
    inventory: 'Inventory',
    products: 'Products',
    orders: 'Orders',
    customers: 'Customers',
    suppliers: 'Suppliers',
    'api-sync': 'API Sync',
    reports: 'Reports',
    settings: 'Settings',
  };
  const content = sectionName === 'inventory' || sectionName === 'products'
    ? <ProductsPage search={search} refreshKey={refreshKey} onProductChange={productChanged} inventoryOnly={sectionName === 'inventory'} />
    : sectionName === 'orders'
      ? <OrdersPage search={search} />
      : sectionName === 'customers'
        ? <CustomersPage search={search} />
        : sectionName === 'suppliers'
          ? <IntegrationPage />
          : sectionName === 'api-sync'
            ? <IntegrationPage sync />
            : sectionName === 'reports'
              ? <ReportsPage />
              : sectionName === 'settings'
                ? <SettingsPage user={user} />
                : <Dashboard
                  onAddProduct={() => setProductModalOpen(true)}
                  onSupport={() => setSupportOpen(true)}
                  refreshKey={refreshKey}
                />;

  if (checking) return <div className="admin-loading"><span className="loading-dot" /> Preparing your workspace…</div>;
  if (authError) return <div className="admin-loading"><p>{authError}</p><Link to="/login" className="button-primary">Sign in</Link></div>;
  if (!user || user.role !== 'admin') return null;

  return (
    <div className="admin-shell">
      <Sidebar
        user={user}
        onLogout={logout}
        onSupport={() => setSupportOpen(true)}
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />
      <div className="admin-main">
        <AdminHeader
          user={user}
          title={titleMap[sectionName] || 'Dashboard'}
          search={search}
          onSearch={setSearch}
          onMenu={() => setMobileNavOpen(true)}
          onLogout={logout}
        />
        <main className="admin-content">
          <div className="admin-content-topline">
            <div className="admin-breadcrumb-mobile"><span>Home</span><span>/</span><strong>{titleMap[sectionName] || 'Dashboard'}</strong></div>
            <span className="dashboard-updated"><span /> STORE IS LIVE</span>
          </div>
          {content}
        </main>
      </div>
      {productModalOpen && <ProductModal onClose={() => setProductModalOpen(false)} onSaved={() => { setProductModalOpen(false); productChanged(); }} />}
      {supportOpen && <SupportModal onClose={() => setSupportOpen(false)} />}
    </div>
  );
}

export default Admin;
