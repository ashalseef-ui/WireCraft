# WireCraft: Comprehensive Product Architecture & Scaling Specification
**Target Audience:** Product Analyzer / Technical Product Manager / Growth & Scale Consultant  
**Document Version:** 2.0  
**Date:** November 2026  
**Platform:** WireCraft — Virtual Network Architecture Simulator & Autonomous Learning Engine  

---

## 1. Executive Summary & Product Vision

### 1.1 Product Vision
**WireCraft** is an industrial-grade, zero-install, in-browser virtual network architecture simulator and interactive training engine. It bridges the gap between legacy desktop-bound network simulators (e.g., Cisco Packet Tracer, Boson NetSim) and resource-heavy virtual appliance hypervisors (e.g., GNS3, EVE-NG).

WireCraft enables students, network engineers, and system architects to design, cable, configure, and troubleshoot enterprise networks directly in any modern web browser. It features authentic multi-vendor CLI emulation (Cisco IOS, Juniper Junos, Arista EOS, Linux/VyOS, MikroTik), genuine protocol execution (Dijkstra SPF OSPFv2, PVST+ 802.1D Spanning Tree, BGP, EIGRP, MPLS, VXLAN/EVPN, SRv6, IPsec), an autonomous **"Living Network"** traffic generator with real-time congestion heatmaps, and multimodal Gemini AI copilots.

### 1.2 Core Problem Statement
1. **High Friction of Incumbent Simulators:** Existing tools (Packet Tracer, GNS3, EVE-NG) require multi-gigabyte native installers, complex local virtualization/KVM setups, or Cisco NetAcad proprietary sign-ins.
2. **Static "Ghost Town" Networks:** Legacy simulators only show activity when a user manually fires a ping. They do not simulate continuous background enterprise traffic (VoIP jitter, 4K streaming, HTTP bursts) or realistic congestion drops.
3. **Vendor Lock-in vs. Modern Multi-Vendor Reality:** Enterprise networks run mixed environments, yet learning platforms overwhelmingly focus on single-vendor syntax without real-time cross-syntax translation.
4. **Lack of Intelligent Guided Troubleshooting:** When labs fail, learners either hit a wall or look up static answer keys. There is no automated tier-3 TAC Co-Pilot or Socratic reasoning partner to build intuition.

---

## 2. Competitive Landscape & Product Moat

| Dimension | WireCraft | Cisco Packet Tracer | GNS3 / EVE-NG | Boson NetSim |
| :--- | :--- | :--- | :--- | :--- |
| **Delivery Model** | 100% Web (Zero-Install, Instant Load) | Native Desktop App (Windows/macOS/Linux) | Local/Server VM + Client Web GUI | Native Windows Desktop App |
| **System Footprint** | ~5 MB browser bundle | 500 MB – 2 GB install | 4 GB – 32 GB RAM, KVM/QEMU images | 500 MB Windows app |
| **CLI Authenticity** | Real tokenized grammar parser (>107 IOS commands + 4 vendor dialects) | Proprietary subset of IOS | 100% Real OS binaries (high CPU/RAM overhead) | Scripted command matching |
| **Traffic Dynamics** | **Living Network:** Autonomous flows, real-time bandwidth heatmaps & Chaos Monkey | Static manual packet generator | Real packets (manual traffic generation required) | Static scripted verification |
| **Multi-Vendor Support** | Cisco, Juniper, Arista, Linux/VyOS, MikroTik | Cisco only | Any vendor (user must source image ROMs) | Cisco only |
| **AI Integration** | Multimodal Whiteboard OCR, Text-to-Topology, TAC Co-Pilot, Socratic Mentor | None | None | None |
| **Window System** | Free-floating, draggable, tileable, cascading desktop multi-windowing | Fixed tabbed/modal desktop UI | Web browser canvas | MDI Windows interface |

---

## 3. Product Architecture & Technical Subsystems

### 3.1 Technology Stack
- **Frontend Core:** React 19, TypeScript 5.x, Vite, Tailwind CSS v4.
- **Off-Thread Engine:** Web Worker pipeline (`workerBridge.ts`) executing graph algorithms (Dijkstra SPF, Spanning Tree bridge calculations) without blocking UI rendering at 60 FPS.
- **Audio & Haptic Feedback:** Web Audio API sound synthesis (`audioEffects.ts`) for victory fanfares, alarm chimes, packet pings, and cable clicks.
- **Backend & Proxy API:** Node.js 22 Express server (`server.ts`) hosting secure server-side AI endpoints for Gemini 3.8 Flash, rate limiting, and topology sanitization.
- **Test Automation:** Vitest with 10 test suites (79 passing unit, protocol, property-based, and security tests).

