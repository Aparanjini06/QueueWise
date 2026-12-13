import { Navigate, NavLink } from 'react-router-dom';
import { LayoutDashboard, ListOrdered, LogOut } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.jsx';
import { Alert, Brand, Skeleton, Spinner } from '../../components/ui.jsx';
import { useStaffData } from './useStaffData.js';
import StatsCards from './StatsCards.jsx';
import QueueTable from './QueueTable.jsx';

export default function StaffLayout({ view }) {
  const { token, ready } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return ready ? <Workspace view={view} /> : <Spinner />;
}

function Workspace({ view }) {
  const { staff, logout } = useAuth();
  const data = useStaffData();
  return (
    <div className="staff">
      <aside>
        <Brand />
        <nav aria-label="Staff">
          <NavLink to="/staff" end><LayoutDashboard /> Dashboard</NavLink>
          <NavLink to="/staff/queue"><ListOrdered /> Queue</NavLink>
        </nav>
      </aside>
      <div>
        <header className="top">
          <b>{staff?.name}</b>
          <button className="btn alt" onClick={() => logout()}><LogOut /> Log out</button>
        </header>
        <main className="page">
          <h1>{view === 'queue' ? 'Today’s queue' : 'Dashboard'}</h1>
          <p className="muted">{data.stats?.serviceDate}</p>
          <Alert>{data.actionError}</Alert>
          <Alert>{data.loadError}</Alert>
          {data.stats ? <StatsCards stats={data.stats} /> : !data.loadError && <div className="stats"><Skeleton /><Skeleton /><Skeleton /></div>}
          {data.queue ? <QueueTable {...data} showTable={view === 'queue'} /> : !data.loadError && <Skeleton />}
        </main>
      </div>
    </div>
  );
}
