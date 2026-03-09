// ============================================
// Network Dashboard — Frontend App
// ============================================

let devices = [];
let currentFilter = 'all';
let eventSource = null;

// SVG icon map
const ICONS = {
  wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>',
  monitor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
  server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>',
  smartphone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
  tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="15" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/></svg>',
  printer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="14" r="4"/><line x1="12" y1="6" x2="12.01" y2="6"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>',
  'hard-drive': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" y1="16" x2="6.01" y2="16"/><line x1="10" y1="16" x2="10.01" y2="16"/></svg>',
  gamepad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.544-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/></svg>',
  'play-circle': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
  'help-circle': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  'folder-open': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  'external-link': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
  plug: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v6"/><path d="M6 8h12"/><path d="M8 8v4a4 4 0 0 0 8 0V8"/><path d="M12 16v6"/></svg>',
  broadcast: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/><path d="M7.76 16.24a6 6 0 0 1 0-8.49"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>',
  database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
  layout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
  apple: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06z"/><path d="M10 2c1 .5 2 2 2 5"/></svg>',
};

// Color palette for device types
const TYPE_COLORS = {
  router: { bg: 'rgba(99, 102, 241, 0.12)', border: 'rgba(99, 102, 241, 0.3)', text: '#818cf8' },
  computer: { bg: 'rgba(59, 130, 246, 0.12)', border: 'rgba(59, 130, 246, 0.3)', text: '#60a5fa' },
  server: { bg: 'rgba(139, 92, 246, 0.12)', border: 'rgba(139, 92, 246, 0.3)', text: '#a78bfa' },
  phone: { bg: 'rgba(236, 72, 153, 0.12)', border: 'rgba(236, 72, 153, 0.3)', text: '#f472b6' },
  media: { bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.3)', text: '#fbbf24' },
  printer: { bg: 'rgba(168, 85, 247, 0.12)', border: 'rgba(168, 85, 247, 0.3)', text: '#c084fc' },
  camera: { bg: 'rgba(239, 68, 68, 0.12)', border: 'rgba(239, 68, 68, 0.3)', text: '#f87171' },
  iot: { bg: 'rgba(20, 184, 166, 0.12)', border: 'rgba(20, 184, 166, 0.3)', text: '#2dd4bf' },
  nas: { bg: 'rgba(234, 179, 8, 0.12)', border: 'rgba(234, 179, 8, 0.3)', text: '#facc15' },
  gaming: { bg: 'rgba(34, 197, 94, 0.12)', border: 'rgba(34, 197, 94, 0.3)', text: '#4ade80' },
  apple: { bg: 'rgba(156, 163, 175, 0.12)', border: 'rgba(156, 163, 175, 0.3)', text: '#d1d5db' },
  unknown: { bg: 'rgba(107, 114, 128, 0.12)', border: 'rgba(107, 114, 128, 0.3)', text: '#9ca3af' },
  device: { bg: 'rgba(107, 114, 128, 0.12)', border: 'rgba(107, 114, 128, 0.3)', text: '#9ca3af' },
};

// ============================================
// SSE Connection
// ============================================

function connectSSE() {
  if (eventSource) eventSource.close();
  eventSource = new EventSource('/api/events');

  eventSource.onmessage = (event) => {
    const data = JSON.parse(event.data);
    handleSSE(data);
  };

  eventSource.onerror = () => {
    setTimeout(connectSSE, 3000);
  };
}

function handleSSE(data) {
  switch (data.type) {
    case 'scan-progress':
      updateProgress(data);
      break;
    case 'scan-complete':
      devices = data.devices;
      finishScan();
      break;
    case 'scan-error':
      showToast(`Scan failed: ${data.error}`, 'error');
      resetScanUI();
      break;
  }
}

// ============================================
// Scan Control
// ============================================

