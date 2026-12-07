/** Incremental NDJSON parser: feed it arbitrary text chunks, get whole JSON lines back. */
export function createNdjsonParser<T>(onEvent: (e: T) => void, onBadLine?: (line: string) => void) {
  let buffer = '';
  const emitLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      onEvent(JSON.parse(trimmed) as T);
    } catch {
      onBadLine?.(trimmed);
    }
  };
  return {
    push(chunk: string): void {
      buffer += chunk;
      let nl = buffer.indexOf('\n');
      while (nl !== -1) {
        emitLine(buffer.slice(0, nl));
        buffer = buffer.slice(nl + 1);
        nl = buffer.indexOf('\n');
      }
    },
    flush(): void {
      emitLine(buffer);
      buffer = '';
    }
  };
}
