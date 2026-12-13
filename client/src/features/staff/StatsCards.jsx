import { CheckCircle2, Clock, SkipForward, Stethoscope, Ticket, Users } from 'lucide-react';

const cards = [
  ['totalRegistrations', 'Total registrations', Users],
  ['waiting', 'Waiting', Clock],
  ['called', 'In consultation', Stethoscope],
  ['completed', 'Completed', CheckCircle2],
  ['skipped', 'Skipped', SkipForward],
  ['currentToken', 'Last token issued', Ticket],
];
export default function StatsCards({ stats }) {
  return (
    <div className="stats">
      {cards.map(([key, label, Icon]) => (
        <div className={`card lift ${key}`} key={key}><Icon /><strong>{stats[key]}</strong><span>{label}</span></div>
      ))}
    </div>
  );
}
