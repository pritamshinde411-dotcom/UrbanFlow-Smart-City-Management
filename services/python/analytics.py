"""UrbanFlow analytics service. Uses sample city telemetry, not live municipal feeds."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from datetime import datetime, timezone

HOST, PORT = '127.0.0.1', 5001

class Handler(BaseHTTPRequestHandler):
    def _send(self, code, payload):
        raw = json.dumps(payload).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self._send(200, {'ok': True})

    def do_GET(self):
        if self.path == '/health':
            return self._send(200, {'status': 'online', 'service': 'urbanflow-python-analytics'})
        self._send(404, {'error': 'Route not found'})

    def do_POST(self):
        try:
            length = int(self.headers.get('Content-Length', '0'))
            payload = json.loads(self.rfile.read(length) or b'{}')
        except (ValueError, json.JSONDecodeError):
            return self._send(400, {'error': 'Invalid JSON'})
        if self.path == '/analytics':
            complaints = payload.get('complaints', [])
            traffic = payload.get('traffic', [])
            waste = payload.get('waste', {})
            assets = payload.get('assets', [])
            utilities = payload.get('utilities', [])
            open_items = [c for c in complaints if c.get('status') != 'Resolved']
            high_priority = sum(1 for c in open_items if c.get('priority') == 'High')
            resolved = sum(1 for c in complaints if c.get('status') == 'Resolved')
            avg_congestion = round(sum(x.get('congestion', 0) for x in traffic) / max(1, len(traffic)))
            waste_target = max(1, waste.get('dailyTarget', 1))
            waste_pct = round(waste.get('collectedToday', 0) / waste_target * 100)
            attention_assets = sum(1 for a in assets if a.get('condition') not in ('Operational', 'In Progress'))
            avg_uptime = round(sum(x.get('uptime', 0) for x in utilities) / max(1, len(utilities)), 1)
            insights = []
            if avg_congestion >= 60:
                insights.append({'type':'warning','title':'Congestion pressure is elevated','detail':'Prioritise signal timing reviews and incident clearance around high-volume corridors.'})
            else:
                insights.append({'type':'positive','title':'Traffic flow is within the monitored range','detail':'Continue observing peak-hour corridors for emerging bottlenecks.'})
            if high_priority:
                insights.append({'type':'warning','title':f'{high_priority} high-priority complaint(s) remain open','detail':'Review assignments and target response time for citizen-impacting issues.'})
            if waste_pct < 90:
                insights.append({'type':'info','title':'Collection target has room to improve','detail':'Review delayed routes and redistribute stops where operationally feasible.'})
            if attention_assets:
                insights.append({'type':'info','title':f'{attention_assets} infrastructure asset(s) need follow-up','detail':'Schedule inspections for assets marked attention or inspection due.'})
            self._send(200, {
                'generatedAt': datetime.now(timezone.utc).isoformat(),
                'summary': {'openComplaints':len(open_items),'highPriority':high_priority,'resolvedComplaints':resolved,'avgCongestion':avg_congestion,'wasteCollectionPct':waste_pct,'assetsNeedingAttention':attention_assets,'averageUtilityUptime':avg_uptime},
                'insights': insights,
                'forecast': {'trafficNextHour': min(98, max(18, avg_congestion + (7 if avg_congestion > 50 else -3))), 'wasteEndOfDayPct': min(100, waste_pct + max(0, round((waste_target-waste.get('collectedToday',0))/waste_target*65)))}
            })
            return
        if self.path == '/optimize':
            routes = payload.get('routes', [])
            # Transparent demo heuristic: complete routes first, then shortest remaining routes.
            ordered = sorted(routes, key=lambda r: (r.get('status') != 'Completed', (r.get('stops', 0)-r.get('completed', 0))))
            recommendations = []
            for index, route in enumerate(ordered, start=1):
                remaining = max(0, route.get('stops',0)-route.get('completed',0))
                recommendations.append({'routeId':route.get('id'), 'sequence':index, 'remainingStops':remaining, 'recommendation':'Maintain current route' if remaining == 0 else ('Prioritise delayed route' if route.get('status') == 'Delayed' else 'Continue scheduled collection')})
            self._send(200, {'message':'Demo route priorities recalculated using remaining stops and route status.', 'routes':ordered, 'recommendations':recommendations, 'method':'Rule-based demo heuristic; not GPS navigation.'})
            return
        self._send(404, {'error': 'Route not found'})

    def log_message(self, fmt, *args):
        print('[Python]', fmt % args)

if __name__ == '__main__':
    print(f'UrbanFlow Python analytics service running at http://{HOST}:{PORT}')
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
