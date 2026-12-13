const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const STORE_FILE = path.join(ROOT, 'data', 'store.json');
const PORT = Number(process.env.PORT || 3000);
const PYTHON_URL = process.env.PYTHON_SERVICE_URL || 'http://127.0.0.1:5001';
const JAVA_URL = process.env.JAVA_SERVICE_URL || 'http://127.0.0.1:5002';
const MIME = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml' };

function readStore() { return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')); }
function writeStore(data) { fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2)); }
function send(res, status, data, type='application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS', 'Access-Control-Allow-Headers':'Content-Type' });
  res.end(type.startsWith('application/json') ? JSON.stringify(data) : data);
}
function body(req) {
  return new Promise((resolve, reject) => {
    let raw=''; req.on('data', chunk => { raw += chunk; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('Invalid JSON body')); } });
    req.on('error', reject);
  });
}
async function service(pathname, payload) {
  const response = await fetch(`${PYTHON_URL}${pathname}`, { method: payload ? 'POST':'GET', headers: payload ? {'Content-Type':'application/json'}:{}, body: payload ? JSON.stringify(payload):undefined, signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error(`Python service returned ${response.status}`);
  return response.json();
}
async function javaService(pathname, payload) {
  const response = await fetch(`${JAVA_URL}${pathname}`, { method: payload ? 'POST':'GET', headers: payload ? {'Content-Type':'application/json'}:{}, body: payload ? JSON.stringify(payload):undefined, signal: AbortSignal.timeout(3000) });
  const result = await response.json();
  if (!response.ok) { const error = new Error(result.message || `Java service returned ${response.status}`); error.status = response.status; throw error; }
  return result;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, '');
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = decodeURIComponent(url.pathname);
  try {
    if (p === '/api/health') {
      const checks = await Promise.allSettled([fetch(`${PYTHON_URL}/health`).then(r=>r.json()), fetch(`${JAVA_URL}/health`).then(r=>r.json())]);
      return send(res, 200, { status:'ok', node:'online', python:checks[0].status==='fulfilled'?'online':'offline', java:checks[1].status==='fulfilled'?'online':'offline', timestamp:new Date().toISOString() });
    }
    if (p === '/api/dashboard' && req.method === 'GET') return send(res, 200, readStore());
    if (p === '/api/complaints' && req.method === 'GET') return send(res, 200, readStore().complaints);
    if (p === '/api/complaints' && req.method === 'POST') {
      const input = await body(req);
      if (!input.category || !input.area || !input.description) return send(res, 400, { error:'Category, area and description are required.' });
      const data = readStore();
      const item = { id:`UF-${2407 + data.complaints.length}`, category:String(input.category).slice(0,60), area:String(input.area).slice(0,80), description:String(input.description).slice(0,500), locationNote:String(input.location || '').slice(0,160), reportedBy:String(input.reportedBy || 'Citizen').slice(0,80), priority:['Low','Medium','High'].includes(input.priority)?input.priority:'Medium', status:'Pending', reportedAt:new Date().toISOString(), lat:Number(input.lat)||50, lng:Number(input.lng)||50, assignedTo:'Unassigned' };
      if (input.photoDataUrl) {
        const match = String(input.photoDataUrl).match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
        if (!match || match[2].length > 2_100_000) return send(res, 400, { error:'Photo must be a PNG, JPG or WEBP image smaller than 1.5 MB.' });
        const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
        const uploads = path.join(ROOT, 'data', 'uploads'); fs.mkdirSync(uploads, { recursive:true });
        const filename = `${item.id}.${ext}`; fs.writeFileSync(path.join(uploads, filename), Buffer.from(match[2], 'base64'));
        item.photoFile = filename; item.photoUrl = `/api/complaints/${item.id}/photo`;
      }
      data.complaints.unshift(item); data.kpis.openComplaints += 1; data.alerts.unshift({id:`AL-${904+data.alerts.length}`,level:'info',title:'New citizen complaint received',detail:`${item.category} · ${item.area}`,time:'Just now'}); writeStore(data);
      return send(res, 201, item);
    }
    const complaintPhotoMatch = p.match(/^\/api\/complaints\/([A-Za-z0-9-]+)\/photo$/);
    if (complaintPhotoMatch && req.method === 'GET') {
      const item = readStore().complaints.find(x=>x.id===complaintPhotoMatch[1]);
      if (!item || !item.photoFile) return send(res, 404, {error:'Photo not found.'});
      const photoPath = path.join(ROOT, 'data', 'uploads', path.basename(item.photoFile));
      return fs.readFile(photoPath, (err, content) => err ? send(res,404,{error:'Photo file not found.'}) : send(res,200,content, item.photoFile.endsWith('.png')?'image/png':item.photoFile.endsWith('.webp')?'image/webp':'image/jpeg'));
    }
    const complaintMatch = p.match(/^\/api\/complaints\/([A-Za-z0-9-]+)$/);
    if (complaintMatch && req.method === 'PATCH') {
      const input = await body(req); const data = readStore(); const item = data.complaints.find(x=>x.id===complaintMatch[1]);
      if (!item) return send(res, 404, {error:'Complaint not found.'});
      const transition = await javaService('/workflow/transition', { currentStatus:item.status, nextStatus:input.status, complaintId:item.id, assignedTo:input.assignedTo || item.assignedTo });
      item.status = transition.status; if (input.assignedTo) item.assignedTo = String(input.assignedTo).slice(0,80);
      if (item.status === 'Resolved') data.kpis.openComplaints = Math.max(0, data.kpis.openComplaints-1);
      writeStore(data); return send(res, 200, item);
    }
    if (p === '/api/assets' && req.method === 'GET') return send(res, 200, readStore().assets);
    if (p === '/api/traffic' && req.method === 'GET') return send(res, 200, readStore().traffic);
    if (p === '/api/waste' && req.method === 'GET') return send(res, 200, readStore().waste);
    if (p === '/api/utilities' && req.method === 'GET') return send(res, 200, readStore().utilities);
    if (p === '/api/analytics' && req.method === 'GET') {
      const data = readStore(); const result = await service('/analytics', { complaints:data.complaints, traffic:data.traffic, waste:data.waste, assets:data.assets, utilities:data.utilities });
      return send(res, 200, result);
    }
    if (p === '/api/waste/optimize' && req.method === 'POST') {
      const data = readStore(); const result = await service('/optimize', data.waste); data.waste.routes = result.routes; writeStore(data); return send(res, 200, result);
    }
    if (p === '/api/simulate' && req.method === 'POST') {
      const data = readStore();
      data.traffic = data.traffic.map(x=>({...x, volume:Math.max(20,Math.min(100,x.volume+Math.round((Math.random()-.5)*12))), congestion:Math.max(10,Math.min(95,x.congestion+Math.round((Math.random()-.5)*14)))}));
      data.kpis.trafficFlow = Math.round(100 - data.traffic.reduce((a,x)=>a+x.congestion,0)/data.traffic.length);
      data.kpis.wasteCollected = Math.min(99, Math.max(72, data.kpis.wasteCollected + (Math.random()>.55?1:-1)));
      data.lastUpdated = new Date().toISOString();
      data.alerts.unshift({id:`AL-${Date.now()}`,level:data.kpis.trafficFlow<40?'warning':'info',title:'City telemetry refreshed',detail:'Traffic, waste and infrastructure demo signals updated.',time:'Just now'});
      data.alerts = data.alerts.slice(0,6); writeStore(data); return send(res, 200, {message:'Demo telemetry refreshed.', data});
    }
    if (p === '/api/compliance' && req.method === 'GET') {
      const result = await javaService('/compliance/snapshot'); return send(res, 200, result);
    }
    // Static files
    const relative = p === '/' ? 'index.html' : p.replace(/^\//,'');
    const file = path.resolve(PUBLIC, relative);
    if (!file.startsWith(PUBLIC + path.sep) && file !== path.join(PUBLIC,'index.html')) return send(res,404,{error:'Not found'});
    fs.readFile(file, (err, content) => err ? send(res,404,{error:'File not found'}) : send(res,200,content,MIME[path.extname(file)]||'application/octet-stream'));
  } catch (error) {
    const status = Number(error.status) || 503;
    send(res, status, { error:error.message || 'Service unavailable', ...(status === 503 ? { hint:'Check that the Python and Java service windows are running.' } : {}) });
  }
});
server.listen(PORT, '127.0.0.1', () => console.log(`UrbanFlow dashboard running at http://127.0.0.1:${PORT}`));
