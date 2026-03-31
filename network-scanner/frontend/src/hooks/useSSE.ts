import { useEffect, useRef } from 'react';
import { createSSEConnection, Finding, ScanSummary } from '../services/api';

export interface ProgressEvent {
  phase: string;
  percent: number;
}

export interface CompleteEvent {
  riskScore: number;
  summary: ScanSummary;
}

export interface UseSSEOptions {
  onProgress: (data: ProgressEvent) => void;
  onFinding: (finding: Finding) => void;
  onComplete: (data: CompleteEvent) => void;
  onError: (err: Event) => void;
}

export function useSSE(scanId: string | null, options: UseSSEOptions): void {
  // Keep latest callbacks in a ref so the effect doesn't need to re-run when they change
  const callbacksRef = useRef(options);
  callbacksRef.current = options;

  useEffect(() => {
    if (!scanId) return;

    const es = createSSEConnection(scanId);

    es.addEventListener('progress', (e: MessageEvent) => {
      try {
        callbacksRef.current.onProgress(JSON.parse(e.data) as ProgressEvent);
      } catch {
        // ignore malformed events
      }
    });

    es.addEventListener('finding', (e: MessageEvent) => {
      try {
        callbacksRef.current.onFinding(JSON.parse(e.data) as Finding);
      } catch {
        // ignore malformed events
      }
    });

    es.addEventListener('complete', (e: MessageEvent) => {
      try {
        callbacksRef.current.onComplete(JSON.parse(e.data) as CompleteEvent);
      } catch {
        // ignore malformed events
      }
    });

    es.addEventListener('error', (e: Event) => {
      callbacksRef.current.onError(e);
    });

    return () => {
      es.close();
    };
  }, [scanId]);
}
