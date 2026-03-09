import { exec } from 'child_process';
import { promisify } from 'util';
import net from 'net';
import dns from 'dns';
import os from 'os';

const execAsync = promisify(exec);
const dnsReverse = promisify(dns.reverse);

// Well-known ports to scan with service metadata
const SERVICE_PORTS = [
  { port: 21, name: 'FTP', protocol: 'ftp', icon: 'folder', color: '#f39c12' },
  { port: 22, name: 'SSH', protocol: 'ssh', icon: 'terminal', color: '#2ecc71' },
  { port: 23, name: 'Telnet', protocol: 'telnet', icon: 'terminal', color: '#95a5a6' },
  { port: 53, name: 'DNS', protocol: 'dns', icon: 'globe', color: '#3498db' },
  { port: 80, name: 'HTTP', protocol: 'http', icon: 'globe', color: '#3498db' },
  { port: 443, name: 'HTTPS', protocol: 'https', icon: 'lock', color: '#27ae60' },
  { port: 445, name: 'SMB', protocol: 'smb', icon: 'folder-open', color: '#e67e22' },
  { port: 548, name: 'AFP', protocol: 'afp', icon: 'apple', color: '#95a5a6' },
  { port: 554, name: 'RTSP', protocol: 'rtsp', icon: 'video', color: '#e74c3c' },
  { port: 631, name: 'IPP (Printing)', protocol: 'ipp', icon: 'print', color: '#9b59b6' },
  { port: 1883, name: 'MQTT', protocol: 'mqtt', icon: 'broadcast', color: '#1abc9c' },
  { port: 3306, name: 'MySQL', protocol: 'mysql', icon: 'database', color: '#00758f' },
  { port: 3389, name: 'RDP', protocol: 'rdp', icon: 'monitor', color: '#0078d4' },
  { port: 5000, name: 'UPnP', protocol: 'upnp', icon: 'plug', color: '#8e44ad' },
  { port: 5353, name: 'mDNS', protocol: 'mdns', icon: 'broadcast', color: '#16a085' },
  { port: 5900, name: 'VNC', protocol: 'vnc', icon: 'monitor', color: '#c0392b' },
  { port: 5985, name: 'WinRM', protocol: 'winrm', icon: 'terminal', color: '#0078d4' },
  { port: 8080, name: 'HTTP Alt', protocol: 'http-alt', icon: 'globe', color: '#2980b9' },
  { port: 8443, name: 'HTTPS Alt', protocol: 'https-alt', icon: 'lock', color: '#27ae60' },
  { port: 8883, name: 'MQTT TLS', protocol: 'mqtts', icon: 'broadcast', color: '#1abc9c' },
  { port: 9090, name: 'Web UI', protocol: 'webui', icon: 'layout', color: '#e74c3c' },
  { port: 9100, name: 'Printer', protocol: 'printer', icon: 'print', color: '#9b59b6' },
  { port: 32400, name: 'Plex', protocol: 'plex', icon: 'play', color: '#e5a00d' },
  { port: 62078, name: 'iPhone Sync', protocol: 'iphone', icon: 'phone', color: '#333' },
];

// MAC vendor lookup using the oui package
let ouiLookup = null;

async function initOuiLookup() {
  try {
    const oui = await import('oui');
    ouiLookup = oui.default;
  } catch (e) {
    console.warn('OUI lookup unavailable:', e.message);
  }
}

function getVendorFromMac(mac) {
  if (!ouiLookup || !mac) return null;
  try {
    const result = ouiLookup(mac);
    if (result) {
      // Extract just the company name from the first line
      const firstLine = result.split('\n')[0].trim();
      return firstLine;
    }
  } catch (e) { /* ignore */ }
  return null;
}

