import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { calculateRiskScore, getScoreBand, SCORE_WEIGHTS } from './riskScorer';
import { Finding } from '../types/index';

// Minimal Finding factory
function makeFinding(severity: Finding['severity']): Finding {
  return {
    id: '1',
    severity,
    category: 'port',
    title: 'Test',
    description: 'Test',
    affectedTarget: '192.168.1.1',
    fixInstructions: [],
    technicalDetails: {},
    discoveredAt: new Date().toISOString(),
  };
}

// Arbitrary for a single Finding with a random severity
const findingArb = fc.constantFrom<Finding['severity']>('critical', 'high', 'medium', 'low')
  .map(makeFinding);

describe('calculateRiskScore', () => {
  it('returns 0 for empty findings', () => {
    expect(calculateRiskScore([])).toBe(0);
  });

  it('applies correct weights for a single critical finding', () => {
    expect(calculateRiskScore([makeFinding('critical')])).toBe(25);
  });

  it('applies correct weights for a single high finding', () => {
    expect(calculateRiskScore([makeFinding('high')])).toBe(15);
  });

  it('applies correct weights for a single medium finding', () => {
    expect(calculateRiskScore([makeFinding('medium')])).toBe(8);
  });

  it('applies correct weights for a single low finding', () => {
    expect(calculateRiskScore([makeFinding('low')])).toBe(3);
  });

  it('caps score at 100 with many critical findings', () => {
    const findings = Array.from({ length: 10 }, () => makeFinding('critical'));
    expect(calculateRiskScore(findings)).toBe(100);
  });

  /**
   * **Validates: Requirements 7.1, 7.2**
   * Property: result is always in [0, 100]
   */
  it('always returns a value in [0, 100]', () => {
    fc.assert(
      fc.property(fc.array(findingArb), (findings) => {
        const score = calculateRiskScore(findings);
        return score >= 0 && score <= 100;
      })
    );
  });

  /**
   * **Validates: Requirements 7.1**
   * Property: adding more findings never decreases the score (monotonicity)
   */
  it('adding more findings never decreases the score (monotonicity)', () => {
    fc.assert(
      fc.property(fc.array(findingArb), findingArb, (findings, extra) => {
        const before = calculateRiskScore(findings);
        const after = calculateRiskScore([...findings, extra]);
        return after >= before;
      })
    );
  });
});

describe('getScoreBand', () => {
  it('returns Low for 0', () => expect(getScoreBand(0)).toBe('Low'));
  it('returns Low for 25', () => expect(getScoreBand(25)).toBe('Low'));
  it('returns Moderate for 26', () => expect(getScoreBand(26)).toBe('Moderate'));
  it('returns Moderate for 50', () => expect(getScoreBand(50)).toBe('Moderate'));
  it('returns High for 51', () => expect(getScoreBand(51)).toBe('High'));
  it('returns High for 75', () => expect(getScoreBand(75)).toBe('High'));
  it('returns Critical for 76', () => expect(getScoreBand(76)).toBe('Critical'));
  it('returns Critical for 100', () => expect(getScoreBand(100)).toBe('Critical'));
});

describe('SCORE_WEIGHTS', () => {
  it('has correct weights', () => {
    expect(SCORE_WEIGHTS.critical).toBe(25);
    expect(SCORE_WEIGHTS.high).toBe(15);
    expect(SCORE_WEIGHTS.medium).toBe(8);
    expect(SCORE_WEIGHTS.low).toBe(3);
  });
});