### 3.2 Key Functional Modules
```
wirecraft/
├── src/
│   ├── engine/
│   │   ├── cliEngine.ts               # Core parser, token dispatch, mode state machine
│   │   ├── cli/
│   │   │   ├── cliShowCommands.ts     # 'show ip route', 'show interfaces', etc.
│   │   │   ├── cliConfigIfMode.ts     # Interface IP, VLAN, trunking, port-security
│   │   │   ├── cliConfigGlobalMode.ts # Hostname, OSPF, ACLs, static routing
│   │   │   └── multiVendorEngines.ts  # Junos, EOS, VyOS, RouterOS translation
│   │   ├── protocols/                 # BGP, EIGRP, IS-IS, MPLS, VXLAN, SRv6, IPsec
│   │   ├── simulation/
│   │   │   ├── routeLookup.ts         # Longest Prefix Match (LPM) & Admin Distance
│   │   │   ├── forwardPathFinder.ts   # L2/L3 hop-by-hop BFS & Dijkstra traversal
│   │   │   └── serviceSimulators.ts   # DHCP DORA state machine & DNS resolution
│   │   ├── livingNetworkEngine.ts     # Autonomous traffic generator, heatmap & Chaos
│   │   ├── ospfEngine.ts              # Authentic Dijkstra shortest-path-first
│   │   └── stpEngine.ts               # 802.1D / PVST+ Per-VLAN Root Bridge election
│   ├── components/
│   │   ├── Canvas.tsx                 # Infinite zoom/pan network topology canvas
│   │   ├── canvas/
│   │   │   └── CanvasLinksOverlay.tsx # SVG cables, LEDs, heatmaps, animated particles
│   │   ├── DeviceInspector.tsx        # Multi-tab window (CLI, Hardware, Config, Desktop)
│   │   ├── LivingNetworkPanel.tsx     # Autonomous traffic & Chaos Monkey controls
│   │   ├── NocIncidentModal.tsx       # Live production outage tickets + AI TAC
│   │   ├── SpeedrunModal.tsx          # Timed configuration trials & medals
│   │   ├── WhiteboardScanModal.tsx    # Vision OCR diagram upload & pre-flight editor
│   │   ├── TextToTopologyModal.tsx    # Natural language topology generator
│   │   └── SocraticMentorModal.tsx    # Guided CCNA troubleshooting inquiries
│   └── types/
│       └── network.ts                 # Strongly-typed schemas for devices, links, configs
```

---

## 4. Current Feature Matrix

### 4.1 Topology & Hardware Canvas
- **Hardware Palette:** Routers (Cisco 4331, 1941, Juniper vSRX, VyOS, MikroTik), Switches (Catalyst 2960, 3560, 3850, 9300, Nexus 9000, Arista 7050, Juniper EX), Multilayer L3 switches, Firewalls (ASA, Firepower), Wireless (WLC, Lightweight AP, Home Router), Endpoints (PC, Laptop, Server, IP Phone, Printer, IoT Sensor, IoT Gateway), Cloud (WAN, MPLS Cloud).
- **Cabling & Physical Validation:** Auto-cabling, Straight-through, Crossover, Fiber Optic, 10G/40G DAC Twinax, Serial DTE/DCE, Coaxial, Rollover console, USB. Automatic cable type mismatch detection (e.g., PC-to-Router straight vs crossover warning).
- **Physical Chassis View:** Accurate front-panel graphics with real-time port link LEDs, activity pulsing, and physical switch stacking (StackWise ring cabling).

### 4.2 The "Living Network" Autonomous Traffic Engine
- **Autonomous Continuous Traffic:** Generates background web browsing (HTTP 2.5 Mbps), DNS lookups (0.2 Mbps), VoIP RTP streams (5.0 Mbps), 4K video feeds (25.0 Mbps), and ICMP heartbeats.
- **Color-Coded PDU Particles:** Animated packets flow along active wires reflecting their specific protocol colors.
- **Bandwidth Utilization Heatmap:** Dynamic cable color grading:
  - *Healthy Flow (<45% Load):* Glowing emerald wire with throughput pill.
  - *High Load (45%–80% Load):* Amber wire with accelerated flow indicators.
  - *Congested (>80% Saturation):* Pulsing red wire, buffer drops, and loss rate metrics.
- **Chaos Monkey Fault Injection:** Configurable chaos slider (0% to 100%) or manual strike triggering random fiber cuts, MTU mismatches (1400 MTU), interface CRC framing errors, or OSPF routing flaps.

### 4.3 Multi-Vendor CLI Engine
- **Tokenized Command Parser:** Supports command abbreviation (`sh ip int br`), tab-completion, contextual help (`?`), command history (`Up`/`Down` arrows), and pipe filters (`| include`, `| section`, `| begin`).
- **Modes:** User EXEC (`Router>`), Privileged EXEC (`Router#`), Global Config (`Router(config)#`), Interface Config (`Router(config-if)#`), Subinterface Config (`Router(config-subif)#`), Router Config (`Router(config-router)#`), and Line Config (`Router(config-line)#`).
- **Rosetta Stone Multi-Vendor Translation:** Instantly converts active configurations between Cisco IOS, Juniper Junos, Arista EOS, VyOS, and MikroTik RouterOS.