// Guess device type from vendor, hostname, open ports, and MAC
function guessDeviceType(vendor, hostname, openPorts, mac) {
  const v = (vendor || '').toLowerCase();
  const h = (hostname || '').toLowerCase();
  const ports = openPorts.map(p => p.port);

  // Router/Gateway detection
  if (ports.includes(53) || h.includes('router') || h.includes('gateway') ||
      v.includes('tp-link') || v.includes('netgear') || v.includes('asus') ||
      v.includes('linksys') || v.includes('ubiquiti') || v.includes('mikrotik') ||
      v.includes('technicolor') || v.includes('sagemcom')) {
    return { type: 'router', label: 'Router/Gateway', icon: 'wifi' };
  }

  // Apple devices
  if (v.includes('apple')) {
    if (ports.includes(62078)) return { type: 'phone', label: 'iPhone/iPad', icon: 'smartphone' };
    if (ports.includes(548) || ports.includes(445)) return { type: 'computer', label: 'Mac', icon: 'monitor' };
    if (h.includes('appletv') || h.includes('apple-tv')) return { type: 'media', label: 'Apple TV', icon: 'tv' };
    return { type: 'apple', label: 'Apple Device', icon: 'smartphone' };
  }

  // Smart TV / Media
  if (v.includes('samsung') && !ports.includes(445)) return { type: 'media', label: 'Samsung Smart TV', icon: 'tv' };
  if (v.includes('lg elec') && !ports.includes(445)) return { type: 'media', label: 'LG Smart TV', icon: 'tv' };
  if (v.includes('roku')) return { type: 'media', label: 'Roku', icon: 'tv' };
  if (v.includes('sonos')) return { type: 'media', label: 'Sonos Speaker', icon: 'speaker' };
  if (ports.includes(32400)) return { type: 'media', label: 'Plex Server', icon: 'play-circle' };
  if (ports.includes(554)) return { type: 'camera', label: 'IP Camera', icon: 'camera' };

  // Printers
  if (ports.includes(631) || ports.includes(9100) || v.includes('hp') || v.includes('canon') ||
      v.includes('epson') || v.includes('brother') || v.includes('xerox')) {
    return { type: 'printer', label: 'Printer', icon: 'printer' };
  }

  // IoT
  if (ports.includes(1883) || ports.includes(8883) || v.includes('espressif') ||
      v.includes('tuya') || v.includes('shelly') || v.includes('sonoff')) {
    return { type: 'iot', label: 'IoT Device', icon: 'cpu' };
  }

  // Game consoles
  if (v.includes('sony') || v.includes('nintendo') || v.includes('microsoft') && h.includes('xbox')) {
    return { type: 'gaming', label: 'Game Console', icon: 'gamepad' };
  }

  // NAS
  if (v.includes('synology') || v.includes('qnap') || v.includes('western digital') ||
      (ports.includes(445) && ports.includes(5000))) {
    return { type: 'nas', label: 'NAS Storage', icon: 'hard-drive' };
  }

  // Phones
  if (v.includes('oneplus') || v.includes('xiaomi') || v.includes('huawei') ||
      v.includes('samsung') || v.includes('google') || v.includes('oppo') || v.includes('vivo')) {
    if (!ports.includes(445) && !ports.includes(3389)) {
      return { type: 'phone', label: 'Smartphone', icon: 'smartphone' };
    }
  }

  // Computers (Windows/Linux)
  if (ports.includes(3389)) return { type: 'computer', label: 'Windows PC', icon: 'monitor' };
  if (ports.includes(22) && ports.includes(445)) return { type: 'computer', label: 'Linux PC', icon: 'monitor' };
  if (ports.includes(22)) return { type: 'server', label: 'Server/Linux', icon: 'server' };
  if (ports.includes(445)) return { type: 'computer', label: 'Computer', icon: 'monitor' };

  // Generic
  if (openPorts.length === 0) return { type: 'unknown', label: 'Device', icon: 'help-circle' };
  return { type: 'device', label: 'Network Device', icon: 'box' };
}

