// @vitest-environment jsdom
import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TarotTeleprompter } from '../src/components/TarotTeleprompter.js';

const setup = { sign: 'Leo' as const, start: '2026-12-01', end: '2026-12-31', topic: 'Career', readingFor: 'Collective' };

function ndjsonResponse(lines: object[]): Response {
  const body = lines.map((l) => `${JSON.stringify(l)}\n`).join('');
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      const bytes = new TextEncoder().encode(body);
      c.enqueue(bytes.slice(0, 17)); // split mid-line on purpose
      c.enqueue(bytes.slice(17));
      c.close();
    }
  });
  return new Response(stream, { status: 200, headers: { 'Content-Type': 'application/x-ndjson' } });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Teleprompter manual end-to-end (typed speech, no microphone)', () => {
  it('logs 13 typed cards, fires the reading request once, and appends the streamed text', async () => {
    const fetchMock = vi.fn(async () =>
      ndjsonResponse([
        { type: 'text', text: 'Okay Leo, ' },
        { type: 'text', text: 'that Sun card is loud.' },
        { type: 'done', stopReason: 'end_turn', model: 'claude-opus-5-5' }
      ])
    );
    vi.stubGlobal('fetch', fetchMock);
    Element.prototype.scrollTo = () => {};

    render(
      <StrictMode>
        <TarotTeleprompter setup={setup} introScript="Welcome back to Tarot Light Path, let me shuffle these cards." astrologyBrief="Theme: x" onExit={() => {}} />
      </StrictMode>
    );

    const input = screen.getByPlaceholderText(/Type what you said/);
    const say = (text: string) => {
      fireEvent.change(input, { target: { value: text } });
      fireEvent.submit(input.closest('form')!);
    };

    // Intro phase: card names are ignored.
    say('the sun is out and the moon is full, next card the tower');
    expect(screen.getByText(/Phase: Intro/)).toBeTruthy();
    fireEvent.click(screen.getByText('Start pulling cards now'));

    const lines = [
      'first card the sun', 'next card two of cups', 'next card the hermit reversed', 'three of wands', 'next card the star',
      'five of swords', 'ace of pentacles', 'the moon', 'queen of cups', 'next card the tower', 'knight of wands', 'six of cups'
    ];
    for (const l of lines) say(l);
    expect(fetchMock).not.toHaveBeenCalled();

    // Manual entry and voice race for card 13.
    const addCard = screen.getByText('Add card');
    const selects = addCard.closest('form')!.querySelectorAll('select');
    fireEvent.change(selects[0]!, { target: { value: 'major-21' } });
    await act(async () => {
      fireEvent.click(addCard);
    });
    say('bottom of the deck, the empress');

    await waitFor(() => expect(screen.getByText(/Reading complete/)).toBeTruthy());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/reading');
    const sent = JSON.parse(init.body as string) as { pulls: Array<{ cardId: string; orientation: string }> };
    expect(sent.pulls).toHaveLength(13);
    expect(sent.pulls[2]).toMatchObject({ cardId: 'major-9', orientation: 'reversed' });
    expect(sent.pulls[12]!.cardId).toBe('major-21');
    expect(document.body.textContent).toContain('that Sun card is loud.');
    expect(JSON.stringify(init.headers)).not.toMatch(/x-api-key|authorization/i);
  });
});
