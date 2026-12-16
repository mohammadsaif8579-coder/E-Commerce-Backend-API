import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { postJson } from '../api';

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await postJson('/login', { email, password });
      localStorage.setItem('auth-token', result.token);
      localStorage.setItem('auth-user', JSON.stringify(result.user));
      navigate(result.user.role === 'admin' ? '/admin' : (location.state?.from?.pathname || '/shop'), {
        replace: true,
      });
    } catch (requestError) {
      setError(requestError.message || 'Unable to log in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="col-md-4 mx-auto">
      <h2>Login</h2>
      {location.state?.signupSuccess && (
        <p className="alert alert-success" role="status">{location.state.signupSuccess}</p>
      )}
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      <form onSubmit={handleSubmit}>
        <input
          type="email"
          className="form-control mb-2"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          className="form-control mb-2"
          placeholder="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" className="btn btn-success w-100 mb-2" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
      <Link to="/signup">Don't have an account? Sign Up</Link>
    </div>
  );
}

export default Login;
