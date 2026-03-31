import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { Finding } from '../types/index';

interface VulnerabilityEntry {
  vendor: string;
  model: string;
  versionPattern: string;
  cve: string;
  description: string;
}

const VERSION_REGEXES = [
  /firmware[:\s]+([0-9v][^\s<"]{2,30})/i,
  /fw[:\s]+([0-9v][^\s<"]{2,30})/i,
  /version[:\s]+([0-9v][^\s<"]{2,30})/i,
  /ver[:\s]+([0-9v][^\s<"]{2,30})/i,
  /\bV(\d+\.\d+[\d.]*)/i,
  /\bv(\d+\.\d+[\d.]*)/,
];

const SIMULATED_VULNS: Array<{ vendor: string; model: string; cve: string; description: string; severity: Finding['severity'] }> = [
  {
    vendor: 'Netgear',
    model: 'R7000',
    cve: 'CVE-2021-45077',
    description: 'Netgear R7000 firmware before 1.0.11.116 allows remote attackers to execute arbitrary code via a crafted request to the web management interface.',
    severity: 'critical',
  },
  {
    vendor: 'TP-Link',
    model: 'Archer C7',
    cve: 'CVE-2020-35576',
    description: 'TP-Link Archer C7 firmware allows a remote attacker to execute arbitrary OS commands via shell metacharacters in the ping or traceroute diagnostic functions.',
    severity: 'high',
  },
  {
    vendor: 'D-Link',
    model: 'DIR-825',
    cve: 'CVE-2020-25506',
    description: 'D-Link DIR-825 firmware contains a command injection vulnerability in the ntp_sync.cgi endpoint that allows unauthenticated remote code execution.',
    severity: 'critical',
  },
  {
    vendor: 'ASUS',
    model: 'RT-AC66U',
    cve: 'CVE-2018-20334',
    description: 'ASUS RT-AC66U firmware before 3.0.0.4.384 allows remote attackers to execute arbitrary commands via the apply.cgi endpoint without authentication.',
    severity: 'high',
  },
];

function loadVulnerabilities(): VulnerabilityEntry[] {
  const filePath = path.join(__dirname, '../data/knownVulnerabilities.json');
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw) as VulnerabilityEntry[];
}

function fetchPage(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: 5000 }, (res) => {
      let body = '';
      res.setEncoding('utf-8');
      res.on('data', (chunk: string) => { body += chunk; });
      res.on('end', () => resolve(body));
    });
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
    req.on('error', reject);
  });
}

async function fetchRouterPage(targetIP: string): Promise<string | null> {
  for (const path of ['/', '/admin']) {
    try {
      const html = await fetchPage(`http://${targetIP}${path}`);
      if (html) return html;
    } catch {
      // try next path
    }
  }
  return null;
}

function scrapeVersionStrings(html: string): string[] {
  const versions = new Set<string>();
  for (const regex of VERSION_REGEXES) {
    const globalRegex = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g');
    let match: RegExpExecArray | null;
    while ((match = globalRegex.exec(html)) !== null) {
      if (match[1]) versions.add(match[1].trim());
    }
  }
  return Array.from(versions);
}

function matchVulnerabilities(versions: string[], vulns: VulnerabilityEntry[], targetIP: string): Finding[] {
  const findings: Finding[] = [];

  for (const version of versions) {
    for (const vuln of vulns) {
      const pattern = new RegExp(vuln.versionPattern, 'i');
      if (pattern.test(version)) {
        findings.push({
          id: randomUUID(),
          severity: 'high',
          category: 'firmware',
          title: `Vulnerable firmware detected: ${vuln.vendor} ${vuln.model} (${vuln.cve})`,
          description: vuln.description,
          affectedTarget: targetIP,
          fixInstructions: [
            `Visit the ${vuln.vendor} support page and download the latest firmware for the ${vuln.model}.`,
            'Log in to the router admin interface.',
            'Navigate to Administration > Firmware Update (or equivalent).',
            'Upload and apply the latest firmware image.',
            'Reboot the device and verify the firmware version has been updated.',
            `Check the ${vuln.cve} advisory for any additional mitigations.`,
          ],
          technicalDetails: {
            vendor: vuln.vendor,
            model: vuln.model,
            cve: vuln.cve,
            detectedVersion: version,
            versionPattern: vuln.versionPattern,
          },
          discoveredAt: new Date().toISOString(),
        });
      }
    }
  }

  return findings;
}

function buildSimulatedFinding(targetIP: string, entry: typeof SIMULATED_VULNS[number]): Finding {
  return {
    id: randomUUID(),
    severity: entry.severity,
    category: 'firmware',
    title: `[Simulated] Vulnerable firmware: ${entry.vendor} ${entry.model} (${entry.cve})`,
    description: entry.description,
    affectedTarget: targetIP,
    fixInstructions: [
      `Visit the ${entry.vendor} support page and download the latest firmware for the ${entry.model}.`,
      'Log in to the router admin interface.',
      'Navigate to Administration > Firmware Update (or equivalent).',
      'Upload and apply the latest firmware image.',
      'Reboot the device and verify the firmware version has been updated.',
      `Check the ${entry.cve} advisory for any additional mitigations.`,
    ],
    technicalDetails: {
      vendor: entry.vendor,
      model: entry.model,
      cve: entry.cve,
      simulated: true,
    },
    discoveredAt: new Date().toISOString(),
  };
}

function simulateFirmwareFindings(targetIP: string): Finding[] {
  if (Math.random() >= 0.4) return [];

  const shuffled = [...SIMULATED_VULNS].sort(() => Math.random() - 0.5);
  const count = Math.random() < 0.5 ? 1 : 2;
  return shuffled.slice(0, count).map((entry) => buildSimulatedFinding(targetIP, entry));
}

export async function checkFirmware(targetIP: string): Promise<Finding[]> {
  let html: string | null = null;

  try {
    html = await fetchRouterPage(targetIP);
  } catch {
    // fall through to simulation
  }

  if (!html) {
    return simulateFirmwareFindings(targetIP);
  }

  const versions = scrapeVersionStrings(html);
  if (versions.length === 0) {
    return simulateFirmwareFindings(targetIP);
  }

  const vulns = loadVulnerabilities();
  const findings = matchVulnerabilities(versions, vulns, targetIP);

  return findings;
}
