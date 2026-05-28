import { Hono } from 'hono';
import type { AuditLogEntry } from '@smtg/shared';

export const healthRoute = new Hono();

healthRoute.get('/', (c) => {
  const auditShape: Pick<AuditLogEntry, 'event' | 'session_id'> = {
    event: 'health_checked',
    session_id: 'health',
  };

  return c.json({
    ok: true,
    service: 'smtg-backend',
    event: auditShape.event,
  });
});
