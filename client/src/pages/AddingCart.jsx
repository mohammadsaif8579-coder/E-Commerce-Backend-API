import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteJson, getJson, postJson, putJson } from '../api';
import { formatINR } from '../format';

function AddingCart() {
  const [cart, setCart] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [orderMessage, setOrderMessage] = useState('');

  const refreshCart = useCallback(async () => {
    return getJson('/api/cart');
  }, []);

  useEffect(() => {
    let active = true;
    refreshCart()
      .then((result) => {
        if (active) setCart(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => {
      active = false;
    };
  }, [refreshCart]);

  async function updateQuantity(productId, quantity) {
    setUpdating(true);
    setError('');
    try {
      setCart(await putJson(`/api/cart/${productId}`, { quantity }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdating(false);
    }
  }

  async function removeItem(productId) {
    setUpdating(true);
    setError('');
    try {
      setCart(await deleteJson(`/api/cart/${productId}`));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdating(false);
    }
  }

  async function placeOrder() {
    setUpdating(true);
    setError('');
    setOrderMessage('');
    try {
      const { order } = await postJson('/api/orders', {});
      setCart({ items: [], total: 0 });
      setOrderMessage(`Order placed successfully. Order ID: ${order._id}`);
    } catch (requestError) {
      setError(requestError.message);
      try {
        setCart(await refreshCart());
      } catch (refreshError) {
        setError(refreshError.message);
      }
    } finally {
      setUpdating(false);
    }
  }

  if (!cart && !error) return <p role="status">Loading cart...</p>;
  if (!cart) {
    return (
      <div>
        <p className="alert alert-danger" role="alert">{error}</p>
        <Link to="/home" className="btn btn-primary">Continue shopping</Link>
      </div>
    );
  }
  if (cart.items.length === 0) {
    return (
      <div className="text-center py-5">
        {error && <p className="alert alert-danger" role="alert">{error}</p>}
        {orderMessage && <p className="alert alert-success" role="status">{orderMessage}</p>}
        <h2>Your cart is empty</h2>
        <p className="text-muted">Browse products and add something you like.</p>
        <Link to="/home" className="btn btn-primary">Continue shopping</Link>
      </div>
    );
  }

  return (
    <main>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">Your Cart</h2>
        <Link to="/home" className="btn btn-outline-secondary">Continue shopping</Link>
      </div>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {orderMessage && <p className="alert alert-success" role="status">{orderMessage}</p>}
      <div className="list-group mb-4">
        {cart.items.map((item) => (
          <div
            className="list-group-item d-flex flex-column flex-md-row align-items-md-center gap-3"
            key={item.product.id}
          >
            <img
              src={item.product.imageUrl}
              alt={item.product.name}
              style={{ width: '80px', height: '80px', objectFit: 'contain' }}
            />
            <div className="flex-grow-1">
              <h5 className="mb-1">{item.product.name}</h5>
              <p className="mb-0 text-muted">{formatINR(item.product.price)} each</p>
            </div>
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary"
                aria-label={`Decrease quantity of ${item.product.name}`}
                disabled={updating || item.quantity <= 1}
                onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
              >
                -
              </button>
              <span aria-live="polite">{item.quantity}</span>
              <button
                type="button"
                className="btn btn-outline-secondary"
                aria-label={`Increase quantity of ${item.product.name}`}
                disabled={updating || item.quantity >= item.product.stock}
                onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
              >
                +
              </button>
            </div>
            <strong className="text-nowrap">{formatINR(item.lineTotal)}</strong>
            <button
              type="button"
              className="btn btn-outline-danger"
              disabled={updating}
              onClick={() => removeItem(item.product.id)}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <div className="text-end">
        <h4>Total: {formatINR(cart.total)}</h4>
        <button
          type="button"
          className="btn btn-success"
          disabled={updating || cart.items.length === 0}
          onClick={placeOrder}
        >
          {updating ? 'Please wait...' : 'Place order'}
        </button>
      </div>
    </main>
  );
}

export default AddingCart;