async function startScan() {
  const scanBtn = document.getElementById('scanBtn');
  if (scanBtn.disabled) return;

  scanBtn.disabled = true;
  scanBtn.classList.add('scanning');
  scanBtn.querySelector('span').textContent = 'Scanning...';

  const progress = document.getElementById('progressContainer');
  progress.classList.add('active');
  document.getElementById('progressFill').style.width = '0%';
  document.getElementById('progressMessage').textContent = 'Initializing scan...';
  document.getElementById('progressPercent').textContent = '0%';

  document.getElementById('emptyState').classList.add('hidden');

  try {
    await fetch('/api/scan', { method: 'POST' });
  } catch (e) {
    showToast('Failed to start scan', 'error');
    resetScanUI();
  }
}

function updateProgress(data) {
  const fill = document.getElementById('progressFill');
  const msg = document.getElementById('progressMessage');
  const pct = document.getElementById('progressPercent');

  fill.style.width = `${Math.min(data.progress || 0, 100)}%`;
  msg.textContent = data.message || 'Scanning...';
  pct.textContent = `${data.progress || 0}%`;
}

function finishScan() {
  resetScanUI();
  renderDevices();
  updateStats();
  buildFilterChips();
  document.getElementById('filterBar').classList.add('visible');

  const fill = document.getElementById('progressFill');
  fill.style.width = '100%';

  setTimeout(() => {
    document.getElementById('progressContainer').classList.remove('active');
  }, 1500);

  showToast(`Found ${devices.length} devices on your network`, 'success');
}

function resetScanUI() {
  const scanBtn = document.getElementById('scanBtn');
  scanBtn.disabled = false;
  scanBtn.classList.remove('scanning');
  scanBtn.querySelector('span').textContent = 'Scan Network';
}

// ============================================
// Rendering
// ============================================

function renderDevices() {
  const grid = document.getElementById('deviceGrid');
  const filtered = getFilteredDevices();

  if (filtered.length === 0 && devices.length > 0) {
    grid.innerHTML = '<div class="empty-state" style="min-height:30vh;grid-column:1/-1"><h2>No matching devices</h2><p>Try adjusting your search or filter.</p></div>';
    return;
  }

  grid.innerHTML = filtered.map((device, i) => renderCard(device, i)).join('');
}

function renderCard(device, index) {
  const colors = TYPE_COLORS[device.deviceType.type] || TYPE_COLORS.unknown;
  const icon = ICONS[device.deviceType.icon] || ICONS['help-circle'];
  const displayName = device.hostname || device.deviceType.label;

  const servicesTags = device.services.length > 0
    ? device.services.slice(0, 6).map(s =>
        `<span class="service-tag" style="color:${s.color};border-color:${s.color}33;background:${s.color}11">
          <span class="service-dot" style="background:${s.color}"></span>
          ${s.name}
        </span>`
      ).join('') + (device.services.length > 6 ? `<span class="service-tag" style="color:var(--text-muted);border-color:var(--border);background:var(--bg-elevated)">+${device.services.length - 6}</span>` : '')
    : '<span class="no-services">No open services detected</span>';

  const quickActions = device.connections.slice(0, 4).map(conn => {
    const firstAction = conn.actions[0];
    const connIcon = ICONS[conn.icon] || ICONS['globe'];
    if (firstAction.type === 'link') {
      return `<a class="quick-action" href="${firstAction.uri}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="${firstAction.description || ''}">
        ${connIcon} ${conn.label}
      </a>`;
    }
    if (firstAction.type === 'copy') {
      return `<button class="quick-action" onclick="event.stopPropagation();copyToClipboard('${escapeHtml(firstAction.value)}')" title="${firstAction.description || 'Copy to clipboard'}">
        ${connIcon} ${conn.label}
      </button>`;
    }
    if (firstAction.type === 'command') {
      return `<button class="quick-action" onclick="event.stopPropagation();copyToClipboard('${escapeHtml(firstAction.uri)}')" title="${firstAction.description || 'Copy command'}">
        ${connIcon} ${conn.label}
      </button>`;
    }
    return `<button class="quick-action" onclick="event.stopPropagation()" title="${firstAction.description || ''}">
      ${connIcon} ${conn.label}
    </button>`;
  }).join('');

  return `
    <div class="device-card ${device.isThisDevice ? 'this-device' : ''} ${!device.isOnline ? 'offline' : ''}"
         style="animation-delay: ${index * 50}ms"
         onclick="openDeviceModal('${device.ip}')">
      <div class="card-header">
        <div class="device-icon-wrap" style="background:${colors.bg};color:${colors.text}">
          ${icon}
          <div class="status-dot ${device.isOnline ? 'online' : 'offline'}"></div>
        </div>
        <div class="card-info">
          <div class="device-name" title="${escapeHtml(displayName)}">${escapeHtml(displayName)}</div>
          <div class="device-ip">${device.ip}</div>
          <div class="device-vendor" title="${escapeHtml(device.vendor)}">${escapeHtml(device.vendor)}</div>
        </div>
      </div>
      <div class="card-mac">
        <span class="mac-label">MAC</span>
        ${device.mac || 'N/A'}
      </div>
      <div class="services-row">${servicesTags}</div>
      ${quickActions ? `<div class="card-actions">${quickActions}</div>` : ''}
    </div>
  `;
}

