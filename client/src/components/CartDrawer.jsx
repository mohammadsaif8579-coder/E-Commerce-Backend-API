import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { deleteJson, getJson, postJson, putJson } from '../api';
import { formatINR } from '../format';

function CartDrawer({ open, onClose }) {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    getJson('/api/cart')
      .then((result) => {
        if (active) setCart(result);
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
  }, [open]);

  async function changeItem(productId, action) {
    setBusy(true);
    setError('');
    try {
      const currentItem = cart.items.find((item) => item.product.id === productId);
      const next = action === 'remove'
        ? await deleteJson(`/api/cart/${productId}`)
        : await putJson(`/api/cart/${productId}`, { quantity: currentItem.quantity + (action === 'increase' ? 1 : -1) });
      setCart(next);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function placeOrder() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await postJson('/api/orders', {});
      setCart({ items: [], total: 0 });
      setNotice('Your order is confirmed. Thank you for shopping with Copper.');
    } catch (requestError) {
      setError(requestError.message);
      try {
        setCart(await getJson('/api/cart'));
      } catch (refreshError) {
        setError(refreshError.message);
      }
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  return (
    <div className="drawer-layer">
      <button className="drawer-scrim" type="button" aria-label="Close shopping cart" onClick={onClose} />
      <aside className="cart-drawer" aria-label="Shopping cart" aria-modal="true" role="dialog">
        <div className="drawer-heading">
          <div>
            <p className="eyebrow">YOUR BAG</p>
            <h2>Shopping cart</h2>
          </div>
          <button type="button" className="icon-button" aria-label="Close cart" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {error && <p className="inline-alert" role="alert">{error}</p>}
        {notice && (
          <div className="order-confirmation" role="status">
            <p>{notice}</p>
            <Link to="/my-orders" onClick={onClose}>Track your order <ArrowRight size={15} /></Link>
          </div>
        )}
        {loading ? (
          <div className="drawer-empty"><div className="loading-dot" />Loading your bag…</div>
        ) : cart?.items?.length ? (
          <>
            <div className="drawer-items">
              {cart.items.map(({ product, quantity, lineTotal }) => (
                <article className="drawer-item" key={product.id}>
                  <img src={product.imageUrl} alt={product.name} />
                  <div className="drawer-item-info">
                    <h3>{product.name}</h3>
                    <p>{formatINR(product.price)}</p>
                    <div className="quantity-control">
                      <button
                        type="button"
                        aria-label={`Decrease ${product.name} quantity`}
                        disabled={busy || quantity <= 1}
                        onClick={() => changeItem(product.id, 'decrease')}
                      ><Minus size={13} /></button>
                      <span>{quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${product.name} quantity`}
                        disabled={busy || quantity >= product.stock}
                        onClick={() => changeItem(product.id, 'increase')}
                      ><Plus size={13} /></button>
                      <button
                        type="button"
                        className="remove-item"
                        aria-label={`Remove ${product.name}`}
                        disabled={busy}
                        onClick={() => changeItem(product.id, 'remove')}
                      ><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <strong>{formatINR(lineTotal)}</strong>
                </article>
              ))}
            </div>
            <div className="drawer-checkout">
              <div className="subtotal-row"><span>Subtotal</span><strong>{formatINR(cart.total)}</strong></div>
              <p>Shipping and taxes calculated at checkout.</p>
              <button type="button" className="button-primary checkout-button" disabled={busy} onClick={placeOrder}>
                {busy ? 'Please wait…' : 'Place order'} <ArrowRight size={17} />
              </button>
              <button type="button" className="drawer-continue" onClick={onClose}>Continue shopping</button>
            </div>
          </>
        ) : (
          <div className="drawer-empty">
            <span className="empty-bag-icon"><ShoppingBag size={24} /></span>
            <h3>Your bag is taking a breather</h3>
            <p>Find something lovely to bring home.</p>
            <button type="button" className="button-primary" onClick={() => { onClose(); navigate('/shop'); }}>
              Explore the shop <ArrowRight size={16} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

export default CartDrawer;
