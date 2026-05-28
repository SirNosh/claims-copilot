import { Hono } from 'hono';
import { chatTurnRoute } from './routes/chat-turn.js';
import { demoClaimRoute } from './routes/demo-claim.js';
import { healthRoute } from './routes/health.js';

export const app = new Hono();

app.use('*', async (c, next) => {
  c.header('access-control-allow-origin', '*');
  c.header('access-control-allow-methods', 'GET,POST,OPTIONS');
  c.header('access-control-allow-headers', 'content-type');

  if (c.req.method === 'OPTIONS') {
    return c.body(null, 204);
  }

  await next();
});

app.route('/health', healthRoute);
app.route('/api/chat/turn', chatTurnRoute);
app.route('/demo-claim', demoClaimRoute);
