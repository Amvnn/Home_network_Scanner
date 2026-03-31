import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { ScanStore, ScanEntry, ScanSummary, Finding } from '../types/index';
import { isValidIPv4 } from '../utils/networkUtils';
import { scanPorts } from '../services/portScanner';
import { checkDefaultCredentials } from '../services/credentialChecker';
import { checkFirmware } from '../services/firmwareChecker';
import { analyzeRouterConfig } from '../services/routerAnalyzer';
import { calculateRiskScore } from '../services/riskScorer';

// Extend ScanEntry with runtime tracking fields
interface ScanEntryRuntime extends ScanEntry {
  percent: number;
  currentPhase: string;
}

function serializeScanEntry(entry: ScanEntry): Omit<ScanEntry, 'sseClients'> {
  const { sseClients: _omit, ...rest } = entry as ScanEntryRuntime;
  return rest;
}

function emitScanEvent(scanEntry: ScanEntry, eventName: string, payload: unknown): void {
  const data = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of scanEntry.sseClients) {
    client.write(data);
  }
}

async function runScan(scanEntry: ScanEntryRuntime): Promise<void> {
  try {
    // Phase: init
    scanEntry.percent = 5;
    scanEntry.currentPhase = 'init';
    emitScanEvent(scanEntry, 'progress', { phase: 'init', percent: 5 });
    scanEntry.status = 'running';

    // Phase: port scan
    scanEntry.percent = 30;
    scanEntry.currentPhase = 'port_scan';
    emitScanEvent(scanEntry, 'progress', { phase: 'port_scan', percent: 30 });
    const portResults = await scanPorts(scanEntry.targetIP, scanEntry.scanDepth);
    for (const portResult of portResults) {
      if (!portResult.open) continue;
      const finding: Finding = {
        id: uuidv4(),
        severity: portResult.severity,
        category: 'port',
        title: `Open port detected: ${portResult.service} (${portResult.port})`,
        description: `Port ${portResult.port} (${portResult.service}) is open on ${scanEntry.targetIP}.`,
        affectedTarget: `${scanEntry.targetIP}:${portResult.port}`,
        fixInstructions: portResult.fixInstructions,
        technicalDetails: { port: portResult.port, service: portResult.service },
        discoveredAt: new Date().toISOString(),
      };
      scanEntry.findings.push(finding);
      emitScanEvent(scanEntry, 'finding', finding);
    }

    // Phase: credential check
    scanEntry.percent = 55;
    scanEntry.currentPhase = 'cred_check';
    emitScanEvent(scanEntry, 'progress', { phase: 'cred_check', percent: 55 });
    const openPortNumbers = portResults.filter((p) => p.open).map((p) => p.port);
    const credFindings = await checkDefaultCredentials(scanEntry.targetIP, openPortNumbers);
    for (const f of credFindings) {
      scanEntry.findings.push(f);
      emitScanEvent(scanEntry, 'finding', f);
    }

    // Phase: firmware
    scanEntry.percent = 70;
    scanEntry.currentPhase = 'firmware';
    emitScanEvent(scanEntry, 'progress', { phase: 'firmware', percent: 70 });
    const fwFindings = await checkFirmware(scanEntry.targetIP);
    for (const f of fwFindings) {
      scanEntry.findings.push(f);
      emitScanEvent(scanEntry, 'finding', f);
    }

    // Phase: router config
    scanEntry.percent = 85;
    scanEntry.currentPhase = 'router_cfg';
    emitScanEvent(scanEntry, 'progress', { phase: 'router_cfg', percent: 85 });
    const cfgFindings = await analyzeRouterConfig(scanEntry.targetIP);
    for (const f of cfgFindings) {
      scanEntry.findings.push(f);
      emitScanEvent(scanEntry, 'finding', f);
    }

    // Phase: scoring
    scanEntry.percent = 95;
    scanEntry.currentPhase = 'scoring';
    emitScanEvent(scanEntry, 'progress', { phase: 'scoring', percent: 95 });
    scanEntry.riskScore = calculateRiskScore(scanEntry.findings);
    const summary: ScanSummary = { critical: 0, high: 0, medium: 0, low: 0 };
    for (const f of scanEntry.findings) {
      summary[f.severity]++;
    }
    scanEntry.summary = summary;
    scanEntry.status = 'completed';
    scanEntry.completedAt = new Date().toISOString();

    emitScanEvent(scanEntry, 'complete', { riskScore: scanEntry.riskScore, summary: scanEntry.summary });

    scanEntry.percent = 100;
    scanEntry.currentPhase = 'complete';
    emitScanEvent(scanEntry, 'progress', { phase: 'complete', percent: 100 });

    // Close all SSE clients
    for (const client of scanEntry.sseClients) {
      client.end();
    }
    scanEntry.sseClients.clear();
  } catch (err) {
    scanEntry.status = 'failed';
    const message = err instanceof Error ? err.message : 'Unknown error';
    emitScanEvent(scanEntry, 'error', { message });
    for (const client of scanEntry.sseClients) {
      client.end();
    }
    scanEntry.sseClients.clear();
  }
}

