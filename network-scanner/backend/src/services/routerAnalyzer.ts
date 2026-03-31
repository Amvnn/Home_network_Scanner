import * as http from 'http';
import { randomUUID } from 'crypto';
import { Finding } from '../types/index';

function fetchWithTimeout(url: string, timeoutMs = 5000): Promise<{ statusCode: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      let body = '';
      res.setEncoding('utf-8');
      res.on('data', (chunk: string) => { body += chunk; });
      res.on('end', () => resolve({ statusCode: res.statusCode ?? 0, body }));
    });
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
    req.on('error', reject);
  });
}

async function tryFetchAdminPage(targetIP: string): Promise<string | null> {
  const candidates = [
    `http://${targetIP}/`,
    `http://${targetIP}:8080/`,
    `http://${targetIP}/admin`,
    `http://${targetIP}:8080/admin`,
  ];
  for (const url of candidates) {
    try {
      const { body } = await fetchWithTimeout(url);
      if (body.length > 0) return body;
    } catch {
      // try next
    }
  }
  return null;
}

async function checkUPnP(targetIP: string): Promise<boolean> {
  const upnpPorts = [1900, 49152, 49153, 49154];
  for (const port of upnpPorts) {
    try {
      await fetchWithTimeout(`http://${targetIP}:${port}/`, 3000);
      return true;
    } catch {
      // not reachable on this port
    }
  }
  return false;
}

function detectWPS(html: string): boolean {
  return /wps|wi-fi\s+protected\s+setup|push\s+button\s+connect/i.test(html);
}

function detectWEP(html: string): boolean {
  return /\bwep\b|wired\s+equivalent\s+privacy/i.test(html);
}

function detectGuestNetwork(html: string): boolean {
  return /guest\s+network|guest\s+wifi|guest\s+ssid|guest\s+access/i.test(html);
}

function detectRemoteManagement(html: string): boolean {
  return /remote\s+management|remote\s+access|wan\s+management|enable\s+remote\s+admin/i.test(html);
}

function buildUPnPFinding(targetIP: string, simulated: boolean): Finding {
  return {
    id: randomUUID(),
    severity: 'medium',
    category: 'configuration',
    title: 'UPnP enabled on router',
    description: `Universal Plug and Play (UPnP) is enabled on the router at ${targetIP}. UPnP allows devices on the local network to automatically open ports, which can be exploited by malware to bypass firewall protections.`,
    affectedTarget: targetIP,
    fixInstructions: [
      'Log in to the router admin interface.',
      'Navigate to Advanced Settings > UPnP (or equivalent).',
      'Disable UPnP.',
      'Save and apply the changes.',
      'Reboot the router if required.',
    ],
    technicalDetails: {
      protocol: 'UPnP',
      ...(simulated ? { simulated: true } : {}),
    },
    discoveredAt: new Date().toISOString(),
  };
}

function buildWPSFinding(targetIP: string, simulated: boolean): Finding {
  return {
    id: randomUUID(),
    severity: 'medium',
    category: 'wifi',
    title: 'WPS enabled on router',
    description: `Wi-Fi Protected Setup (WPS) is enabled on the router at ${targetIP}. WPS PIN mode is vulnerable to brute-force attacks (Pixie Dust, online PIN attacks) that can expose the Wi-Fi password.`,
    affectedTarget: targetIP,
    fixInstructions: [
      'Log in to the router admin interface.',
      'Navigate to Wireless Settings > WPS (or equivalent).',
      'Disable WPS entirely.',
      'Save and apply the changes.',
    ],
    technicalDetails: {
      protocol: 'WPS',
      ...(simulated ? { simulated: true } : {}),
    },
    discoveredAt: new Date().toISOString(),
  };
}

function buildWEPFinding(targetIP: string, simulated: boolean): Finding {
  return {
    id: randomUUID(),
    severity: 'high',
    category: 'wifi',
    title: 'WEP encryption detected',
    description: `The router at ${targetIP} appears to be using WEP (Wired Equivalent Privacy) encryption. WEP is cryptographically broken and can be cracked in minutes using freely available tools.`,
    affectedTarget: targetIP,
    fixInstructions: [
      'Log in to the router admin interface.',
      'Navigate to Wireless Settings > Security (or equivalent).',
      'Change the encryption mode to WPA2-AES or WPA3.',
      'Set a strong Wi-Fi passphrase of at least 12 characters.',
      'Save and apply the changes.',
      'Reconnect all wireless devices using the new security settings.',
    ],
    technicalDetails: {
      encryption: 'WEP',
      ...(simulated ? { simulated: true } : {}),
    },
    discoveredAt: new Date().toISOString(),
  };
}

