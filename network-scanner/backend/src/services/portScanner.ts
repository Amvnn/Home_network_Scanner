import * as net from 'net';
import { Finding } from '../types/index';

export interface PortResult {
  port: number;
  open: boolean;
  service: string;
  severity: Finding['severity'];
  fixInstructions: string[];
}

// Port metadata: service name, severity, and fix instructions
interface PortMeta {
  service: string;
  severity: Finding['severity'];
  fixInstructions: string[];
}

const PORT_META: Record<number, PortMeta> = {
  21: {
    service: 'FTP',
    severity: 'high',
    fixInstructions: [
      'Disable FTP service if not required.',
      'If FTP is needed, replace with SFTP (port 22) or FTPS.',
      'Ensure FTP is not accessible from the internet.',
      'Use strong, unique credentials and disable anonymous login.',
    ],
  },
  22: {
    service: 'SSH',
    severity: 'high',
    fixInstructions: [
      'Disable SSH if remote access is not required.',
      'If SSH is needed, restrict access to trusted IP addresses via firewall rules.',
      'Use key-based authentication and disable password login.',
      'Change the default SSH port to reduce automated scanning.',
    ],
  },
  23: {
    service: 'Telnet',
    severity: 'critical',
    fixInstructions: [
      'Immediately disable Telnet — it transmits data including passwords in plain text.',
      'Replace Telnet with SSH for encrypted remote access.',
      'Block port 23 on your firewall.',
      'Check router/device admin panels for a Telnet toggle and disable it.',
    ],
  },
  25: {
    service: 'SMTP',
    severity: 'medium',
    fixInstructions: [
      'Disable SMTP if this device is not a mail server.',
      'If SMTP is required, restrict access to authorised mail servers only.',
      'Enable SMTP authentication and TLS encryption.',
    ],
  },
  53: {
    service: 'DNS',
    severity: 'low',
    fixInstructions: [
      'Disable DNS if this device is not a DNS resolver.',
      'Restrict DNS to internal network queries only.',
      'Ensure the DNS service is not open to recursive queries from the internet.',
    ],
  },
  80: {
    service: 'HTTP',
    severity: 'medium',
    fixInstructions: [
      'Redirect HTTP traffic to HTTPS (port 443).',
      'If the web interface is not needed, disable it.',
      'Change the default admin credentials on the web interface.',
      'Restrict web interface access to the local network only.',
    ],
  },
  110: {
    service: 'POP3',
    severity: 'low',
    fixInstructions: [
      'Disable POP3 if this device is not a mail server.',
      'Use POP3S (port 995) for encrypted mail retrieval.',
    ],
  },
  143: {
    service: 'IMAP',
    severity: 'low',
    fixInstructions: [
      'Disable IMAP if this device is not a mail server.',
      'Use IMAPS (port 993) for encrypted mail access.',
    ],
  },
  443: {
    service: 'HTTPS',
    severity: 'low',
    fixInstructions: [
      'Ensure the TLS certificate is valid and up to date.',
      'Disable outdated TLS versions (TLS 1.0, 1.1) and weak cipher suites.',
      'Change default admin credentials on the HTTPS interface.',
    ],
  },
  445: {
    service: 'SMB',
    severity: 'high',
    fixInstructions: [
      'Disable SMB if file sharing is not required.',
      'Block port 445 on your firewall — never expose SMB to the internet.',
      'Ensure SMBv1 is disabled; use SMBv2 or SMBv3 only.',
      'Apply the latest security patches (SMB is a common ransomware vector).',
    ],
  },
  3389: {
    service: 'RDP',
    severity: 'critical',
    fixInstructions: [
      'Disable RDP if remote desktop access is not required.',
      'If RDP is needed, restrict access to trusted IPs via firewall rules.',
      'Enable Network Level Authentication (NLA).',
      'Use a VPN instead of exposing RDP directly to the internet.',
      'Apply all Windows security patches — RDP has a history of critical vulnerabilities.',
    ],
  },
  5900: {
    service: 'VNC',
    severity: 'critical',
    fixInstructions: [
      'Disable VNC if remote desktop access is not required.',
      'If VNC is needed, tunnel it through SSH and block direct access on port 5900.',
      'Use a strong VNC password (VNC passwords are limited to 8 characters — prefer SSH tunnelling).',
      'Restrict VNC access to the local network only.',
    ],
  },
  8080: {
    service: 'HTTP-Alt',
    severity: 'medium',
    fixInstructions: [
      'Disable the alternate HTTP service if not required.',
      'Change default admin credentials on any web interface.',
      'Restrict access to the local network only.',
      'Consider migrating to HTTPS.',
    ],
  },
  8443: {
    service: 'HTTPS-Alt',
    severity: 'medium',
    fixInstructions: [
      'Ensure the TLS certificate is valid and up to date.',
      'Change default admin credentials.',
      'Restrict access to the local network only.',
    ],
  },
  9000: {
    service: 'HTTP-Dev',
    severity: 'medium',
    fixInstructions: [
      'Disable development/management services if not actively needed.',
      'Restrict access to trusted IPs only.',
      'Ensure no sensitive data or admin functionality is exposed.',
    ],
  },
};

