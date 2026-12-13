import { useId, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Eye, EyeOff, HeartPulse, Stethoscope, CalendarCheck, Clock } from 'lucide-react';

export const Brand = () => <Link to="/" className="brand"><span><HeartPulse /></span>QueueWise</Link>;
export const Spinner = () => <div className="page" role="status" aria-label="Loading"><Skeleton /><Skeleton /></div>;
export const Skeleton = () => <div className="skeleton" />;
export const Alert = ({ children }) => children ? <p className="alert" role="alert">{children}</p> : null;
export const Badge = ({ status }) => <span className={`badge ${status}`}>{status}</span>;

export function Field({ label, error, icon: Icon, type = 'text', ...input }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const secret = type === 'password';
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="control">
        {Icon && <Icon />}
        <input id={id} type={secret && shown ? 'text' : type} aria-invalid={!!error} aria-describedby={error ? `${id}e` : undefined} {...input} />
        {secret && <button type="button" onClick={() => setShown(!shown)} aria-label={`${shown ? 'Hide' : 'Show'} ${label.toLowerCase()}`}>{shown ? <EyeOff /> : <Eye />}</button>}
      </div>
      {error && <small id={`${id}e`}>{error}</small>}
    </div>
  );
}

// Decorative only: no numbers or patient data.
export const Art = () => (
  <div className="art" aria-hidden="true">
    <div className="orb"><Stethoscope /></div>
    <div className="float a"><CalendarCheck /> Digital token</div>
    <div className="float b"><Clock /> Estimated wait</div>
    <div className="float c"><HeartPulse /> Care on time</div>
  </div>
);

export const Split = ({ title, text, children }) => (
  <div className="split">
    <aside className="panel"><h2>{title}</h2>{text}<Art /></aside>
    <div className="pane">{children}</div>
  </div>
);

export const PublicLayout = () => (
  <>
    <header className="top">
      <Brand />
      <nav><NavLink to="/register">Register</NavLink><NavLink to="/track">Track</NavLink><Link className="btn alt" to="/login">Staff Login</Link></nav>
    </header>
    <main><Outlet /></main>
    <footer><Brand /><p>Smart clinic queue management.</p><p>© {new Date().getFullYear()} QueueWise</p></footer>
  </>
);