// Parse ARP table from Windows
async function getArpTable() {
  const localNet = getLocalNetworkInfo();
  try {
    const { stdout } = await execAsync('arp -a', { windowsHide: true });
    const devices = [];
    const lines = stdout.split('\n');
    let currentInterface = null;

    for (const line of lines) {
      const ifaceMatch = line.match(/Interface:\s*([\d.]+)/);
      if (ifaceMatch) {
        currentInterface = ifaceMatch[1];
        continue;
      }

      // Only include devices from the main interface
      if (currentInterface !== localNet.ip) continue;

      const arpMatch = line.match(/^\s*([\d.]+)\s+([\w-]+)\s+(\w+)/);
      if (arpMatch) {
        const [, ip, mac, type] = arpMatch;
        if (type === 'dynamic' && !ip.startsWith('224.') && ip !== '255.255.255.255') {
          devices.push({ ip, mac: mac.replace(/-/g, ':').toUpperCase(), type });
        }
      }
    }
    return devices;
  } catch (e) {
    console.error('ARP table error:', e.message);
    return [];
  }
}

// TCP connect scan for a single port with timeout
function scanPort(ip, port, timeout = 1500) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let resolved = false;

    const done = (open) => {
      if (resolved) return;
      resolved = true;
      socket.destroy();
      resolve(open);
    };

    socket.setTimeout(timeout);
    socket.on('connect', () => done(true));
    socket.on('timeout', () => done(false));
    socket.on('error', () => done(false));

    try {
      socket.connect(port, ip);
    } catch (e) {
      done(false);
    }
  });
}

// Scan all service ports for a given IP (with concurrency limit)
async function scanDevice(ip, progressCallback) {
  const openPorts = [];
  const batchSize = 8; // Scan 8 ports concurrently per device

  for (let i = 0; i < SERVICE_PORTS.length; i += batchSize) {
    const batch = SERVICE_PORTS.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async (svc) => {
        const open = await scanPort(ip, svc.port);
        if (progressCallback) progressCallback(ip, svc.port, open);
        return open ? svc : null;
      })
    );
    openPorts.push(...results.filter(Boolean));
  }

  return openPorts;
}

// Resolve hostname via reverse DNS
async function resolveHostname(ip) {
  try {
    const names = await dnsReverse(ip);
    if (names && names.length > 0) {
      return names[0];
    }
  } catch (e) { /* ignore */ }

  // Try NetBIOS name resolution on Windows
  try {
    const { stdout } = await execAsync(`nbtstat -A ${ip}`, { timeout: 3000, windowsHide: true });
    const match = stdout.match(/<00>\s+UNIQUE\s+Registered\s+(\S+)/);
    if (match) return match[1];
    // Alternative parse
    const lines = stdout.split('\n');
    for (const line of lines) {
      const nbMatch = line.match(/^\s*(\S+)\s+<00>\s+UNIQUE/);
      if (nbMatch) return nbMatch[1];
    }
  } catch (e) { /* ignore */ }

  return null;
}

// Ping a host to check if it's online
function pingHost(ip) {
  return new Promise((resolve) => {
    exec(`ping -n 1 -w 1000 ${ip}`, { windowsHide: true }, (err, stdout) => {
      resolve(!err && stdout.includes('TTL='));
    });
  });
}

// Auto-detect local IP and subnet from network interfaces
function getLocalNetworkInfo() {
  const interfaces = os.networkInterfaces();
  for (const [name, ifaces] of Object.entries(interfaces)) {
    for (const iface of ifaces) {
      if (!iface.internal && iface.family === 'IPv4' && iface.address.startsWith('192.168.')) {
        const parts = iface.address.split('.');
        return {
          ip: iface.address,
          subnet: `${parts[0]}.${parts[1]}.${parts[2]}`,
          mac: iface.mac.toUpperCase(),
          interfaceName: name,
        };
      }
    }
  }
  // Fallback: try any private IP
  for (const [name, ifaces] of Object.entries(interfaces)) {
    for (const iface of ifaces) {
      if (!iface.internal && iface.family === 'IPv4') {
        const parts = iface.address.split('.');
        return {
          ip: iface.address,
          subnet: `${parts[0]}.${parts[1]}.${parts[2]}`,
          mac: iface.mac.toUpperCase(),
          interfaceName: name,
        };
      }
    }
  }
  return { ip: '127.0.0.1', subnet: '127.0.0', mac: '', interfaceName: 'lo' };
}

