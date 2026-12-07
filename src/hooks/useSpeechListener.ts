import { useEffect, useRef, useState } from 'react';
import { RecognitionController, browserRecognizerFactory, type ListenerStatus } from '../speech/recognitionController.js';

const windowTimers = {
  setTimeout: (fn: () => void, ms: number) => window.setTimeout(fn, ms),
  clearTimeout: (id: number) => window.clearTimeout(id)
};

export interface SpeechListener {
  supported: boolean;
  status: ListenerStatus;
  interim: string;
  error: string | null;
  start: () => void;
  stop: () => void;
}

/**
 * One RecognitionController (and so one browser recognizer) per mounted component.
 * onFinal always calls the latest callback without re-creating the recognizer.
 */
export function useSpeechListener(onFinal: (text: string) => void, lang = 'en-US'): SpeechListener {
  const [status, setStatus] = useState<ListenerStatus>('idle');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);
  const controllerRef = useRef<RecognitionController | null>(null);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  useEffect(() => {
    const controller = new RecognitionController(browserRecognizerFactory(), windowTimers, {
      onStatus: (s) => {
        setStatus(s);
        if (s === 'listening') setError(null);
      },
      onFinal: (t) => onFinalRef.current(t),
      onInterim: setInterim,
      onError: setError
    }, lang);
    controllerRef.current = controller;
    setSupported(controller.supported);
    setStatus(controller.status);
    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [lang]);

  return {
    supported,
    status,
    interim,
    error,
    start: () => controllerRef.current?.start(),
    stop: () => controllerRef.current?.stop()
  };
}
