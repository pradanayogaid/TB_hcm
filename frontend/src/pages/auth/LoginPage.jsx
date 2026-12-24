import { useState } from 'react';
import { login, getMe } from '../../api/auth';

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      const user = await getMe();
      onLogin(user);
    } catch (err) {
      setError(err.message || 'Gagal masuk.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={handleSubmit} autoComplete="on">
        <img src="/assets/logo-tekber.png" alt="TekBer ERP" />
        <h1>Masuk ke HCM</h1>
        <p>Human Capital Management • TekBer</p>
        <label htmlFor="loginEmail">Email</label>
        <input
          id="loginEmail"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label htmlFor="loginPassword">Password</label>
        <input
          id="loginPassword"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <div className="login-error" role="alert">
            {error}
          </div>
        )}
        <button type="submit" disabled={submitting}>
          Masuk
        </button>
      </form>
    </div>
  );
}
