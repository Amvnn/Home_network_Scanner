import { useCallback, useRef, useState } from 'react';
import { startScan as apiStartScan, getScanResult, Finding, ScanSummary } from '../services/api';
import { useSSE } from './useSSE';

export type ScanState = 'idle' | 'scanning' | 'complete' | 'error';

export interface UseScanReturn {
  scanState: ScanState;
  scanId: string | null;
  progress: number;
  currentPhase: string;
  findings: Finding[];
  riskScore: number;
  summary: ScanSummary;
  error: string | null;
  startScan: (targetIP: string, depth: 'quick' | 'standard' | 'deep') => void;
  reset: () => void;
  loadHistoricalScan: (scanId: string) => Promise<void>;
}

const DEFAULT_SUMMARY: ScanSummary = { critical: 0, high: 0, medium: 0, low: 0 };

export function useScan(): UseScanReturn {
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [scanId, setScanId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [currentPhase, setCurrentPhase] = useState('');
  const [findings, setFindings] = useState<Finding[]>([]);
  const [riskScore, setRiskScore] = useState(0);
  const [summary, setSummary] = useState<ScanSummary>(DEFAULT_SUMMARY);
  const [error, setError] = useState<string | null>(null);

  // Track active scanId in a ref so SSE callbacks always see the latest value
  const activeScanIdRef = useRef<string | null>(null);

  const startScan = useCallback(async (targetIP: string, depth: 'quick' | 'standard' | 'deep') => {
    setScanState('scanning');
    setProgress(0);
    setCurrentPhase('init');
    setFindings([]);
    setRiskScore(0);
    setSummary(DEFAULT_SUMMARY);
    setError(null);

    try {
      const { scanId: newScanId } = await apiStartScan(targetIP, depth);
      activeScanIdRef.current = newScanId;
      setScanId(newScanId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start scan';
      setError(message);
      setScanState('error');
    }
  }, []);

  const reset = useCallback(() => {
    activeScanIdRef.current = null;
    setScanId(null);
    setScanState('idle');
    setProgress(0);
    setCurrentPhase('');
    setFindings([]);
    setRiskScore(0);
    setSummary(DEFAULT_SUMMARY);
    setError(null);
  }, []);

  useSSE(scanId, {
    onProgress: ({ phase, percent }) => {
      setCurrentPhase(phase);
      setProgress(percent);
    },
    onFinding: (finding) => {
      setFindings((prev) => [...prev, finding]);
    },
    onComplete: ({ riskScore: score, summary: s }) => {
      setRiskScore(score);
      setSummary(s);
      setProgress(100);
      setScanState('complete');
    },
    onError: () => {
      setError('Scan failed. Please try again.');
      setScanState('error');
    },
  });

  const loadHistoricalScan = useCallback(async (id: string) => {
    try {
      const data = await getScanResult(id);
      activeScanIdRef.current = null;
      setScanId(data.scanId);
      setScanState('complete');
      setProgress(100);
      setCurrentPhase('complete');
      setFindings(data.findings);
      setRiskScore(data.riskScore);
      setSummary(data.summary);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load scan';
      setError(message);
      setScanState('error');
    }
  }, []);

  return {
    scanState,
    scanId,
    progress,
    currentPhase,
    findings,
    riskScore,
    summary,
    error,
    startScan,
    reset,
    loadHistoricalScan,
  };
}
