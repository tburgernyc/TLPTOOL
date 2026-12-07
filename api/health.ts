import { nodeRoute } from '../server/nodeAdapter.js';

export default nodeRoute('GET', () => ({
  kind: 'json',
  status: 200,
  body: { status: 'ok', anthropicKeyConfigured: Boolean(process.env.ANTHROPIC_API_KEY?.trim()), time: new Date().toISOString() }
}));
