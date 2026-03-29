# Network Dashboard

A real-time home network discovery dashboard that finds all devices on your local network, identifies what they are, scans their open ports, and gives you one-click connection aids for RDP, SMB, SSH, VNC, and more.

**Zero external framework dependencies** — pure Node.js backend with a vanilla HTML/CSS/JS frontend.

![Dark themed dashboard](https://img.shields.io/badge/theme-dark-1a1a2e)
![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

## Features

- **Device Discovery** — ARP table scanning finds every device on the subnet
- **Hostname Resolution** — three-tier resolution via mDNS (Bonjour/dns-sd), reverse DNS, and NetBIOS
- **Port Scanning** — scans 24 well-known service ports per device (FTP, SSH, HTTP, RDP, SMB, VNC, Plex, MQTT, etc.)
- **MAC Vendor Lookup** — identifies manufacturer from MAC address (Intel, Canon, Apple, etc.)
- **Device Type Detection** — classifies devices as router, computer, printer, phone, server, IoT, etc.
- **Connection Aids** — generates ready-to-use connection commands:
  - **RDP** — `mstsc /v:hostname` command
  - **SMB** — UNC path and `net use` drive mapping
  - **SSH/SCP** — copy-paste terminal commands
  - **VNC** — viewer connection string
  - **HTTP/HTTPS** — direct links to web interfaces
  - **Printer** — IPP admin page links
- **Real-time Progress** — Server-Sent Events stream scan progress to the UI
- **Dark Theme** — modern dark UI with device cards, filters, search, and detail modals
- **No External Frameworks** — no React, no Express, no Tailwind. Pure Node.js HTTP server + vanilla frontend

## Quick Start

```bash
git clone https://github.com/dewdad/network-dashboard.git
cd network-dashboard
npm install
npm start
```

Open [http://localhost:3847](http://localhost:3847) and click **Scan Network**.

### Windows Shortcut

A `launch.bat` is included — double-click it to start the server and open the browser automatically. You can pin it to your desktop or taskbar.

## Requirements

- **Node.js** >= 18
- **Windows** (primary target — uses `arp -a`, `nbtstat`, `dns-sd.exe` for discovery)
- **Administrator** not required (uses standard user-accessible network commands)

> **Note:** mDNS discovery uses the built-in Windows `dns-sd.exe` (Bonjour). If Bonjour/iTunes is not installed, mDNS names (printers, AirPlay devices) won't resolve, but ARP + NetBIOS + DNS still work.

## How It Works

### Discovery Pipeline

```
ARP Table ──────────────┐
                        ├──> Device List ──> Port Scan (24 ports/device)
mDNS Browse (dns-sd) ──┘                          │
                                                   ▼
                                          Hostname Resolution
                                          ┌─ mDNS cache (instant)
                                          ├─ Reverse DNS
                                          └─ NetBIOS (nbtstat -A)
                                                   │
                                                   ▼
                                          MAC Vendor + Type Detection
                                                   │
                                                   ▼
                                          Connection Aid Generation
```

### Architecture

| File | Purpose |
|------|---------|
| `scanner.js` | Network scanning engine — ARP, mDNS, port scanning, hostname resolution, device classification |
| `server.js` | HTTP server — REST API, SSE streaming, static file serving |
| `public/index.html` | Dashboard shell |
| `public/style.css` | Complete dark theme design system |
| `public/app.js` | Frontend logic — device cards, filters, modals, SSE client |

### API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/scan` | Start a network scan |
| `GET` | `/api/devices` | Get discovered devices |
| `GET` | `/api/status` | Scan status + device count |
| `GET` | `/api/network` | Local network info (IP, subnet, MAC) |
| `GET` | `/api/events` | SSE stream for real-time scan progress |

### Scanned Ports

FTP (21), SSH (22), Telnet (23), DNS (53), HTTP (80), HTTPS (443), SMB (445), AFP (548), RTSP (554), IPP (631), MQTT (1883), MySQL (3306), RDP (3389), UPnP (5000), mDNS (5353), VNC (5900), WinRM (5985), HTTP-Alt (8080), HTTPS-Alt (8443), MQTT-TLS (8883), Web UI (9090), Printer (9100), Plex (32400), iPhone Sync (62078)

## Development

```bash
npm run dev    # auto-restart on file changes (node --watch)
```

## License

[MIT](LICENSE)
