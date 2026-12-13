import { useRef, useState } from 'react';
import { Check, Inbox, PhoneCall, SkipForward } from 'lucide-react';
import { Badge } from '../../components/ui.jsx';

export default function QueueTable({ queue, busy, callNext, finish, showTable }) {
  const dialog = useRef(null);
  const [target, setTarget] = useState(null);
  const active = queue.find((t) => t.status === 'called');
  const waiting = queue.some((t) => t.status === 'waiting');
  const askSkip = (t) => { setTarget(t); dialog.current.showModal(); };
  const actions = (t) => (
    <div className="actions">
      <button className="btn" disabled={busy} onClick={() => finish(t.id, 'complete')}><Check /> Complete</button>
      <button className="btn danger" disabled={busy} onClick={() => askSkip(t)}><SkipForward /> Skip</button>
    </div>
  );
  return (
    <>
      <section className="card consult">
        <div>
          <h2>Active consultation</h2>
          {active ? <p><strong>Token {active.tokenNumber}</strong> {active.patient?.name}</p> : <p>{waiting ? 'Ready for the next patient.' : 'No patients are waiting.'}</p>}
        </div>
        {active ? actions(active) : <button className="btn" onClick={callNext} disabled={busy || !waiting}><PhoneCall /> Call next patient</button>}
      </section>
      {showTable && (
        <section className="card">
          {!queue.length ? <div className="empty"><Inbox /><h3>No patients yet</h3><p>Today’s registrations will appear here.</p></div> : (
            <div className="scroll">
              <table>
                <thead><tr>{['Token', 'Patient', 'Age', 'Phone', 'Status', 'Actions'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>
                  {queue.map((t) => (
                    <tr key={t.id} className={t.status === 'called' ? 'current' : ''}>
                      <td><b>{t.tokenNumber}</b></td>
                      <td>{t.patient?.name ?? 'Unavailable'}</td>
                      <td>{t.patient?.age}</td>
                      <td>{t.patient?.phone}</td>
                      <td><Badge status={t.status} /></td>
                      <td>{t.status === 'called' && actions(t)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <dialog ref={dialog} className="card" aria-labelledby="skip-title">
        <h2 id="skip-title">Skip token {target?.tokenNumber}?</h2>
        <p>This cannot be undone.</p>
        <div className="actions">
          <button className="btn alt" autoFocus onClick={() => dialog.current.close()}>Cancel</button>
          <button className="btn danger" disabled={busy} onClick={() => { dialog.current.close(); finish(target.id, 'skip'); }}>Skip patient</button>
        </div>
      </dialog>
    </>
  );
}