// Full network scan orchestrator
export async function fullScan(onProgress) {
  await initOuiLookup();

  const localNet = getLocalNetworkInfo();
  const thisHost = os.hostname();

  // Phase 1: ARP discovery
  if (onProgress) onProgress({ phase: 'discovery', message: 'Discovering devices via ARP table...', progress: 0 });
  const arpDevices = await getArpTable();

  const allDevices = [
    { ip: localNet.ip, mac: localNet.mac, type: 'dynamic', isThisDevice: true, hostname: thisHost },
    ...arpDevices
  ];

  const totalDevices = allDevices.length;
  const results = [];

  // Phase 2: Scan each device
  for (let i = 0; i < allDevices.length; i++) {
    const dev = allDevices[i];
    const deviceProgress = Math.round(((i) / totalDevices) * 100);

    if (onProgress) {
      onProgress({
        phase: 'scanning',
        message: `Scanning ${dev.ip} (${i + 1}/${totalDevices})...`,
        progress: deviceProgress,
        currentDevice: dev.ip,
        devicesFound: totalDevices,
        devicesScanned: i,
      });
    }

    // Run hostname resolution and port scan in parallel
    const [hostname, openPorts, isOnline] = await Promise.all([
      dev.hostname ? Promise.resolve(dev.hostname) : resolveHostname(dev.ip),
      scanDevice(dev.ip, (ip, port, open) => {
        if (onProgress) {
          onProgress({
            phase: 'scanning',
            message: `Scanning ${ip} — port ${port} ${open ? 'OPEN' : ''}`,
            progress: deviceProgress,
            currentDevice: ip,
            devicesFound: totalDevices,
            devicesScanned: i,
          });
        }
      }),
      pingHost(dev.ip),
    ]);

    const vendor = getVendorFromMac(dev.mac);
    const deviceType = guessDeviceType(vendor, hostname, openPorts, dev.mac);

    // Generate connection aids
    const connections = generateConnections(dev.ip, hostname, openPorts);

    results.push({
      ip: dev.ip,
      mac: dev.mac,
      hostname: hostname || null,
      vendor: vendor || 'Unknown',
      isOnline,
      isThisDevice: dev.isThisDevice || false,
      deviceType,
      services: openPorts.map(p => ({
        port: p.port,
        name: p.name,
        protocol: p.protocol,
        icon: p.icon,
        color: p.color,
      })),
      connections,
      lastSeen: new Date().toISOString(),
    });
  }

  // Sort: this device first, then gateway, then by IP
  results.sort((a, b) => {
    if (a.isThisDevice) return -1;
    if (b.isThisDevice) return 1;
    if (a.ip.endsWith('.1')) return -1;
    if (b.ip.endsWith('.1')) return 1;
    const aNum = parseInt(a.ip.split('.')[3]);
    const bNum = parseInt(b.ip.split('.')[3]);
    return aNum - bNum;
  });

  if (onProgress) onProgress({ phase: 'complete', message: 'Scan complete!', progress: 100, devicesFound: totalDevices, devicesScanned: totalDevices });

  return results;
}

