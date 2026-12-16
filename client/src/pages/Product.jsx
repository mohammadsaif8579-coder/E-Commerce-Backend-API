import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getJson, postJson } from '../api';
import { formatINR } from '../format';

function Product() {
  const { id } = useParams();
  return <ProductDetails key={id} id={id} />;
}

function ProductDetails({ id }) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson(`/api/products/${id}`)
      .then(({ product: result }) => {
        if (active) setProduct(result);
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
  }, [id]);

  async function addToCart() {
    setAdding(true);
    setMessage('');
    setError('');
    try {
      await postJson('/api/cart', { productId: product._id, quantity: 1 });
      setMessage('Added to your cart.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setAdding(false);
    }
  }

  if (loading) return <p role="status">Loading product...</p>;
  if (error && !product) {
    return (
      <div>
        <p className="alert alert-danger" role="alert">{error}</p>
        <Link to="/home" className="btn btn-outline-secondary">Back to products</Link>
      </div>
    );
  }

  return (
    <main>
      <Link to="/shop" className="btn btn-outline-secondary mb-3">Back to products</Link>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {message && <p className="alert alert-success" role="status">{message}</p>}
      <div className="row">
        <div className="col-md-5 text-center">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="img-fluid"
            style={{ maxHeight: '400px' }}
          />
        </div>
        <div className="col-md-7">
          <h3>{product.name}</h3>
          <p className="text-muted">{product.category}</p>
          <h4>{formatINR(product.price)}</h4>
          <p>{product.description}</p>
          <p>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</p>
          <button
            className="btn btn-success"
            type="button"
            disabled={adding || product.stock < 1}
            onClick={addToCart}
          >
            {adding ? 'Adding...' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </main>
  );
}

export default Product;
