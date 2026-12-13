import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorText } from '../../lib/api.js';

export function useStaffData() {
  const [stats, setStats] = useState(null);
  const [queue, setQueue] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const latest = useRef(0);
  const lock = useRef(false);

  const refresh = useCallback(async () => {
    const request = ++latest.current;
    try {
      const [s, q] = await Promise.all([api.get('/dashboard/stats'), api.get('/queue/today')]);
      if (request !== latest.current) return; // ignore stale responses
      setStats(s.data); setQueue(q.data.queue); setLoadError('');
    } catch (error) {
      if (request === latest.current) setLoadError(errorText(error));
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 10000);
    return () => clearInterval(timer);
  }, [refresh]);

  async function run(call) {
    if (lock.current) return; // blocks double clicks
    lock.current = true; setBusy(true); setActionError('');
    try { await call(); }
    catch (error) { setActionError(errorText(error)); }
    await refresh();
    lock.current = false; setBusy(false);
  }
  return {
    stats, queue, loadError, actionError, busy,
    callNext: () => run(() => api.post('/queue/call-next')),
    // id is the MongoDB ticket id from /queue/today
    finish: (id, action) => run(() => api.patch(`/queue/${id}/${action}`)),
  };
}
