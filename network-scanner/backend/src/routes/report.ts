import { Router, Request, Response } from 'express';
import { ScanStore } from '../types/index';
import { generatePDF, generateHTML } from '../services/reportGenerator';

export function reportRouter(scanStore: ScanStore): Router {
  const router = Router();

  // POST /api/report/generate
  router.post('/generate', (req: Request, res: Response) => {
    const { scanId, format } = req.body as { scanId?: string; format?: 'pdf' | 'html' };

    if (!scanId) {
      res.status(400).json({ error: 'scanId is required' });
      return;
    }

    if (format !== 'pdf' && format !== 'html') {
      res.status(400).json({ error: "format must be 'pdf' or 'html'" });
      return;
    }

    const scanEntry = scanStore.get(scanId);
    if (!scanEntry) {
      res.status(404).json({ error: 'Scan not found' });
      return;
    }

    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="scan-report-${scanId}.pdf"`);
      try {
        const doc = generatePDF(scanEntry);
        doc.pipe(res);
      } catch (err) {
        res.status(500).json({ error: 'Report generation failed' });
      }
      return;
    }

    // HTML
    try {
      const html = generateHTML(scanEntry);
      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (err) {
      res.status(500).json({ error: 'Report generation failed' });
    }
  });

  // POST /api/report/email
  router.post('/email', (req: Request, res: Response) => {
    const { scanId, email } = req.body as { scanId?: string; email?: string };

    if (!scanId) {
      res.status(400).json({ error: 'scanId is required' });
      return;
    }

    if (!email) {
      res.status(400).json({ error: 'email is required' });
      return;
    }

    if (!scanStore.has(scanId)) {
      res.status(404).json({ error: 'Scan not found' });
      return;
    }

    res.json({ message: 'Email sent (simulated)', email, scanId });
  });

  return router;
}
