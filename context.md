# 📡 WISP AI Planner
## Intelligent WISP Network Architecture Decision System

---

# 🧠 Project Overview

WISP AI Planner is an intelligent decision-support system designed to automatically generate, evaluate, and optimize Wireless ISP (WISP) infrastructures using AI heuristics and multi-criteria optimization.

The platform helps network engineers, startups, universities, rural ISPs, and hotspot providers design optimal wireless infrastructures under real-world constraints such as:

- Budget limitations
- Coverage requirements
- Client capacity
- Throughput requirements
- Point-to-Point distance constraints
- Starlink backhaul limitations
- Equipment compatibility
- Port capacity
- Wireless standards

The system imports real hardware specifications from CSV datasets and automatically generates all possible architectures using:

- Random Walk Heuristic
- Pareto Optimization
- Constraint-Based Optimization
- Topological Network Generation

---

# 🎯 Main Goal

The application must:

✅ Import complete hardware datasets  
✅ Generate all possible valid network combinations  
✅ Respect client-defined constraints  
✅ Optimize costs first  
✅ Optimize wireless coverage second  
✅ Optimize network quality third  
✅ Visualize generated architectures as interactive network graphs

---

# 🌍 Real Use Cases

The project targets real-world WISP deployments:

- Rural Internet Providers
- University Campuses
- Hotels
- Public Hotspots
- Villages without fiber
- Wireless backbone infrastructures
- Event temporary networks

---

# ⚙️ Supported Network Categories

---

# 🛰️ 1. BACKHAUL

Internet source providers.

Examples:
- Starlink Mini
- Starlink Standard V4
- Starlink Enterprise
- LTE Backup
- Fiber

Characteristics:
- Throughput
- Monthly subscription cost
- Latency
- Max supported clients
- Ethernet ports

---

# 🏢 2. CORE

Central routing and network management devices.

Examples:
- MikroTik CCR
- Cisco Catalyst
- Juniper MX

Characteristics:
- Routing throughput
- VLAN support
- CPU power
- Number of ports
- Session capacity
- Captive portal support

---

# 📶 3. PTP (Point-to-Point)

Wireless backbone interconnection links.

Examples:
- AirFiber
- Wireless Wire
- Cambium
- Huawei RTN

Characteristics:
- Maximum distance
- Throughput
- Frequency
- Latency
- Weather stability

---

# 📡 4. AP (Access Points)

Wireless user access devices.

Examples:
- MikroTik hAP ax3
- UniFi
- Huawei AirEngine

Characteristics:
- Coverage area
- Max clients
- Wi-Fi standards
- Throughput
- Roaming support

---

# 📂 Dataset Import System

The system imports hardware specifications from CSV/Excel files.

---

# 📌 Example CSV

```csv
name,type,price,monthly_cost,throughput,max_distance,max_clients,coverage,ports,wifi_standard

Starlink Standard,BACKHAUL,500,75,250,0,200,0,1,None
CCR2216,CORE,1800,0,15000,0,5000,0,12,None
AirFiber 5XHD,PTP,1200,0,5000,50,0,0,2,None
hAP ax3,AP,150,0,1000,0,100,500,5,Wi-Fi 6
```

---

# 🧠 Optimization Philosophy

The AI engine follows a hierarchical decision strategy.

---

# 🥇 Priority 1 — Budget Optimization

The system first tries to:

```text
MINIMIZE TOTAL COST
```

while remaining valid.

---

# 🥈 Priority 2 — Coverage Optimization

Among budget-valid solutions:

```text
MAXIMIZE COVERAGE
```

using:
- AP coverage
- PTP reach
- Wireless topology

---

# 🥉 Priority 3 — Network Quality

Then optimize:
- Throughput
- Saturation
- Redundancy
- Latency
- Reliability

---

# 🔄 Combination Generation Engine

The engine generates all valid combinations:

```text
BACKHAUL + CORE + PTP + AP
```

Examples:

```text
2 Starlink
1 CORE
4 PTP
12 AP
```

or

```text
1 Enterprise Starlink
2 CORE
8 PTP
50 AP
```

---

# 🧠 Random Walk Heuristic

The Random Walk algorithm explores the solution space by continuously mutating architectures.

Example:

```text
Current:
2 Starlink + 1 CORE + 6 AP

Mutation:
3 Starlink + 2 CORE + 10 AP
```

This allows exploration of:
- thousands
- millions
- or billions

