import { handleTransits } from '../server/handlers.js';
import { nodeRoute } from '../server/nodeAdapter.js';

export default nodeRoute('POST', (body) => handleTransits(body));
