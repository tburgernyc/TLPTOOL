import { handleReading } from '../server/handlers.js';
import { envDeps, nodeRoute } from '../server/nodeAdapter.js';

export default nodeRoute('POST', (body) => handleReading(body, envDeps()));
