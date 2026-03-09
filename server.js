import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { fullScan, getLocalNetworkInfo } from './scanner.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3847;

// In-memory cache of last scan
let lastScanResults = null;
let scanInProgress = false;
let sseClients = [];

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function sendSSE(data) {
  const msg = `data: ${JSON.stringify(data)}\n\n`;
  sseClients = sseClients.filter(res => {
    try {
      res.write(msg);
      return true;
    } catch (e) {
      return false;
    }
  });
}

function serveStatic(req, res) {
  let filePath = req.url === '/' ? '/index.html' : req.url;
  filePath = path.join(__dirname, 'public', filePath);

  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

async function handleScan(req, res) {
  if (scanInProgress) {
    res.writeHead(409, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Scan already in progress' }));
    return;
  }

  scanInProgress = true;
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: 'started' }));

  try {
    lastScanResults = await fullScan((progress) => {
      sendSSE({ type: 'scan-progress', ...progress });
    });
    sendSSE({ type: 'scan-complete', devices: lastScanResults });
  } catch (e) {
    console.error('Scan error:', e);
    sendSSE({ type: 'scan-error', error: e.message });
  } finally {
    scanInProgress = false;
  }
}

const server = http.createServer((req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');

  // API routes
  if (req.url === '/api/scan' && req.method === 'POST') {
    handleScan(req, res);
    return;
  }

  if (req.url === '/api/devices' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ devices: lastScanResults || [], scanInProgress }));
    return;
  }

  if (req.url === '/api/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    });
    res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
    sseClients.push(res);
    req.on('close', () => {
      sseClients = sseClients.filter(c => c !== res);
    });
    return;
  }

  if (req.url === '/api/status') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ scanInProgress, deviceCount: lastScanResults?.length || 0 }));
    return;
  }

  if (req.url === '/api/network') {
    const info = getLocalNetworkInfo();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(info));
    return;
  }

  // Static file serving
  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`\n  Network Dashboard running at http://localhost:${PORT}\n`);
});