of potential architectures.

---

# 📊 Constraint Validation

Every generated solution is automatically validated.

---

# 💰 Budget Validation

```text
Hardware Cost + Subscription Cost ≤ Budget
```

---

# 📡 Coverage Validation

```text
Total AP Coverage ≥ Required Area
```

---

# 📶 Throughput Validation

```text
Backhaul Capacity ≥ User Traffic Demand
```

---

# 📏 PTP Distance Validation

```text
Real Distance ≤ PTP Maximum Distance
```

---

# 🔌 Port Validation

```text
Used Ports ≤ Available Ports
```

---

# 📉 Saturation Validation

```text
Traffic Demand / Total Capacity ≤ 80%
```

---

# 🧠 PTP Throughput Physics

The system simulates real throughput degradation depending on distance.

---

# 📌 Formula

```text
Effective Throughput =
Base Throughput × (1 - distance/max_distance)
```

---

# 📊 Example

```text
AirFiber:
5000 Mbps

Distance:
25 km

Max Distance:
50 km

Effective:
2500 Mbps
```

---

# 📈 Pareto Optimization

The system keeps only:

# "Non-Dominated Solutions"

The Pareto Front compares:

| Metric | Goal |
|---|---|
| Cost | Minimize |
| Coverage | Maximize |
| Throughput | Maximize |
| Saturation | Minimize |
| Latency | Minimize |
| Redundancy | Maximize |

---

# 📊 Example Pareto Results

| Solution | Cost | Coverage | Throughput |
|---|---|---|---|
| Low Cost | Low | Medium | Good |
| Balanced | Medium | Excellent | Excellent |
| Enterprise | High | Excellent | Ultra |

---

# ⚛️ Frontend Architecture

---

# 🖥️ React Dashboard

The frontend must provide:

- Interactive network topology
- Pareto graphs
- Coverage heatmaps
- Saturation monitoring
- Equipment comparison
- CSV import system

---

# 📡 Technologies

Frontend:
- React
- React Flow
- D3.js
- Recharts
- TailwindCSS

Backend:
- Go (Golang)
- Fiber or Gin
- WebSocket
- CSV parser

---

# 🗺️ Interactive Network Graph

The application visualizes generated topologies dynamically.

Example:

```text
Starlink
   ↓
CORE
   ↓
PTP
   ↓
AP
```

---

# 📊 Dashboard Components

---

# 📈 Pareto Graph

Axes:
- Cost
- Throughput
- Coverage

---

# 📡 Heatmap

Displays:
- AP coverage
- Wireless overlap
- Saturation zones

---

# 📊 Monitoring

Displays:
- Throughput
- Port usage
- Client load
- Latency
- Backhaul saturation

---

# 🧠 Future AI Extensions

Planned advanced features:

- Genetic Algorithms
- Reinforcement Learning
- Monte Carlo Optimization
- RF Simulation
- Fresnel Zone Simulation
- Terrain Awareness
- SD-WAN Optimization
- Automatic Scaling Recommendations

---

# 📂 Suggested Project Structure

```text
wisp-ai-planner/
│
├── backend/
│   ├── models/
│   ├── algorithms/
│   ├── pareto/
│   ├── randomwalk/
│   ├── topology/
│   ├── csv/
│   ├── api/
│   └── websocket/
│
├── frontend/
│   ├── components/
│   ├── charts/
│   ├── topology/
│   ├── dashboard/
│   ├── heatmap/
│   └── services/
│
├── datasets/
│   └── equipments.csv
│
└── README.md
```

---

# 🌍 Example Madagascar Scenario

Input:

```text
Budget:
20 000$

Coverage:
2 km²

Users:
2000

Distances:
5 km
15 km
40 km
```

Generated Solution:

```text
BACKHAUL:
- 2 Starlink Standard
- 1 Starlink Mini Backup

CORE:
- CCR2216

PTP:
- AirFiber 5XHD
- Cambium

AP:
- 20 hAP ax3
```

---

# 🎓 Final Pitch

WISP AI Planner is an intelligent AI-driven network planning platform capable of automatically generating and optimizing WISP infrastructures using real hardware datasets, wireless constraints, Starlink backhaul architectures, and advanced multi-objective optimization algorithms such as Random Walk and Pareto analysis.

The system helps engineers design cost-efficient, scalable, and physically valid wireless infrastructures while visualizing complete network topologies in real time.

