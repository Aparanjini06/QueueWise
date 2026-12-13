import { Link } from 'react-router-dom';
import { Activity, Clock, LayoutDashboard, Search, Ticket, UserPlus } from 'lucide-react';
import { Art } from '../../components/ui.jsx';

const steps = [
  ['Register', 'Enter your name, age and phone number.'],
  ['Get your token', 'Receive a token number and a private tracking ID.'],
  ['Track your turn', 'Watch your place update until you are called.'],
];
const features = [
  [Ticket, 'Digital tokens', 'A new daily sequence, issued in seconds.'],
  [Activity, 'Live tracking', 'Status refreshes every 10 seconds.'],
  [Clock, 'Estimated waiting time', 'Know roughly how long you have.'],
  [LayoutDashboard, 'Clinic management', 'Staff call, complete and skip from one screen.'],
];

export default function LandingPage() {
  return (
    <>
      <section className="hero wrap">
        <div>
          <h1>Smarter Queues. Better Care.</h1>
          <p>Register for today’s clinic queue and follow your turn from your phone.</p>
          <div className="actions">
            <Link className="btn" to="/register"><UserPlus /> Register Patient</Link>
            <Link className="btn alt" to="/track"><Search /> Track My Queue</Link>
          </div>
        </div>
        <Art />
      </section>
      <section className="wrap">
        <h2>How it works</h2>
        <ol className="grid">{steps.map(([t, d], i) => <li className="card lift" key={t}><b className="num">{i + 1}</b><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </section>
      <section className="wrap">
        <h2>Built for patients and clinics</h2>
        <div className="grid">{features.map(([Icon, t, d]) => <article className="card lift" key={t}><span className="ico"><Icon /></span><h3>{t}</h3><p>{d}</p></article>)}</div>
      </section>
    </>
  );
}