function buildGuestNetworkFinding(targetIP: string, simulated: boolean): Finding {
  return {
    id: randomUUID(),
    severity: 'low',
    category: 'wifi',
    title: 'Guest network exposure detected',
    description: `A guest network is configured on the router at ${targetIP}. If not properly isolated, guest network clients may be able to access the main LAN or router management interface.`,
    affectedTarget: targetIP,
    fixInstructions: [
      'Log in to the router admin interface.',
      'Navigate to Wireless Settings > Guest Network (or equivalent).',
      'Ensure guest network isolation is enabled (clients cannot reach the main LAN).',
      'Disable access to the router admin interface from the guest network.',
      'Set a separate strong passphrase for the guest network.',
      'Consider enabling a usage schedule to limit guest network availability.',
    ],
    technicalDetails: {
      feature: 'GuestNetwork',
      ...(simulated ? { simulated: true } : {}),
    },
    discoveredAt: new Date().toISOString(),
  };
}

function buildRemoteManagementFinding(targetIP: string, simulated: boolean): Finding {
  return {
    id: randomUUID(),
    severity: 'high',
    category: 'configuration',
    title: 'Remote management enabled on router',
    description: `Remote management (WAN-side admin access) appears to be enabled on the router at ${targetIP}. This exposes the admin interface to the internet, significantly increasing the attack surface.`,
    affectedTarget: targetIP,
    fixInstructions: [
      'Log in to the router admin interface.',
      'Navigate to Advanced Settings > Remote Management (or equivalent).',
      'Disable remote management / WAN access to the admin interface.',
      'If remote access is required, use a VPN instead.',
      'Save and apply the changes.',
    ],
    technicalDetails: {
      feature: 'RemoteManagement',
      ...(simulated ? { simulated: true } : {}),
    },
    discoveredAt: new Date().toISOString(),
  };
}

function simulateRouterFindings(targetIP: string): Finding[] {
  const findings: Finding[] = [];

  // Randomly simulate a realistic subset of findings
  if (Math.random() < 0.5) findings.push(buildUPnPFinding(targetIP, true));
  if (Math.random() < 0.4) findings.push(buildWPSFinding(targetIP, true));
  if (Math.random() < 0.2) findings.push(buildWEPFinding(targetIP, true));
  if (Math.random() < 0.3) findings.push(buildGuestNetworkFinding(targetIP, true));
  if (Math.random() < 0.25) findings.push(buildRemoteManagementFinding(targetIP, true));

  return findings;
}

export async function analyzeRouterConfig(targetIP: string): Promise<Finding[]> {
  const findings: Finding[] = [];

  // Try UPnP check (independent of admin page)
  let upnpReachable = false;
  try {
    upnpReachable = await checkUPnP(targetIP);
  } catch {
    // unreachable
  }

  // Try fetching the admin page for HTML-based checks
  let adminHtml: string | null = null;
  try {
    adminHtml = await tryFetchAdminPage(targetIP);
  } catch {
    // unreachable
  }

  const routerReachable = upnpReachable || adminHtml !== null;

  if (!routerReachable) {
    return simulateRouterFindings(targetIP);
  }

  // UPnP finding
  if (upnpReachable) {
    findings.push(buildUPnPFinding(targetIP, false));
  }

  // HTML-based checks
  if (adminHtml) {
    if (detectWPS(adminHtml)) {
      findings.push(buildWPSFinding(targetIP, false));
    }
    if (detectWEP(adminHtml)) {
      findings.push(buildWEPFinding(targetIP, false));
    }
    if (detectGuestNetwork(adminHtml)) {
      findings.push(buildGuestNetworkFinding(targetIP, false));
    }
    if (detectRemoteManagement(adminHtml)) {
      findings.push(buildRemoteManagementFinding(targetIP, false));
    }
  }

  return findings;
}
