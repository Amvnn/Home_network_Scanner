const BASE: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export interface Finding {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: 'port' | 'credential' | 'firmware' | 'configuration' | 'wifi';
  title: string;
  description: string;
  affectedTarget: string;
  fixInstructions: string[];
  technicalDetails: Record<string, unknown>;
  discoveredAt: string;
}

export interface ScanSummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface ScanEntry {
  scanId: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt: string;
  completedAt: string | null;
  targetIP: string;
  targetSubnet: string;
  scanDepth: 'quick' | 'standard' | 'deep';
  riskScore: number;
  findings: Finding[];
  summary: ScanSummary;
}

export async function startScan(
  targetIP: string,
  scanDepth: 'quick' | 'standard' | 'deep'
): Promise<{ scanId: string }> {
  const res = await fetch(`${BASE}/api/scan/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetIP, scanDepth }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export async function getScanStatus(
  scanId: string
): Promise<{ status: ScanEntry['status']; percent: number; currentPhase: string }> {
  const res = await fetch(`${BASE}/api/scan/${scanId}/status`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function getScanResult(scanId: string): Promise<ScanEntry> {
  const res = await fetch(`${BASE}/api/scan/${scanId}/result`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function getScanHistory(): Promise<ScanEntry[]> {
  const res = await fetch(`${BASE}/api/scan/history`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  // Handle both array and { scans: [] } shapes
  return Array.isArray(data) ? data : (data.scans ?? []);
}

export function createSSEConnection(scanId: string): EventSource {
  return new EventSource(`${BASE}/api/scan/${scanId}/stream`);
}

export async function generateReport(
  scanId: string,
  format: 'pdf' | 'html'
): Promise<Blob | string> {
  const res = await fetch(`${BASE}/api/report/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scanId, format }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return format === 'pdf' ? res.blob() : res.text();
}

export async function emailReport(scanId: string, email: string): Promise<void> {
  const res = await fetch(`${BASE}/api/report/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scanId, email }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
