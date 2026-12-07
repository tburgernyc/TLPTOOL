import { createNdjsonParser } from '../src/lib/ndjson.js';

describe('createNdjsonParser', () => {
  it('reassembles lines split across chunks and skips bad lines', () => {
    const events: unknown[] = [];
    const bad: string[] = [];
    const p = createNdjsonParser((e) => events.push(e), (l) => bad.push(l));
    p.push('{"type":"text","text":"Hel');
    p.push('lo"}\n{"type":"te');
    p.push('xt","text":" world"}\nnot json\n');
    p.push('{"type":"done","stopReason":"end_turn","model":"m"}');
    p.flush();
    expect(events).toEqual([
      { type: 'text', text: 'Hello' },
      { type: 'text', text: ' world' },
      { type: 'done', stopReason: 'end_turn', model: 'm' }
    ]);
    expect(bad).toEqual(['not json']);
  });
});