### 4.4 Hands-On Labs, Gamification & Assessment
- **10 Guided CCNA Labs:** Automated scoring and live criteria validation HUD (ARP, VLANs, Router-on-a-Stick, OSPF Single/Multi-Area, ACL Traffic Filtering, DHCP, NAT Overload).
- **CCNA Speedrun Arena:** Timed configuration trials (Gateway Sprint, OSPF Adjacency Rush, VLAN Trunking Blitz) with Gold, Silver, and Bronze medal tiers and personal best tracking.
- **NOC Incident Triage:** Live outage ticket simulator simulating production tickets with multi-stage hints and automated resolution verification.
- **Chaos Battle Mode:** 5-minute timed challenge to find and fix hidden configuration errors under an SLA timer.
- **Chaos Net-Gremlin Widget:** Playful desktop companion that injects random pranks into the network for student reflex practice.

### 4.5 AI Studio Capabilities
- **Text-to-Topology Lab Architect:** Generates fully wired, IP-addressed, and configured topologies from plain English descriptions.
- **Whiteboard-to-Topology Scanner:** Multimodal OCR scans photos of handwritten diagrams or napkin sketches, auto-heals smudged port names, and provides a Pre-Flight interactive calibration view before rendering.
- **TAC Co-Pilot:** Gemini-powered tier-3 network architect grounded in the active canvas topology and running configurations.
- **Socratic Troubleshooting Mentor:** AI tutor that asks diagnostic questions to build network intuition without revealing answers.

---

## 5. Target User Personas & Value Proposition

### 5.1 Persona Profiles
1. **The Certification Seeker (CCNA / CCNP / Network+)**
   - *Needs:* Muscle memory on CLI commands, visual intuition on packet routing, practice labs with instant feedback.
   - *Value Delivered:* Browser-based access anytime, automated grading, speedrun mode for exam timing.
2. **The University Professor / Academy Instructor**
   - *Needs:* Ability to assign homework, ensure students aren't blocked by installation issues, demonstrate live failover in class.
   - *Value Delivered:* Zero lab setup overhead, Living Network visual demonstrations, instant shareable lab files.
3. **The Enterprise Systems Architect / Pre-Sales Engineer**
   - *Needs:* Rapid diagramming and proof-of-concept configuration verification without spinning up heavy cloud VMs.
   - *Value Delivered:* Whiteboard scanner to digitize customer sketches, multi-vendor translation for migration proposals.
4. **The Technical Recruiter / Hiring Manager**
   - *Needs:* Objective, realistic skills assessment for candidate network engineering interviews.
   - *Value Delivered:* Timed troubleshooting scenarios (NOC Triage, Chaos Battle) with objective scoring criteria.

---

## 6. Strategic Growth & Scaling Opportunities

To scale WireCraft from an impressive standalone simulator to an enterprise-grade EdTech and NetDevOps platform, the product analyzer should evaluate the following four growth pillars:

### Pillar 1: Cloud Persistence & User Accounts (Multi-Tenant SaaS)
- **Current State:** State is held in-memory and exported/imported via local `.json` files.
- **Scaling Action:**
  - Introduce User Authentication (Google, GitHub, SSO).
  - Cloud Workspace: Save, version, and tag personal topology portfolios in cloud storage.
  - Public Topology Gallery: Community hub where creators share custom labs, challenge tickets, and architecture templates.

### Pillar 2: Multiplayer & Collaborative NOC (Classroom & Interview Mode)
- **Current State:** Single-user local canvas.
- **Scaling Action:**
  - **Collaborative Canvas (WebRTC / WebSockets):** Live multi-cursor topology editing where student and instructor (or interview candidate and interviewer) can work simultaneously.
  - **Shared Terminal Sessions:** Multiple users can watch or take turns typing in a device CLI console with role-based access control.
  - **Instructor Classroom Dashboard:** Monitor 30+ students' progress bars across lab criteria simultaneously.

### Pillar 3: NetDevOps & Automation Sandbox (Python / Netmiko / RESTCONF)
- **Current State:** Manual CLI entry and GUI interaction.
- **Scaling Action:**
  - **In-Browser Python Editor (Pyodide / WebAssembly):** Allow users to run simulated `netmiko`, `paramiko`, and `requests` scripts against their canvas routers.
  - **RESTCONF / NETCONF Mock Endpoints:** Enable modern network automation certification study (Cisco DevNet Associate / Professional).
  - **Automated CI/CD Linting:** Test topology configs against declarative infrastructure-as-code rubrics.

