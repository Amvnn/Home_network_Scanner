import PDFDocument from 'pdfkit';
import { ScanEntry, Finding } from '../types/index';

const SEVERITY_COLORS: Record<Finding['severity'], string> = {
  critical: '#dc2626',
  high: '#ea580c',
  medium: '#d97706',
  low: '#16a34a',
};

function getRiskBand(score: number): string {
  if (score <= 25) return 'Low';
  if (score <= 50) return 'Moderate';
  if (score <= 75) return 'High';
  return 'Critical';
}

export function generatePDF(scanData: ScanEntry): PDFKit.PDFDocument {
  const doc = new PDFDocument({ margin: 50 });

  // Title
  doc.fontSize(24).fillColor('#1e293b').text('Network Security Scan Report', { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(10).fillColor('#64748b').text(`Generated: ${new Date().toISOString()}`, { align: 'center' });
  doc.moveDown(1.5);

  // Scan info
  doc.fontSize(14).fillColor('#1e293b').text('Scan Details');
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#e2e8f0').stroke();
  doc.moveDown(0.5);

  doc.fontSize(11).fillColor('#334155');
  doc.text(`Target IP: ${scanData.targetIP}`);
  doc.text(`Scan Depth: ${scanData.scanDepth}`);
  doc.text(`Started: ${scanData.startedAt}`);
  if (scanData.completedAt) doc.text(`Completed: ${scanData.completedAt}`);
  doc.text(`Status: ${scanData.status}`);
  doc.moveDown(1);

  // Risk score
  const band = getRiskBand(scanData.riskScore);
  doc.fontSize(14).fillColor('#1e293b').text('Risk Score');
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#e2e8f0').stroke();
  doc.moveDown(0.5);
  doc.fontSize(36).fillColor(SEVERITY_COLORS[band.toLowerCase() === 'moderate' ? 'medium' : band.toLowerCase() as Finding['severity']] ?? '#1e293b')
    .text(`${scanData.riskScore} / 100`, { align: 'center' });
  doc.fontSize(14).fillColor('#64748b').text(`Risk Band: ${band}`, { align: 'center' });
  doc.moveDown(1);

  // Summary
  doc.fontSize(14).fillColor('#1e293b').text('Summary');
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#e2e8f0').stroke();
  doc.moveDown(0.5);
  doc.fontSize(11).fillColor('#334155');
  doc.text(`Critical: ${scanData.summary.critical}   High: ${scanData.summary.high}   Medium: ${scanData.summary.medium}   Low: ${scanData.summary.low}`);
  doc.moveDown(1);

  // Findings grouped by severity
  const severities: Finding['severity'][] = ['critical', 'high', 'medium', 'low'];
  for (const sev of severities) {
    const group = scanData.findings.filter(f => f.severity === sev);
    if (group.length === 0) continue;

    doc.fontSize(14).fillColor(SEVERITY_COLORS[sev]).text(`${sev.toUpperCase()} (${group.length})`);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor(SEVERITY_COLORS[sev]).stroke();
    doc.moveDown(0.5);

    for (const finding of group) {
      doc.fontSize(12).fillColor('#1e293b').text(finding.title);
      doc.fontSize(10).fillColor('#475569').text(finding.description);
      doc.fontSize(10).fillColor('#64748b').text(`Target: ${finding.affectedTarget}   Category: ${finding.category}`);
      if (finding.fixInstructions.length > 0) {
        doc.fontSize(10).fillColor('#1e293b').text('Fix Instructions:');
        finding.fixInstructions.forEach((step, i) => {
          doc.fontSize(10).fillColor('#475569').text(`  ${i + 1}. ${step}`);
        });
      }
      doc.moveDown(0.75);
    }
    doc.moveDown(0.5);
  }

  doc.end();
  return doc;
}

export function generateHTML(scanData: ScanEntry): string {
  const band = getRiskBand(scanData.riskScore);

  const bandColor: Record<string, string> = {
    Low: '#16a34a',
    Moderate: '#d97706',
    High: '#f97316',
    Critical: '#dc2626',
  };

  const severityBadge = (sev: Finding['severity']) =>
    `<span style="display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:700;color:#fff;background:${SEVERITY_COLORS[sev]};text-transform:uppercase;">${sev}</span>`;

  const severities: Finding['severity'][] = ['critical', 'high', 'medium', 'low'];

  const findingSections = severities
    .map(sev => {
      const group = scanData.findings.filter(f => f.severity === sev);
      if (group.length === 0) return '';
      const cards = group
        .map(
          f => `
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin-bottom:12px;background:#fff;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
            ${severityBadge(f.severity)}
            <strong style="font-size:14px;color:#1e293b;">${escapeHtml(f.title)}</strong>
          </div>
          <p style="margin:0 0 6px;color:#475569;font-size:13px;">${escapeHtml(f.description)}</p>
          <p style="margin:0 0 6px;color:#64748b;font-size:12px;">Target: <code>${escapeHtml(f.affectedTarget)}</code> &nbsp;|&nbsp; Category: ${escapeHtml(f.category)}</p>
          ${
            f.fixInstructions.length > 0
              ? `<div style="margin-top:8px;">
              <strong style="font-size:12px;color:#1e293b;">Fix Instructions:</strong>
              <ol style="margin:4px 0 0 16px;padding:0;color:#475569;font-size:12px;">
                ${f.fixInstructions.map(s => `<li>${escapeHtml(s)}</li>`).join('')}
              </ol>
            </div>`
              : ''
          }
        </div>`
        )
        .join('');

      return `
      <div style="margin-bottom:24px;">
        <h3 style="color:${SEVERITY_COLORS[sev]};border-bottom:2px solid ${SEVERITY_COLORS[sev]};padding-bottom:6px;margin-bottom:12px;font-size:16px;">
          ${sev.toUpperCase()} <span style="font-weight:400;font-size:13px;color:#64748b;">(${group.length} finding${group.length !== 1 ? 's' : ''})</span>
        </h3>
        ${cards}
      </div>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Network Security Scan Report</title>
</head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f8fafc;margin:0;padding:32px;color:#1e293b;">
  <div style="max-width:800px;margin:0 auto;background:#fff;border-radius:12px;box-shadow:0 2px 12px rgba(0,0,0,0.08);overflow:hidden;">

    <!-- Header -->
    <div style="background:#1e293b;padding:32px;text-align:center;">
      <h1 style="margin:0;color:#fff;font-size:26px;">Network Security Scan Report</h1>
      <p style="margin:8px 0 0;color:#94a3b8;font-size:13px;">Generated: ${new Date().toISOString()}</p>
    </div>

    <div style="padding:32px;">

      <!-- Scan Details -->
      <section style="margin-bottom:28px;">
        <h2 style="font-size:18px;border-bottom:1px solid #e2e8f0;padding-bottom:8px;margin-bottom:14px;">Scan Details</h2>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <tr><td style="padding:5px 0;color:#64748b;width:140px;">Target IP</td><td style="color:#1e293b;"><code>${escapeHtml(scanData.targetIP)}</code></td></tr>
          <tr><td style="padding:5px 0;color:#64748b;">Scan Depth</td><td style="color:#1e293b;">${escapeHtml(scanData.scanDepth)}</td></tr>
          <tr><td style="padding:5px 0;color:#64748b;">Status</td><td style="color:#1e293b;">${escapeHtml(scanData.status)}</td></tr>
          <tr><td style="padding:5px 0;color:#64748b;">Started</td><td style="color:#1e293b;">${escapeHtml(scanData.startedAt)}</td></tr>
          ${scanData.completedAt ? `<tr><td style="padding:5px 0;color:#64748b;">Completed</td><td style="color:#1e293b;">${escapeHtml(scanData.completedAt)}</td></tr>` : ''}
        </table>
      </section>

      <!-- Risk Score -->
      <section style="margin-bottom:28px;text-align:center;padding:24px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
        <div style="font-size:56px;font-weight:800;color:${bandColor[band] ?? '#1e293b'};line-height:1;">${scanData.riskScore}</div>
        <div style="font-size:14px;color:#64748b;margin-top:4px;">out of 100</div>
        <div style="display:inline-block;margin-top:10px;padding:4px 16px;border-radius:20px;background:${bandColor[band] ?? '#1e293b'};color:#fff;font-weight:700;font-size:14px;">${band} Risk</div>
      </section>

      <!-- Summary -->
      <section style="margin-bottom:28px;">
        <h2 style="font-size:18px;border-bottom:1px solid #e2e8f0;padding-bottom:8px;margin-bottom:14px;">Summary</h2>
        <div style="display:flex;gap:12px;flex-wrap:wrap;">
          <div style="flex:1;min-width:100px;text-align:center;padding:16px;border-radius:8px;background:#fef2f2;border:1px solid #fecaca;">
            <div style="font-size:28px;font-weight:800;color:#dc2626;">${scanData.summary.critical}</div>
            <div style="font-size:12px;color:#dc2626;font-weight:600;margin-top:4px;">CRITICAL</div>
          </div>
          <div style="flex:1;min-width:100px;text-align:center;padding:16px;border-radius:8px;background:#fff7ed;border:1px solid #fed7aa;">
            <div style="font-size:28px;font-weight:800;color:#ea580c;">${scanData.summary.high}</div>
            <div style="font-size:12px;color:#ea580c;font-weight:600;margin-top:4px;">HIGH</div>
          </div>
          <div style="flex:1;min-width:100px;text-align:center;padding:16px;border-radius:8px;background:#fffbeb;border:1px solid #fde68a;">
            <div style="font-size:28px;font-weight:800;color:#d97706;">${scanData.summary.medium}</div>
            <div style="font-size:12px;color:#d97706;font-weight:600;margin-top:4px;">MEDIUM</div>
          </div>
          <div style="flex:1;min-width:100px;text-align:center;padding:16px;border-radius:8px;background:#f0fdf4;border:1px solid #bbf7d0;">
            <div style="font-size:28px;font-weight:800;color:#16a34a;">${scanData.summary.low}</div>
            <div style="font-size:12px;color:#16a34a;font-weight:600;margin-top:4px;">LOW</div>
          </div>
        </div>
      </section>

      <!-- Findings -->
      <section>
        <h2 style="font-size:18px;border-bottom:1px solid #e2e8f0;padding-bottom:8px;margin-bottom:20px;">Findings</h2>
        ${scanData.findings.length === 0 ? '<p style="color:#64748b;font-size:14px;">No findings detected.</p>' : findingSections}
      </section>

    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
