import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cake, CircleCheck, Copy, Phone, User } from 'lucide-react';
import { api, errorText } from '../../lib/api.js';
import { Alert, Field, Split } from '../../components/ui.jsx';

const empty = { name: '', age: '', phone: '' };
// Mirrors server/src/modules/patients/patient.validation.js
function validate({ name, age, phone }) {
  const errors = {};
  if (!name.trim() || name.trim().length > 100) errors.name = 'Enter a name of 1 to 100 characters.';
  if (!/^\d+$/.test(age) || Number(age) > 120) errors.age = 'Enter a whole age from 0 to 120.';
  if (!/^\+?[1-9]\d{6,14}$/.test(phone.replace(/[\s().-]/g, ''))) errors.phone = 'Enter 7 to 15 digits, not starting with 0.';
  return errors;
}

export default function RegisterPage() {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [copied, setCopied] = useState('');
  const [reveal, setReveal] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    setMessage('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const { data } = await api.post('/patients/register', { name: form.name.trim(), age: Number(form.age), phone: form.phone });
      setTicket(data);
    } catch (error) { setMessage(errorText(error)); }
    setBusy(false);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(ticket.trackingId); setCopied('Copied'); }
    catch { setCopied('Copy failed. Select the ID and copy it manually'); }
  }

  const bind = (key) => ({ value: form[key], error: errors[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const reset = () => { setTicket(null); setForm(empty); setCopied(''); setReveal(false); };
  return (
    <Split title="Join today’s queue" text={<ul><li>Fill in the patient’s details.</li><li>Copy the tracking ID. It is shown only once.</li><li>Follow your turn on the Track page.</li></ul>}>
      {ticket ? (
        <section className="card token">
          <CircleCheck className="ok" />
          <h1>You’re in the queue</h1>
          <p>Your token number</p>
          <strong className="big">{ticket.tokenNumber}</strong>
          <div className="pair">
            <div><b>{ticket.queuePosition}</b>Queue position</div>
            <div><b>{ticket.estimatedWaitMinutes} min</b>Estimated wait</div>
          </div>
          <code>{reveal ? ticket.trackingId : '•'.repeat(24)}</code>
          <div className="actions">
            <button className="btn" onClick={copy}><Copy /> {copied || 'Copy tracking ID'}</button>
            <button className="btn alt" onClick={() => setReveal(!reveal)}>{reveal ? 'Hide ID' : 'Show ID'}</button>
            <Link className="btn alt" to="/track" state={{ trackingId: ticket.trackingId }}>Track my queue</Link>
            <button className="btn alt" onClick={reset}>Register another</button>
          </div>
        </section>
      ) : (
        <form className="card" onSubmit={submit} noValidate>
          <h1>Register patient</h1>
          <Alert>{message}</Alert>
          <Field label="Full name" icon={User} autoComplete="name" {...bind('name')} />
          <Field label="Age" icon={Cake} inputMode="numeric" {...bind('age')} />
          <Field label="Phone number" icon={Phone} type="tel" autoComplete="tel" {...bind('phone')} />
          <button className="btn full" disabled={busy}>{busy ? 'Generating…' : 'Generate token'}</button>
        </form>
      )}
    </Split>
  );
}
