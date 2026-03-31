import { Finding } from '../types/index';

export const SCORE_WEIGHTS: Record<Finding['severity'], number> = {
  critical: 25,
  high: 15,
  medium: 8,
  low: 3,
};

export function calculateRiskScore(findings: Finding[]): number {
  const raw = findings.reduce((sum, f) => sum + (SCORE_WEIGHTS[f.severity] ?? 0), 0);
  return Math.min(raw, 100);
}

export function getScoreBand(score: number): 'Low' | 'Moderate' | 'High' | 'Critical' {
  if (score <= 25) return 'Low';
  if (score <= 50) return 'Moderate';
  if (score <= 75) return 'High';
  return 'Critical';
}
