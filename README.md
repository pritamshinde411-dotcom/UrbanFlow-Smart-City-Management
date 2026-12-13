# UrbanFlow – Smart City Management System

UrbanFlow is a portfolio-ready Smart City Operations Platform demo. It brings citizen service requests, traffic analytics, road and infrastructure assets, waste collection routes, utility indicators, an illustrative GIS command map, and city-operation insights into one dashboard.

The dashboard greeting is personalised to **Pritam** (for example, “Good morning, Pritam”) and changes between morning, afternoon and evening based on the local browser time.

## Features

- **Operations overview:** city KPIs, priority alerts, department pulse, traffic chart and city map.
- **Traffic & mobility:** hourly sample traffic volume/congestion, corridor summaries and operational recommendations.
- **Citizen requests:** submit a new request with a location note and optional photo evidence, review its category/area/priority/assignment, and advance its workflow status.
- **Infrastructure:** asset inventory, condition, inspection date and progress tracking.
- **Waste & fleet:** collection routes, assigned zones, vehicle status and a Python rule-based route-priority demonstration.
- **City utilities:** illustrative water, lighting, Wi-Fi and drainage service-health indicators.
- **GIS command map:** schematic city grid with request pins and selectable map-layer controls.
- **AI City Insights:** Python analytics calculates open/high-priority requests, average congestion, collection progress, utility uptime and heuristic recommendations/forecasts.
- **Reports & audit:** export city operations, citizen requests, infrastructure assets and waste routes to CSV; view a Java workflow-policy snapshot.
- **Telemetry simulation:** refreshes sample traffic and collection readings without connecting to real city infrastructure.

## Technology

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | HTML, CSS, JavaScript | Responsive operations dashboard and interactions |
| API / gateway | Node.js (built-in HTTP and fetch) | Static hosting, API endpoints, local JSON persistence and service orchestration |
| Analytics | Python 3 (standard library) | City-operation calculations and route-priority heuristic |
| Workflow service | Java 17+ (built-in `HttpServer`) | Validates municipal work-order status transitions and provides a policy snapshot |
| Storage | JSON file | Fictional demo records stored in `data/store.json` |

No npm packages, pip packages, database server, paid API key or external map token is required. Google Fonts are optional; the dashboard has local system-font fallbacks.

## Requirements

- Node.js 18 or newer
- Python 3.9 or newer
- Java JDK 17 or newer (`java` and `javac` must work in a new terminal)
- Windows 10/11 for the one-click batch launcher, or macOS/Linux with the shell launcher

## Run on Windows (VS Code)

1. Download and extract the ZIP file.
2. Open the extracted **UrbanFlow-Smart-City-Management** folder in VS Code. The folder you open must contain `start-windows.bat`, `server.js` and `package.json`.
3. Select **Terminal → New Terminal**.
4. Run:

   ```powershell
   .\start-windows.bat
   ```

5. Three terminal windows will open for Python analytics, Java workflow and Node.js dashboard/API. Keep all three open.
6. Open this address in your browser:

   ```text
   http://127.0.0.1:3000
   ```

To stop the application, close the three service windows or press `Ctrl+C` in each one.

## Run on macOS / Linux

```bash
chmod +x ./start.sh
./start.sh
```

Then open `http://127.0.0.1:3000`.

## Demo role model

The interface is designed around these operational roles: **City Operations Admin** (city-wide oversight), **Municipal Officer** (citizen requests and department coordination), **Traffic Operations** (traffic and GIS views), **Road Maintenance Team** (road/infrastructure work), **Waste Management Team** (collection/fleet operations), and **Citizen** (submit and track a public request). This ZIP is a local portfolio demo and does not implement production authentication or server-enforced role-based access. Add identity management and backend authorisation before any real deployment.

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Node/Python/Java service status |
| GET | `/api/dashboard` | Dashboard seed data |
| GET / POST | `/api/complaints` | List or create citizen requests |
| PATCH | `/api/complaints/:id` | Update a request through Java workflow validation |
| GET | `/api/assets` | Infrastructure inventory |
| GET | `/api/traffic` | Sample hourly traffic readings |
| GET | `/api/waste` | Waste collection routes |
| POST | `/api/waste/optimize` | Run Python route-priority heuristic |
| GET | `/api/utilities` | Utility indicators |
| GET | `/api/analytics` | Python-generated analytics |
| GET | `/api/compliance` | Java workflow-policy snapshot |
| POST | `/api/simulate` | Refresh fictional telemetry |

Service ports: Node.js `3000`, Python `5001`, Java `5002` (bound to localhost).

## Important demo boundary

This is a realistic **working portfolio prototype**, but its records and sensor readings are fictional. The map is a schematic illustration, not a surveyed GIS map. The system does not connect to real municipal infrastructure, track actual vehicles, control traffic signals, issue public alerts, or operate water/power systems. Python insights are transparent rule-based calculations and heuristic estimates, not validated AI predictions. For a real municipal deployment, add authorised integrations, verified GIS data, identity/access management, TLS, durable database backups, privacy controls, operational monitoring, and formal safety/security review.

Use fictional sample records only. Do not upload personal citizen information to a public repository.
