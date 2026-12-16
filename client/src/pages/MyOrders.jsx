import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, PackageCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getJson } from '../api';
import { formatDate, formatINR } from '../format';

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson('/api/orders/my-orders?limit=100')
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

  return (
    <main className="customer-orders-page">
      <Link to="/shop" className="back-to-shop"><ArrowLeft size={15} /> Back to the shop</Link>
      <div className="orders-page-heading">
        <div>
          <p className="eyebrow">YOUR COPPER ACCOUNT</p>
          <h1>Order history</h1>
          <p>Your orders, all in one place. We’ll keep you posted along the way.</p>
        </div>
        <span className="orders-heading-icon"><PackageCheck size={25} /></span>
      </div>
      {error && <p className="shop-error" role="alert">{error}</p>}
      {loading ? (
        <div className="shop-loading"><span className="loading-dot" /> Loading your orders…</div>
      ) : orders.length === 0 ? (
        <div className="shop-empty">
          <h3>No orders to see here (yet).</h3>
          <p>When you find something you love, your order will show up here.</p>
          <Link to="/shop" className="button-primary">Browse the collection <ArrowUpRight size={16} /></Link>
        </div>
      ) : (
        <div className="customer-order-list">
          {orders.map((order) => (
            <article className="customer-order-card" key={order._id}>
              <div className="customer-order-top">
                <div>
                  <span className="order-reference">ORDER #{order._id.slice(-8).toUpperCase()}</span>
                  <span className="customer-order-date">{formatDate(order.createdAt)}</span>
                </div>
                <span className={`status-pill status-${order.status.toLowerCase()}`}>{order.status}</span>
              </div>
              <div className="customer-order-products">
                {order.items.map((item) => (
                  <div className="customer-order-product" key={`${order._id}-${item.product}`}>
                    <span>{item.productName} <small>× {item.quantity}</small></span>
                    <strong>{formatINR(item.price * item.quantity)}</strong>
                  </div>
                ))}
              </div>
              <div className="customer-order-total"><span>Total paid</span><strong>{formatINR(order.totalAmount)}</strong></div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default MyOrders;