// ============================================
// Modal
// ============================================

function openDeviceModal(ip) {
  const device = devices.find(d => d.ip === ip);
  if (!device) return;

  const colors = TYPE_COLORS[device.deviceType.type] || TYPE_COLORS.unknown;
  const icon = ICONS[device.deviceType.icon] || ICONS['help-circle'];
  const displayName = device.hostname || device.deviceType.label;

  const servicesHtml = device.services.length > 0
    ? device.services.map(s =>
        `<div class="modal-service-tag" style="color:${s.color};border-color:${s.color}33;background:${s.color}11">
          <span class="service-dot" style="background:${s.color};width:8px;height:8px;border-radius:50%;display:inline-block"></span>
          ${s.name}
          <span class="port-num">:${s.port}</span>
        </div>`
      ).join('')
    : '<span class="no-services">No open services detected during scan</span>';

  const connectionsHtml = device.connections.map(conn => {
    const connIcon = ICONS[conn.icon] || ICONS['globe'];
    const actionsHtml = conn.actions.map(action => {
      if (action.type === 'link') {
        return `<a class="conn-action-btn" href="${action.uri}" target="_blank" rel="noopener">
          <span class="conn-action-label">${action.label}</span>
          <span class="conn-action-desc">${action.description || ''}</span>
          <span class="conn-action-icon">${ICONS['external-link']}</span>
        </a>`;
      }
      if (action.type === 'copy' || action.type === 'command') {
        return `<button class="conn-action-btn" onclick="copyToClipboard('${escapeHtml(action.value || action.uri)}')">
          <span class="conn-action-label">${action.label}</span>
          <span class="conn-action-desc">${action.description || 'Copy to clipboard'}</span>
          <span class="conn-action-icon">${ICONS['copy']}</span>
        </button>`;
      }
      if (action.type === 'uri') {
        return `<a class="conn-action-btn" href="${action.uri}" target="_blank" rel="noopener">
          <span class="conn-action-label">${action.label}</span>
          <span class="conn-action-desc">${action.description || ''}</span>
          <span class="conn-action-icon">${ICONS['external-link']}</span>
        </a>`;
      }
      return `<div class="conn-action-btn">
        <span class="conn-action-label">${action.label}</span>
        <span class="conn-action-desc">${action.description || ''}</span>
        <span class="conn-action-icon">${ICONS['info']}</span>
      </div>`;
    }).join('');

    return `<div class="connection-card">
      <div class="connection-header">
        <div class="connection-icon" style="background:${conn.color}22;color:${conn.color}">
          ${connIcon}
        </div>
        <span class="connection-label" style="color:${conn.color}">${conn.label}</span>
      </div>
      <div class="connection-actions">${actionsHtml}</div>
    </div>`;
  }).join('');

  document.getElementById('modalContent').innerHTML = `
    <div class="modal-device-header">
      <div class="modal-icon" style="background:${colors.bg};color:${colors.text}">
        ${icon}
      </div>
      <div class="modal-device-info">
        <h2>${escapeHtml(displayName)}</h2>
        <div class="modal-subtitle">${device.deviceType.label} ${device.isOnline ? '&mdash; Online' : '&mdash; Offline'}</div>
      </div>
    </div>

    <div class="modal-section">
      <div class="section-title">Device Information</div>
      <div class="info-grid">
        <div class="info-item">
          <div class="info-label">IP Address</div>
          <div class="info-value mono">${device.ip}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Status</div>
          <div class="info-value">
            <span style="color:${device.isOnline ? 'var(--success)' : 'var(--text-muted)'}">
              ${device.isOnline ? '● Online' : '● Offline'}
            </span>
          </div>
        </div>
        <div class="info-item">
          <div class="info-label">MAC Address</div>
          <div class="info-value mono">${device.mac || 'N/A'}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Vendor</div>
          <div class="info-value">${escapeHtml(device.vendor)}</div>
        </div>
        ${device.hostname ? `<div class="info-item">
          <div class="info-label">Hostname</div>
          <div class="info-value mono">${escapeHtml(device.hostname)}</div>
        </div>` : ''}
        <div class="info-item">
          <div class="info-label">Device Type</div>
          <div class="info-value">${device.deviceType.label}</div>
        </div>
        <div class="info-item full-width">
          <div class="info-label">Last Seen</div>
          <div class="info-value">${new Date(device.lastSeen).toLocaleString()}</div>
        </div>
      </div>
    </div>

    <div class="modal-section">
      <div class="section-title">Open Services (${device.services.length})</div>
      <div class="modal-services">${servicesHtml}</div>
    </div>

    ${connectionsHtml ? `<div class="modal-section">
      <div class="section-title">Connection Aids</div>
      ${connectionsHtml}
    </div>` : ''}
  `;

  document.getElementById('modalOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal(event) {
  if (event && event.target !== event.currentTarget && !event.target.classList.contains('modal-close')) return;
  document.getElementById('modalOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

// Close modal on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

// ============================================
// Filtering
// ============================================

function buildFilterChips() {
  const types = {};
  devices.forEach(d => {
    const t = d.deviceType.type;
    const label = d.deviceType.label;
    if (!types[t]) types[t] = { label, count: 0 };
    types[t].count++;
  });

  // Also add service-based filters
  const hasRDP = devices.some(d => d.services.some(s => s.port === 3389));
  const hasSMB = devices.some(d => d.services.some(s => s.port === 445));
  const hasSSH = devices.some(d => d.services.some(s => s.port === 22));
  const hasWeb = devices.some(d => d.services.some(s => [80, 443, 8080, 8443].includes(s.port)));

  let chips = `<button class="chip ${currentFilter === 'all' ? 'active' : ''}" data-filter="all" onclick="setFilter('all')">All <span class="chip-count">${devices.length}</span></button>`;

  // Type chips
  for (const [type, info] of Object.entries(types)) {
    chips += `<button class="chip ${currentFilter === type ? 'active' : ''}" data-filter="${type}" onclick="setFilter('${type}')">${info.label} <span class="chip-count">${info.count}</span></button>`;
  }

  // Service chips
  if (hasRDP) chips += `<button class="chip ${currentFilter === 'svc-rdp' ? 'active' : ''}" data-filter="svc-rdp" onclick="setFilter('svc-rdp')">RDP</button>`;
  if (hasSMB) chips += `<button class="chip ${currentFilter === 'svc-smb' ? 'active' : ''}" data-filter="svc-smb" onclick="setFilter('svc-smb')">SMB</button>`;
  if (hasSSH) chips += `<button class="chip ${currentFilter === 'svc-ssh' ? 'active' : ''}" data-filter="svc-ssh" onclick="setFilter('svc-ssh')">SSH</button>`;
  if (hasWeb) chips += `<button class="chip ${currentFilter === 'svc-web' ? 'active' : ''}" data-filter="svc-web" onclick="setFilter('svc-web')">Web</button>`;

  document.getElementById('filterChips').innerHTML = chips;
}

function setFilter(filter) {
  currentFilter = filter;
  buildFilterChips();
  renderDevices();
}

function getFilteredDevices() {
  let filtered = [...devices];
  const search = document.getElementById('searchInput')?.value?.toLowerCase() || '';

  // Type/service filter
  if (currentFilter !== 'all') {
    if (currentFilter.startsWith('svc-')) {
      const svcMap = { 'svc-rdp': 3389, 'svc-smb': 445, 'svc-ssh': 22, 'svc-web': [80, 443, 8080, 8443] };
      const ports = svcMap[currentFilter];
      filtered = filtered.filter(d =>
        d.services.some(s => Array.isArray(ports) ? ports.includes(s.port) : s.port === ports)
      );
    } else {
      filtered = filtered.filter(d => d.deviceType.type === currentFilter);
    }
  }

  // Search filter
  if (search) {
    filtered = filtered.filter(d =>
      d.ip.includes(search) ||
      (d.hostname && d.hostname.toLowerCase().includes(search)) ||
      (d.vendor && d.vendor.toLowerCase().includes(search)) ||
      (d.mac && d.mac.toLowerCase().includes(search)) ||
      d.deviceType.label.toLowerCase().includes(search) ||
      d.services.some(s => s.name.toLowerCase().includes(search))
    );
  }

  return filtered;
}

function filterDevices() {
  renderDevices();
}

// ============================================
// Stats
// ============================================

function updateStats() {
  document.getElementById('deviceCount').textContent = devices.length;
  document.getElementById('onlineCount').textContent = devices.filter(d => d.isOnline).length;
  document.getElementById('serviceCount').textContent = devices.reduce((sum, d) => sum + d.services.length, 0);
}

// ============================================
// Utilities
// ============================================

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!', 'success');
  } catch (e) {
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('Copied to clipboard!', 'success');
  }
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const iconSvg = type === 'success' ? ICONS['check'] : ICONS['info'];
  toast.innerHTML = `<span class="toast-icon" style="width:18px;height:18px">${iconSvg}</span> ${escapeHtml(message)}`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('exit');
    setTimeout(() => toast.remove(), 200);
  }, 3000);
}

// ============================================
// Init
// ============================================

async function init() {
  connectSSE();

  // Load network info
  try {
    const netRes = await fetch('/api/network');
    const netInfo = await netRes.json();
    document.getElementById('networkInfo').textContent = `${netInfo.subnet}.0/24 — ${netInfo.interfaceName}`;
  } catch (e) { /* ignore */ }

  // Check if there are cached results
  try {
    const res = await fetch('/api/devices');
    const data = await res.json();
    if (data.devices && data.devices.length > 0) {
      devices = data.devices;
      renderDevices();
      updateStats();
      buildFilterChips();
      document.getElementById('filterBar').classList.add('visible');
      document.getElementById('emptyState').classList.add('hidden');
    }
    if (data.scanInProgress) {
      const scanBtn = document.getElementById('scanBtn');
      scanBtn.disabled = true;
      scanBtn.classList.add('scanning');
      scanBtn.querySelector('span').textContent = 'Scanning...';
      document.getElementById('progressContainer').classList.add('active');
      document.getElementById('emptyState').classList.add('hidden');
    }
  } catch (e) {
    // Server not ready yet
  }
}

init();
