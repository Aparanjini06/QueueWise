import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from './AuthContext.jsx';
import { errorText } from '../../lib/api.js';
import { Alert, Field, Split } from '../../components/ui.jsx';

export default function LoginPage() {
  const { token, notice, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  if (token) return <Navigate to="/staff" replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setMessage('');
    try { await login(email.trim(), password); }
    catch (error) { setMessage(errorText(error)); setBusy(false); }
  }
  return (
    <Split title="Welcome back" text={<p>Sign in to manage today’s patients and keep the queue moving.</p>}>
      <form className="card" onSubmit={submit}>
        <h1>Staff login</h1>
        <Alert>{message || notice}</Alert>
        <Field label="Email" icon={Mail} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Password" icon={Lock} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn full" disabled={busy}>{busy ? 'Signing in…' : 'Log in'}</button>
      </form>
    </Split>
  );
}