function getPortMeta(port: number): PortMeta {
  if (PORT_META[port]) {
    return PORT_META[port];
  }
  // Default for unknown ports
  return {
    service: `Port-${port}`,
    severity: 'low',
    fixInstructions: [
      `Investigate what service is running on port ${port}.`,
      'If the service is not required, disable it or block the port on your firewall.',
      'Ensure the service is up to date and properly configured.',
    ],
  };
}

// Port lists per scan depth
const QUICK_PORTS: number[] = [21, 22, 23, 25, 53, 80, 110, 143, 443, 445, 3389, 5900, 8080, 8443, 9000];

// Standard: quick ports + common ports up to 1024
const STANDARD_EXTRA_PORTS: number[] = [
  20, 69, 79, 111, 119, 135, 137, 138, 139, 161, 162, 179, 194, 389, 427, 464,
  465, 500, 512, 513, 514, 515, 543, 544, 548, 554, 587, 593, 631, 636, 646,
  691, 694, 749, 750, 873, 902, 989, 990, 993, 995, 1080,
];

// Deep: standard + extended well-known ports
const DEEP_EXTRA_PORTS: number[] = [
  1194, 1433, 1434, 1521, 1723, 1883, 2049, 2082, 2083, 2086, 2087, 2095, 2096,
  2181, 2375, 2376, 3000, 3001, 3306, 3389, 4000, 4040, 4443, 4444, 4848, 5000,
  5001, 5432, 5555, 5601, 5672, 5984, 6000, 6379, 6443, 6881, 7000, 7001, 7070,
  7443, 7474, 7777, 8000, 8001, 8008, 8009, 8069, 8081, 8082, 8083, 8084, 8085,
  8086, 8087, 8088, 8089, 8090, 8161, 8181, 8443, 8888, 8983, 9001, 9002, 9042,
  9090, 9091, 9092, 9200, 9300, 9418, 9999, 10000, 10250, 11211, 15672, 27017,
  27018, 27019, 28017, 50000, 50070, 61616,
];

function getPortList(scanDepth: 'quick' | 'standard' | 'deep'): number[] {
  switch (scanDepth) {
    case 'quick':
      return [...QUICK_PORTS];
    case 'standard': {
      const combined = new Set([...QUICK_PORTS, ...STANDARD_EXTRA_PORTS]);
      return Array.from(combined).sort((a, b) => a - b);
    }
    case 'deep': {
      const combined = new Set([...QUICK_PORTS, ...STANDARD_EXTRA_PORTS, ...DEEP_EXTRA_PORTS]);
      return Array.from(combined).sort((a, b) => a - b);
    }
  }
}

function checkPort(ip: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (open: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(open);
    };

    socket.setTimeout(1500);
    socket.on('connect', () => finish(true));
    socket.on('timeout', () => finish(false));
    socket.on('error', () => finish(false));
    socket.connect(port, ip);
  });
}

async function scanBatch(ip: string, ports: number[]): Promise<PortResult[]> {
  const results = await Promise.all(
    ports.map(async (port) => {
      const open = await checkPort(ip, port);
      const meta = getPortMeta(port);
      return {
        port,
        open,
        service: meta.service,
        severity: meta.severity,
        fixInstructions: meta.fixInstructions,
      } satisfies PortResult;
    })
  );
  return results;
}

export async function scanPorts(
  targetIP: string,
  scanDepth: 'quick' | 'standard' | 'deep'
): Promise<PortResult[]> {
  const ports = getPortList(scanDepth);
  const results: PortResult[] = [];

  // Process ports in batches of 10
  for (let i = 0; i < ports.length; i += 10) {
    const batch = ports.slice(i, i + 10);
    const batchResults = await scanBatch(targetIP, batch);
    results.push(...batchResults);
  }

  return results;
}
