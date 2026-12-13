import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, SkipForward } from 'lucide-react';
import { api, errorText } from '../../lib/api.js';
import { Alert, Badge, Field, Skeleton } from '../../components/ui.jsx';

export default function TrackPage() {
  const initial = useLocation().state?.trackingId || '';
  const [input, setInput] = useState(initial);
  const [query, setQuery] = useState({ id: initial });
  const [ticket, setTicket] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [updated, setUpdated] = useState('');

  useEffect(() => {
    if (!query.id) return;
    let active = true;
    let timer;
    setTicket(null); setMessage(''); setLoading(true);
    async function load() {
      let again = true;
      try {
        const { data } = await api.get(`/queue/status/${encodeURIComponent(query.id)}`);
        if (!active) return;
        setTicket(data); setMessage('');
        setUpdated(new Date().toLocaleTimeString());
        again = !['completed', 'skipped'].includes(data.status);
      } catch (error) {
        if (!active) return;
        const invalid = [400, 404].includes(error.response?.status);
        if (invalid) setTicket(null);
        setMessage(invalid ? 'Tracking ID not found. Check that you copied all 43 characters.' : errorText(error));
        again = !invalid;
      }
      setLoading(false);
      if (again) timer = setTimeout(load, 10000);
    }
    load();
    return () => { active = false; clearTimeout(timer); };
  }, [query]);

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const status = ticket?.status;
  const step = { waiting: 1, called: 2, completed: 3 }[status];
  const done = ['completed', 'skipped'].includes(status);
  const note = { waiting: 'You are in the queue.', called: 'It’s your turn. Please go to the consultation room.', completed: 'Your consultation is complete.' };
  return (
    <div className="narrow page">
      <h1>Track your queue</h1>
      <form className="card search" onSubmit={(e) => { e.preventDefault(); setQuery({ id: input.trim() }); }}>
        <Field label="Tracking ID" type="password" autoComplete="off" icon={Search} value={input} onChange={(e) => setInput(e.target.value)} required />
        <button className="btn">Check status</button>
      </form>
      <Alert>{message}</Alert>
      {loading && <Skeleton />}
      {ticket && (
        <section className="card token" aria-live="polite">
          <span className={`live ${done ? 'off' : message ? 'warn' : ''}`}>{done ? 'Updates stopped' : message ? 'Reconnecting' : 'Live'}</span>
          {ticket.serviceDate !== today && <Alert>This token is for {ticket.serviceDate}, not today.</Alert>}
          <p>Token number</p>
          <strong className="big">{ticket.tokenNumber}</strong>
          <Badge status={status} />
          {status === 'skipped' ? (
            <div className="skipped-box"><SkipForward /><b>Your token was skipped.</b> Please speak to reception.</div>
          ) : (
            <>
              <p>{note[status]}</p>
              <ol className="timeline">{['Registered', 'Waiting', 'Called', 'Completed'].map((name, i) => (
                <li key={name} className={i < step || status === 'completed' ? 'done' : i === step ? 'now' : ''} aria-current={i === step ? 'step' : undefined}>{name}</li>
              ))}</ol>
            </>
          )}
          {status === 'waiting' && (
            <div className="pair">
              <div><b>{ticket.queuePosition}</b>Queue position</div>
              <div><b>{ticket.estimatedWaitMinutes} min</b>Estimated wait</div>
            </div>
          )}
          <small className="muted">Last updated {updated}</small>
        </section>
      )}
    </div>
  );
}
