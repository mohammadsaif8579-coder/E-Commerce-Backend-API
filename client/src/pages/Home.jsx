import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { getJson, postJson } from '../api';
import { formatINR } from '../format';

function Home() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ search: '', category: '', minPrice: '', maxPrice: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    getJson('/api/products/categories')
      .then(({ categories: result }) => {
        if (active) setCategories(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ limit: '100' });
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '') query.set(key, value);
    });
    getJson(`/api/products?${query}`)
      .then(({ products: result }) => {
        if (!active) return;
        setProducts(result);
        setError('');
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
  }, [filters]);

  function updateFilter(event) {
    const { name, value } = event.target;
    setLoading(true);
    setFilters((current) => {
      const next = { ...current, [name]: value };
      if (next.minPrice && next.maxPrice && Number(next.minPrice) > Number(next.maxPrice)) {
        next[name === 'minPrice' ? 'maxPrice' : 'minPrice'] = '';
      }
      return next;
    });
  }

  async function addToBag(product) {
    setNotice('');
    setError('');
    if (!localStorage.getItem('auth-token')) {
      navigate('/login', { state: { from: { pathname: '/shop' } } });
      return;
    }
    try {
      await postJson('/api/cart', { productId: product._id, quantity: 1 });
      setNotice(`${product.name} added to your bag.`);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="shop-page">
      <section className="shop-hero">
        <div className="shop-hero-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> THOUGHTFULLY CHOSEN, MADE TO LAST</p>
          <h1>Good things,<br /><span>gathered.</span></h1>
          <p className="shop-hero-description">
            Everyday pieces with a little more thought behind them. Made for your home, your rhythm, your life.
          </p>
          <a className="hero-link" href="#collection">Explore the collection <ArrowDown size={16} /></a>
        </div>
        <div className="shop-hero-art" aria-label="A calm, light-filled home interior">
          <img
            src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=90"
            alt="Warm neutral living room with considered homewares"
          />
          <div className="hero-image-note">
            <span>THE SLOW LIVING EDIT</span>
            <ArrowUpRight size={17} />
          </div>
          <div className="hero-counter"><span>01</span> / 03</div>
        </div>
        <div className="hero-side-note">OBJECTS FOR A LIFE WELL LIVED — EST. 2024</div>
      </section>

      <section className="shop-benefits" aria-label="Store benefits">
        <span><i /> Thoughtful by design</span>
        <span><i /> Made to be kept</span>
        <span><i /> Free shipping over ₹2,500</span>
        <span>01 — 03</span>
      </section>

      <section className="collection-section" id="collection">
        <div className="collection-heading">
          <div>
            <p className="eyebrow">THE COPPER COLLECTION</p>
            <h2>Find your new favourite.</h2>
          </div>
          <Link className="text-link" to="/my-orders">Track an order <ArrowRight size={15} /></Link>
        </div>
        <div className="shop-toolbar">
          <label className="shop-search">
            <Search size={17} />
            <input
              aria-label="Search products"
              name="search"
              placeholder="Search products or SKU"
              value={filters.search}
              onChange={updateFilter}
            />
          </label>
          <div className="shop-filter-group">
            <label className="filter-select">
              <SlidersHorizontal size={15} />
              <select aria-label="Filter by category" name="category" value={filters.category} onChange={updateFilter}>
                <option value="">All categories</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <label className="filter-select price-filter">
              <span className="filter-label">From</span>
              <select aria-label="Filter by minimum price" name="minPrice" value={filters.minPrice} onChange={updateFilter}>
                <option value="">₹0</option>
                <option value="1000">₹1,000</option>
                <option value="2000">₹2,000</option>
                <option value="5000">₹5,000</option>
              </select>
            </label>
            <label className="filter-select price-filter">
              <span className="filter-label">To</span>
              <select
                aria-label="Filter by maximum price"
                name="maxPrice"
                value={filters.maxPrice}
                onChange={updateFilter}
              >
                <option value="">Any price</option>
                <option value="2000">₹2,000</option>
                <option value="5000">₹5,000</option>
                <option value="10000">₹10,000</option>
              </select>
            </label>
          </div>
          <span className="product-count">{loading ? '…' : `${products.length} pieces`}</span>
        </div>

        {notice && <p className="shop-notice" role="status">{notice}</p>}
        {error && <p className="shop-error" role="alert">{error}</p>}
        {loading ? (
          <div className="shop-loading"><span className="loading-dot" /> Curating the collection…</div>
        ) : products.length === 0 ? (
          <div className="shop-empty">
            <h3>No pieces found just yet.</h3>
            <p>Try adjusting your search or browsing all categories.</p>
            <button type="button" className="text-link" onClick={() => setFilters({ search: '', category: '', minPrice: '', maxPrice: '' })}>
              Clear filters <ArrowRight size={15} />
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {products.map((product, index) => (
              <article className="shop-product-card" key={product._id}>
                <Link className="shop-product-image" to={`/product/${product._id}`}>
                  <img src={product.imageUrl} alt={product.name} loading={index > 3 ? 'lazy' : 'eager'} />
                  {index === 0 && <span className="product-ribbon">COPPER FAVOURITE</span>}
                  <span className="product-image-arrow"><ArrowUpRight size={17} /></span>
                </Link>
                <div className="shop-product-meta">
                  <span>{product.category}</span>
                  {product.stock <= 3 && <span className="almost-gone">{product.stock ? 'ALMOST GONE' : 'SOLD OUT'}</span>}
                </div>
                <div className="shop-product-title">
                  <Link to={`/product/${product._id}`}>{product.name}</Link>
                  <strong>{formatINR(product.price)}</strong>
                </div>
                <button
                  type="button"
                  className="add-to-bag-button"
                  disabled={product.stock < 1}
                  onClick={() => addToBag(product)}
                >
                  {product.stock > 0 ? <><ShoppingBag size={15} /> Add to bag</> : 'Out of stock'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
      <footer className="store-footer">
        <span className="store-brand"><span className="brand-mark">c</span> copper<span className="brand-period">.</span></span>
        <span>Considered things for everyday living.</span>
        <span>© 2026 Copper Studio</span>
      </footer>
    </main>
  );
}

export default Home;
