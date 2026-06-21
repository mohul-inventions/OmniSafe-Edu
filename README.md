# 🛡️ OmniSafe Edu

> **AI-Powered Social Engineering Defense & Cyber-Resilience Ecosystem for Campuses**  

---

## 📌 Project Overview
**OmniSafe Edu** addresses a critical vulnerability in educational institutions: the surge of targeted social engineering attacks (fake internships, scholarship scams, and credential harvesting) hitting students. 

Traditional campus security relies on passive compliance training (like annual videos). OmniSafe Edu shifts this paradigm into an **active, real-time AI defense ecosystem** that gamifies threat detection, safely simulates real attacks, and provides university administrations with actionable threat intelligence.

---

## ✨ Key Features

### 1. 🔍 AI Threat Hub (Core Scanner)
*   **Multi-Modal Analysis:** Smooth toggle between a **Text Scanner** and a **URL Reputation Guard**.
*   **Dynamic Results Matrix:** Visually grades risks with conditional UI accenting:
    *   🟢 **Safe:** No indicators found.
    *   🟡 **Suspicious:** Anomalies detected in structure/tone.
    *   🔴 **High Risk:** Verified attack vectors.
*   **One-Click IT Escalation:** High-risk elements reveal an emergency action button that instantly routes simulated incident report data straight to Campus IT Security.

### 📰 2. Live Campus Threat Feed
*   Anonymized, crowdsourced real-time log engine powered by the student body's active scans.
*   Provides instant network-wide visibility into ongoing phishing or fraud campaigns circulating inside the campus.

### 📊 3. Admin Analytics & Compliance Command Center
*   Executive level telemetry tracking **Total Scans**, **Threats Neutered**, and an overall **Campus Safety Score %**.
*   Deep analytics driven by interactive Recharts components (**Bar Charts** for threat distributions and **Pie Charts** for vector volume).
*   **One-Click Compliance Report:** Simulates the generation and download of institutional reports for compliance and leadership review.

### 📥 4. Behavioral Phishing Sandbox & Gamification
*   An immersive, isolated simulation engine styled like a standard student email client.
*   Contains 3 highly realistic, hardcoded student-targeted attack scenarios (Fake Stipends, MAC blacklisting alerts, and Advance-fee Internships).
*   **Consequence Enforcement:** Interacting with malicious CTAs triggers a high-impact red glassmorphic modal mapping out exact missed flags.
*   **Cyber Sentinel Leaderboard:** Drives student engagement via a gamified daily quest checklist and streak system tracking top student defenders.

### 🕵️ 5. Dark Web Credential Guard
*   An intuitive utility letting users safely check their university `.edu` addresses against deep web data dumps and breach repositories.
*   Provides proactive mitigation steps upon discovering exposed authorization logs.

### 🤖 Floating Feature: OmniBot AI Mentor
*   A global, persistent virtual mentor overlay equipped with context assistance to answer direct student queries regarding phishing mechanisms and personal digital hygiene.

---

## 🚀 Tech Stack

*   **Frontend:** React, Vite, TypeScript, Tailwind CSS v4, Lucide React (Icons)
*   **Backend:** Node.js, Express.js
*   **Database:** MongoDB via Mongoose ODM
*   **Data Visualization:** Recharts

---

## 📂 Project Architecture

```text
OmniSafe-Edu/
├── backend/
│   ├── server.js            # Express server & API endpoints
│   ├── package.json         # Backend dependencies
│   └── .env                 # Database & environment keys
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   └── Dashboard.tsx # Main dark-cyber portal interface
    │   ├── App.tsx          # App routing
    │   ├── main.tsx         # App bootstrap
    │   └── index.css        # Tailwind directives
    ├── package.json         # Frontend dependencies
    └── vite.config.ts       # Build and plugin configurations

# 1. Setup Backend environment and install modules
cd backend && npm install && echo "MONGODB_URI=mongodb://localhost:27017/omnisafe\nPORT=5000" > .env && cd .. && \
# 2. Setup Frontend and install modules
cd frontend && npm install && cd .. && \
# 3. Clean completion message
echo -e "\n\n🚀 INITIALIZATION COMPLETE! \n\nTo launch your application, run these in your two separate split terminal panels:\n\n👉 In Left Terminal (Frontend):\n   cd frontend && npm run dev\n\n👉 In Right Terminal (Backend):\n   cd backend && node server.js\n"
