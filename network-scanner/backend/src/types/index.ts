import { Response } from 'express';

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
  sseClients: Set<Response>;
}

export type ScanStore = Map<string, ScanEntry>;
