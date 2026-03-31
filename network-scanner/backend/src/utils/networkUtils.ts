import * as os from 'os';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Validates whether a string is a valid IPv4 address.
 * Requires exactly 4 octets, each in range 0-255, no leading zeros.
 */
export function isValidIPv4(ip: string): boolean {
  if (typeof ip !== 'string') return false;
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (part === '') return false;
    // Reject leading zeros (e.g. "01", "001") but allow "0"
    if (part.length > 1 && part[0] === '0') return false;
    // Must be all digits
    if (!/^\d+$/.test(part)) return false;
    const num = parseInt(part, 10);
    return num >= 0 && num <= 255;
  });
}

/**
 * Expands a CIDR block into an array of individual host IP strings.
 * E.g. "192.168.1.0/24" → ["192.168.1.0", "192.168.1.1", ..., "192.168.1.255"]
 */
export function getSubnetIPs(cidr: string): string[] {
  const [baseIP, prefixStr] = cidr.split('/');
  if (!baseIP || prefixStr === undefined) return [];

  const prefix = parseInt(prefixStr, 10);
  if (isNaN(prefix) || prefix < 0 || prefix > 32) return [];
  if (!isValidIPv4(baseIP)) return [];

  const octets = baseIP.split('.').map(Number);
  const baseInt =
    ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;

  const totalHosts = Math.pow(2, 32 - prefix);
  const networkMask = (0xffffffff << (32 - prefix)) >>> 0;
  const networkInt = (baseInt & networkMask) >>> 0;

  const ips: string[] = [];
  for (let i = 0; i < totalHosts; i++) {
    const ipInt = (networkInt + i) >>> 0;
    const a = (ipInt >>> 24) & 0xff;
    const b = (ipInt >>> 16) & 0xff;
    const c = (ipInt >>> 8) & 0xff;
    const d = ipInt & 0xff;
    ips.push(`${a}.${b}.${c}.${d}`);
  }
  return ips;
}

/**
 * Attempts to detect the local default gateway IP.
 * First tries os.networkInterfaces() for a private non-loopback address,
 * then falls back to parsing `ip route` (Linux) or `netstat -rn` (macOS/Windows).
 * Returns "192.168.1.1" if detection fails.
 */
export async function getLocalGateway(): Promise<string> {
  // Try to derive gateway from local network interfaces
  const interfaces = os.networkInterfaces();
  for (const iface of Object.values(interfaces)) {
    if (!iface) continue;
    for (const addr of iface) {
      if (addr.family === 'IPv4' && !addr.internal && addr.cidr) {
        // Derive likely gateway: first host in the subnet (e.g. x.x.x.1)
        const parts = addr.address.split('.');
        if (parts.length === 4) {
          const candidate = `${parts[0]}.${parts[1]}.${parts[2]}.1`;
          if (isValidIPv4(candidate)) {
            // Try to confirm via routing table
            try {
              const gateway = await parseGatewayFromRoutes();
              if (gateway) return gateway;
            } catch {
              // fall through to candidate
            }
            return candidate;
          }
        }
      }
    }
  }

  // Last resort: try routing table directly
  try {
    const gateway = await parseGatewayFromRoutes();
    if (gateway) return gateway;
  } catch {
    // ignore
  }

  return '192.168.1.1';
}

async function parseGatewayFromRoutes(): Promise<string | null> {
  const platform = os.platform();

  if (platform === 'linux') {
    try {
      const { stdout } = await execAsync('ip route show default');
      // e.g. "default via 192.168.1.1 dev eth0"
      const match = stdout.match(/default via (\d+\.\d+\.\d+\.\d+)/);
      if (match && isValidIPv4(match[1])) return match[1];
    } catch {
      // ip route not available
    }
  }

  if (platform === 'darwin' || platform === 'win32') {
    try {
      const { stdout } = await execAsync('netstat -rn');
      // Look for default/0.0.0.0 route
      const lines = stdout.split('\n');
      for (const line of lines) {
        if (/^(default|0\.0\.0\.0)/.test(line.trim())) {
          const parts = line.trim().split(/\s+/);
          if (parts[1] && isValidIPv4(parts[1])) return parts[1];
        }
      }
    } catch {
      // netstat not available
    }
  }

  return null;
}