export function scanRouter(scanStore: ScanStore): Router {
  const router = Router();

  // POST /api/scan/start
  router.post('/start', (req: Request, res: Response) => {
    const { targetIP, scanDepth = 'standard' } = req.body as {
      targetIP?: string;
      scanDepth?: 'quick' | 'standard' | 'deep';
    };

    if (!targetIP || !isValidIPv4(targetIP)) {
      res.status(400).json({ error: 'Invalid IPv4 address' });
      return;
    }

    const validDepths = ['quick', 'standard', 'deep'];
    const depth: 'quick' | 'standard' | 'deep' = validDepths.includes(scanDepth as string)
      ? (scanDepth as 'quick' | 'standard' | 'deep')
      : 'standard';

    const scanId = uuidv4();
    const scanEntry: ScanEntryRuntime = {
      scanId,
      status: 'pending',
      startedAt: new Date().toISOString(),
      completedAt: null,
      targetIP,
      targetSubnet: `${targetIP}/24`,
      scanDepth: depth,
      riskScore: 0,
      findings: [],
      summary: { critical: 0, high: 0, medium: 0, low: 0 },
      sseClients: new Set(),
      percent: 0,
      currentPhase: '',
    };

    scanStore.set(scanId, scanEntry);

    // Fire and forget
    runScan(scanEntry);

    res.status(201).json({ scanId });
  });

  // GET /api/scan/history — MUST be before /:scanId routes
  router.get('/history', (_req: Request, res: Response) => {
    const entries = Array.from(scanStore.values()).map(serializeScanEntry);
    res.json(entries);
  });

  // GET /api/scan/:scanId/stream — SSE
  router.get('/:scanId/stream', (req: Request, res: Response) => {
    const { scanId } = req.params;
    const scanEntry = scanStore.get(scanId);

    if (!scanEntry) {
      res.status(404).json({ error: 'Scan not found' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    scanEntry.sseClients.add(res);

    req.on('close', () => {
      scanEntry.sseClients.delete(res);
    });
  });

  // GET /api/scan/:scanId/status
  router.get('/:scanId/status', (req: Request, res: Response) => {
    const { scanId } = req.params;
    const scanEntry = scanStore.get(scanId) as ScanEntryRuntime | undefined;

    if (!scanEntry) {
      res.status(404).json({ error: 'Scan not found' });
      return;
    }

    res.json({
      status: scanEntry.status,
      percent: scanEntry.percent ?? 0,
      currentPhase: scanEntry.currentPhase ?? '',
    });
  });

  // GET /api/scan/:scanId/result
  router.get('/:scanId/result', (req: Request, res: Response) => {
    const { scanId } = req.params;
    const scanEntry = scanStore.get(scanId);

    if (!scanEntry) {
      res.status(404).json({ error: 'Scan not found' });
      return;
    }

    res.json(serializeScanEntry(scanEntry));
  });

  return router;
}