### Pillar 4: Wireshark & Real PCAP Export
- **Current State:** In-app PDU inspector displaying Layer 2, Layer 3, and Layer 4 packet data.
- **Scaling Action:**
  - Implement a client-side binary `.pcap` encoder (`libpcap` format).
  - Allow users to click *"Download .pcap"* on any simulated ping, OSPF convergence, or DHCP flow to inspect real byte streams in Wireshark.

---

## 7. Monetization & Business Model Recommendations

```
+-------------------------------------------------------------------------------+
|                             WireCraft Product Tiers                           |
+----------------------+--------------------------+-----------------------------+
| Free (Community)     | Pro Tier ($12/mo)        | Enterprise & Academies (SaaS)|
+----------------------+--------------------------+-----------------------------+
| • Core CCNA hardware | • All Enterprise & DC    | • LMS / Canvas / Moodle LTI |
| • 10 Guided Labs     |   Protocols (BGP, MPLS)  | • Centralized Gradebook &   |
| • Standard IOS CLI   | • Unlimited AI Studio    |   automated lab assessment  |
| • Local JSON save    | • Cloud Topology Library | • Real-time Multiplayer NOC |
| • Community Presets  | • PCAP / Wireshark Export| • Custom challenge builder  |
|                      | • Python Automation Sand | • Single Sign-On (SSO)      |
+----------------------+--------------------------+-----------------------------+
```

### 7.1 Monetization Pathways
1. **Direct-to-Learner Subscription (Freemium B2C):** Free access to CCNA essentials. Paid upgrade unlocks advanced protocols (BGP, MPLS, VXLAN/EVPN, SRv6), Python NetDevOps engine, and unlimited AI Architect tokens.
2. **Higher Education & Bootcamps (B2B SaaS):** Sold as a per-seat semester license to computer science and networking departments. Solves the massive IT headache of installing and managing GNS3/Packet Tracer across student laptops.
3. **Enterprise Interviewing & Certification (B2B SaaS):** Pre-hire technical evaluation platform where companies can issue a standardized, timed outage scenario to candidates.

---

## 8. Product Analytics & Growth Metrics (KPI Framework)

The Product Analyzer should measure the following metrics to evaluate product-market fit, retention, and virality:

### 8.1 Key Performance Indicators (KPIs)
- **North Star Metric:** *Completed Lab Sessions per Active User per Week* (reflects genuine educational utility and skill acquisition).
- **Activation Metric:** Percentage of first-time visitors who successfully complete at least one CLI command or run one ICMP ping within 3 minutes of arrival.
- **Engagement Depth:**
  - Average session duration (Target: >18 minutes).
  - Average devices placed per session (Target: >4 devices).
  - Living Network & Chaos Monkey engagement rate (Target: >40% of sessions).
- **Virality & Referral:**
  - Topologies exported and shared.
  - Speedrun medal share cards generated.
- **Retention:** Day 1, Day 7, and Day 30 user retention cohort curves.

---

## 9. Technical Debt, Risks & Mitigation Strategy

| Risk / Bottleneck | Impact | Recommended Mitigation |
| :--- | :--- | :--- |
| **Client Memory with 50+ Devices** | Canvas sluggishness or DOM bloat on huge topologies. | Canvas virtualized rendering: cull off-screen SVG nodes, maintain Web Worker state cache. |
| **Complex Asymmetric Routing Edge Cases** | Simulation could yield false positives on exotic multihomed BGP/OSPF setups. | Expand property-based test suites using `fast-check` to continuously validate routing tables. |
| **API Cost Scaling with High Gemini Usage** | High AI token consumption on Whiteboard OCR and TAC Co-Pilot chats. | Implement client-side token caching, heuristic pre-check fallbacks, and user rate limits per tier. |
| **Browser Compatibility** | Minor rendering variances across Safari / WebKit vs. Chromium. | Standardized SVG filter fallbacks and CSS flex containment tested in CI pipeline. |

---

## 10. Conclusion & Action Items for Product Analyzer

WireCraft possesses a rare combination of **deep technical fidelity** (genuine routing algorithms, full IOS parser, multi-vendor support) and **modern web-first user experience** (zero friction, Living Network traffic heatmaps, AI whiteboard scanner).

### Priority Next Steps:
1. **User Discovery:** Interview 10 CCNA instructors and 15 independent students to validate willingness-to-pay for cloud persistence and automated grading.
2. **Multiplayer Prototype:** Test WebRTC peer-to-peer data channels for low-latency cursor and CLI sharing.
3. **SEO & Growth Loop:** Index public lab templates on search engines (e.g., *"How to configure Router-on-a-Stick online"*), driving organic traffic directly into runnable WireCraft topologies.