// Generate connection aids based on open ports
function generateConnections(ip, hostname, openPorts) {
  const connections = [];
  const ports = openPorts.map(p => p.port);
  const target = hostname || ip;

  if (ports.includes(3389)) {
    connections.push({
      type: 'rdp',
      label: 'Remote Desktop',
      icon: 'monitor',
      color: '#0078d4',
      actions: [
        { label: 'Connect via RDP', uri: `mstsc /v:${ip}`, type: 'command', description: 'Opens Windows Remote Desktop' },
        { label: 'Copy RDP Command', value: `mstsc /v:${ip}`, type: 'copy' },
      ]
    });
  }

  if (ports.includes(445)) {
    connections.push({
      type: 'smb',
      label: 'File Sharing (SMB)',
      icon: 'folder-open',
      color: '#e67e22',
      actions: [
        { label: 'Open in Explorer', uri: `\\\\${ip}`, type: 'uri', description: 'Browse shared folders' },
        { label: 'Copy UNC Path', value: `\\\\${ip}`, type: 'copy' },
        { label: 'Map Network Drive', value: `net use * \\\\${ip}\\`, type: 'copy', description: 'Run in Command Prompt' },
      ]
    });
  }

  if (ports.includes(22)) {
    connections.push({
      type: 'ssh',
      label: 'SSH Terminal',
      icon: 'terminal',
      color: '#2ecc71',
      actions: [
        { label: 'Connect via SSH', value: `ssh user@${ip}`, type: 'copy', description: 'Paste in terminal' },
        { label: 'SCP Copy To', value: `scp file.txt user@${ip}:~/`, type: 'copy' },
        { label: 'SCP Copy From', value: `scp user@${ip}:~/file.txt .`, type: 'copy' },
      ]
    });
  }

  if (ports.includes(80) || ports.includes(443) || ports.includes(8080) || ports.includes(8443)) {
    const httpsPort = ports.includes(443) ? 443 : ports.includes(8443) ? 8443 : null;
    const httpPort = ports.includes(80) ? 80 : ports.includes(8080) ? 8080 : null;
    const preferredProto = httpsPort ? 'https' : 'http';
    const preferredPort = httpsPort || httpPort;
    const portSuffix = (preferredPort === 80 || preferredPort === 443) ? '' : `:${preferredPort}`;

    connections.push({
      type: 'web',
      label: 'Web Interface',
      icon: 'globe',
      color: '#3498db',
      actions: [
        { label: 'Open in Browser', uri: `${preferredProto}://${ip}${portSuffix}`, type: 'link', description: `${preferredProto.toUpperCase()} on port ${preferredPort}` },
        { label: 'Copy URL', value: `${preferredProto}://${ip}${portSuffix}`, type: 'copy' },
      ]
    });
  }

  if (ports.includes(5900)) {
    connections.push({
      type: 'vnc',
      label: 'VNC Remote',
      icon: 'monitor',
      color: '#c0392b',
      actions: [
        { label: 'Connect via VNC', uri: `vnc://${ip}:5900`, type: 'uri', description: 'Opens VNC viewer' },
        { label: 'Copy VNC Address', value: `${ip}:5900`, type: 'copy' },
      ]
    });
  }

  if (ports.includes(21)) {
    connections.push({
      type: 'ftp',
      label: 'FTP File Transfer',
      icon: 'folder',
      color: '#f39c12',
      actions: [
        { label: 'Open in Explorer', uri: `ftp://${ip}`, type: 'uri', description: 'Browse via FTP' },
        { label: 'Copy FTP URL', value: `ftp://${ip}`, type: 'copy' },
      ]
    });
  }

  if (ports.includes(631) || ports.includes(9100)) {
    connections.push({
      type: 'printer',
      label: 'Printer',
      icon: 'printer',
      color: '#9b59b6',
      actions: [
        { label: 'Add Printer', value: `Add printer at ${ip}`, type: 'info', description: 'Go to Settings > Printers & Scanners' },
        { label: 'Printer Web UI', uri: `http://${ip}:631`, type: 'link', description: 'IPP administration page' },
      ]
    });
  }

  if (ports.includes(32400)) {
    connections.push({
      type: 'plex',
      label: 'Plex Media Server',
      icon: 'play-circle',
      color: '#e5a00d',
      actions: [
        { label: 'Open Plex', uri: `http://${ip}:32400/web`, type: 'link', description: 'Plex web interface' },
        { label: 'Copy URL', value: `http://${ip}:32400/web`, type: 'copy' },
      ]
    });
  }

  if (ports.includes(554)) {
    connections.push({
      type: 'rtsp',
      label: 'Camera Stream',
      icon: 'camera',
      color: '#e74c3c',
      actions: [
        { label: 'Copy RTSP URL', value: `rtsp://${ip}:554/stream`, type: 'copy', description: 'Open in VLC or media player' },
      ]
    });
  }

  return connections;
}

export { SERVICE_PORTS, getArpTable, getLocalNetworkInfo };
