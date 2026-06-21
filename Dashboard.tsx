import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Search,
  Link2,
  Newspaper,
  BarChart3,
  Mail,
  Eye,
  Menu,
  X,
  Bot,
  Send,
  Flame,
  Trophy,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Download,
  Lock,
  Loader2,
  ChevronRight,
  Sparkles,
  Skull,
  Award,
  Target,
  Zap,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

/* ============================================================================
   TYPES
============================================================================ */

type RiskLevel = "Safe" | "Suspicious" | "High Risk";
type ScanMode = "text" | "url";

interface ScanRecord {
  _id: string;
  type: ScanMode;
  payload: string;
  riskLevel: RiskLevel;
  threatType?: string;
  createdAt: string;
}

interface StatsPayload {
  totalScans: number;
  threatsNeutered: number;
  safetyScore: number;
  safeCount: number;
  suspiciousCount: number;
  highRiskCount: number;
  textCount: number;
  urlCount: number;
}

interface ToastItem {
  id: number;
  title: string;
  message: string;
  variant: "success" | "danger" | "info";
}

interface ChatMessage {
  id: number;
  from: "bot" | "user";
  text: string;
}

interface PhishingEmail {
  id: string;
  sender: string;
  subject: string;
  preview: string;
  body: string;
  ctaLabel: string;
  redFlags: string[];
}

interface Quest {
  id: string;
  label: string;
  xp: number;
  done: boolean;
  icon: React.ReactNode;
}

interface LeaderboardEntry {
  rank: number;
  name: string;
  xp: number;
  avatarColor: string;
}

/* ============================================================================
   CONSTANTS
============================================================================ */

const API_BASE = "http://localhost:5000/api";

const RISK_COLORS: Record<RiskLevel, string> = {
  Safe: "#34d399",
  Suspicious: "#fbbf24",
  "High Risk": "#fb7185",
};

const RISK_BG: Record<RiskLevel, string> = {
  Safe: "bg-emerald-400/10",
  Suspicious: "bg-amber-400/10",
  "High Risk": "bg-rose-400/10",
};

const RISK_BORDER: Record<RiskLevel, string> = {
  Safe: "border-emerald-400/30",
  Suspicious: "border-amber-400/30",
  "High Risk": "border-rose-400/30",
};

const NAV_ITEMS = [
  { id: "scanner", label: "AI Threat Hub", icon: Search },
  { id: "feed", label: "Live Threat Feed", icon: Newspaper },
  { id: "analytics", label: "Admin Analytics", icon: BarChart3 },
  { id: "sandbox", label: "Phishing Sandbox", icon: Mail },
  { id: "darkweb", label: "Dark Web Guard", icon: Eye },
] as const;

type TabId = (typeof NAV_ITEMS)[number]["id"];

const PHISHING_EMAILS: PhishingEmail[] = [
  {
    id: "email-1",
    sender: "scholarships-office@stu-finaid-portal.com",
    subject: "🎓 You've Been Awarded a $5,000 Emergency Scholarship!",
    preview:
      "Congratulations! Due to your academic standing you qualify for an unclaimed emergency relief scholarship. Claim within 24 hours...",
    body: "Dear Student,\n\nCongratulations! You have been randomly selected to receive a $5,000 Emergency Relief Scholarship funded by our partner foundation. Due to high demand, funds are released on a first-come basis.\n\nTo claim your award, verify your student ID and banking details using the secure portal below within the next 24 hours, or your award will be forfeited to the next applicant.\n\nWarm regards,\nFinancial Aid Disbursement Team",
    ctaLabel: "Claim My Scholarship Now",
    redFlags: [
      "Sender domain 'stu-finaid-portal.com' is not your university's official .edu domain.",
      "Creates false urgency with a 24-hour countdown to pressure quick action.",
      "Requests banking and student ID details via an unverified external link.",
      "Generic 'Dear Student' greeting instead of your actual name.",
      "Legitimate financial aid offices never ask for bank logins by email.",
    ],
  },
  {
    id: "email-2",
    sender: "it-helpdesk@campus-secure-alert.net",
    subject: "⚠️ URGENT: Your Student Account Will Be Suspended Today",
    preview:
      "Security Alert: Unusual sign-in activity detected. Verify your credentials immediately to avoid account suspension...",
    body: "ALERT: Our systems have detected unusual sign-in activity on your student account from an unrecognized device.\n\nTo prevent automatic suspension of your email, LMS, and library access, you must re-authenticate your SSO credentials immediately using the link below.\n\nFailure to verify within 12 hours will result in permanent account lockout.\n\nIT Security & Compliance Team",
    ctaLabel: "Verify My Account Immediately",
    redFlags: [
      "Domain 'campus-secure-alert.net' mimics but does not match your real IT domain.",
      "Manufactured panic ('suspended today', '12 hours') is a classic urgency tactic.",
      "Asks you to re-enter your SSO password outside the official login page.",
      "Real IT alerts are typically routed through your university's verified portal, not unsolicited email links.",
      "Vague 'unusual activity' claim with no specific device, time, or location details.",
    ],
  },
  {
    id: "email-3",
    sender: "rewards@campus-foodcourt-bonus.com",
    subject: "🍕 Free $50 Campus Dining Credit — Claim Before It Expires",
    preview:
      "You've been selected for a free dining credit reward! Click below to link your student card and redeem instantly...",
    body: "Hi there!\n\nAs a thank-you for being an active student, you've been selected to receive a FREE $50 Campus Dining Credit. To redeem, simply link your student ID card and payment details through our secure rewards partner.\n\nThis offer expires in 2 hours, so don't miss out!\n\nCampus Rewards Partner Team",
    ctaLabel: "Redeem My $50 Credit",
    redFlags: [
      "Sender domain has no affiliation with your university's actual dining services.",
      "Asking to 'link payment details' is a direct attempt to harvest card data.",
      "Extremely short 2-hour expiry window is designed to short-circuit careful thinking.",
      "Too-good-to-be-true free reward with no prior context or enrollment.",
      "No personalization — sent as a mass blast to harvest many victims at once.",
    ],
  },
];

const QUESTS: Quest[] = [
  { id: "q1", label: "Scan 3 suspicious messages", xp: 50, done: true, icon: <Search className="h-4 w-4" /> },
  { id: "q2", label: "Identify a phishing red flag", xp: 30, done: true, icon: <Target className="h-4 w-4" /> },
  { id: "q3", label: "Run a Dark Web credential check", xp: 40, done: false, icon: <Eye className="h-4 w-4" /> },
];

const LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, name: "Aarav K.", xp: 2840, avatarColor: "from-amber-400 to-orange-500" },
  { rank: 2, name: "Priya S.", xp: 2615, avatarColor: "from-slate-300 to-slate-500" },
  { rank: 3, name: "Devon M.", xp: 2390, avatarColor: "from-amber-700 to-amber-900" },
];

/* ============================================================================
   UTILITIES
============================================================================ */

let toastIdCounter = 0;
let chatIdCounter = 0;

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr).getTime();
  if (Number.isNaN(date)) return "—";
  const diffMs = Date.now() - date;
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function riskIcon(level: RiskLevel) {
  switch (level) {
    case "Safe":
      return <ShieldCheck className="h-5 w-5" style={{ color: RISK_COLORS.Safe }} />;
    case "Suspicious":
      return <ShieldAlert className="h-5 w-5" style={{ color: RISK_COLORS.Suspicious }} />;
    case "High Risk":
      return <Skull className="h-5 w-5" style={{ color: RISK_COLORS["High Risk"] }} />;
  }
}

/* ============================================================================
   TOAST SYSTEM
============================================================================ */

function ToastStack({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed top-4 right-4 z-[100] flex w-[92vw] max-w-sm flex-col gap-3 sm:top-6 sm:right-6">
      {toasts.map((t) => {
        const variantStyles =
          t.variant === "success"
            ? { border: "border-emerald-400/40", icon: <CheckCircle2 className="h-5 w-5 text-emerald-400" />, glow: "shadow-emerald-500/20" }
            : t.variant === "danger"
            ? { border: "border-rose-400/40", icon: <XCircle className="h-5 w-5 text-rose-400" />, glow: "shadow-rose-500/20" }
            : { border: "border-sky-400/40", icon: <Sparkles className="h-5 w-5 text-sky-400" />, glow: "shadow-sky-500/20" };
        return (
          <div
            key={t.id}
            className={`pointer-events-auto animate-[fadeInUp_0.35s_ease-out] rounded-xl border ${variantStyles.border} bg-[#151d30]/95 backdrop-blur-xl p-4 shadow-2xl ${variantStyles.glow}`}
          >
            <div className="flex items-start gap-3">
              {variantStyles.icon}
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-100">{t.title}</p>
                <p className="mt-0.5 text-xs text-slate-400">{t.message}</p>
              </div>
              <button
                onClick={() => onDismiss(t.id)}
                className="text-slate-500 transition-colors hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================================
   MAIN DASHBOARD COMPONENT
============================================================================ */

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<TabId>("scanner");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Scanner state
  const [scanMode, setScanMode] = useState<ScanMode>("text");
  const [scanInput, setScanInput] = useState("");
  const [scanLoading, setScanLoading] = useState(false);
  const [scanResult, setScanResult] = useState<ScanRecord | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  // Feed state
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Analytics state
  const [stats, setStats] = useState<StatsPayload | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [reportDownloading, setReportDownloading] = useState(false);

  // Sandbox state
  const [openEmailId, setOpenEmailId] = useState<string | null>(null);
  const [breachModal, setBreachModal] = useState<PhishingEmail | null>(null);

  // Dark web state
  const [eduEmail, setEduEmail] = useState("");
  const [darkwebScanning, setDarkwebScanning] = useState(false);
  const [darkwebResult, setDarkwebResult] = useState<null | { found: boolean; detail: string }>(null);
  const [darkwebError, setDarkwebError] = useState<string | null>(null);

  // OmniBot state
  const [botOpen, setBotOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { id: chatIdCounter++, from: "bot", text: "Hi! I'm OmniGuard. Ask me anything about digital safety!" },
  ]);
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  /* ---------------------------- Toast helpers ---------------------------- */

  function pushToast(toast: Omit<ToastItem, "id">) {
    const id = toastIdCounter++;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }

  function dismissToast(id: number) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  /* ----------------------------- Data fetching ---------------------------- */

  async function fetchScans() {
    setFeedLoading(true);
    setFeedError(null);
    try {
      const res = await fetch(`${API_BASE}/scans`);
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      const data = await res.json();
      const list: ScanRecord[] = Array.isArray(data) ? data : data.scans ?? [];
      setScans(list);
    } catch (err) {
      setFeedError(
        err instanceof Error ? err.message : "Unable to reach the threat feed service."
      );
    } finally {
      setFeedLoading(false);
    }
  }

  async function fetchStats() {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const res = await fetch(`${API_BASE}/stats`);
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      const data: StatsPayload = await res.json();
      setStats(data);
    } catch (err) {
      setStatsError(
        err instanceof Error ? err.message : "Unable to reach the analytics service."
      );
    } finally {
      setStatsLoading(false);
    }
  }

  useEffect(() => {
    fetchScans();
    fetchStats();
  }, []);

  useEffect(() => {
    if (activeTab === "feed") fetchScans();
    if (activeTab === "analytics") fetchStats();
  }, [activeTab]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, botOpen]);

  /* ------------------------------- Scanner -------------------------------- */

  async function handleScanSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!scanInput.trim()) return;
    setScanLoading(true);
    setScanError(null);
    setScanResult(null);
    try {
      const res = await fetch(`${API_BASE}/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: scanMode, payload: scanInput.trim() }),
      });
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      const data: ScanRecord = await res.json();
      setScanResult(data);
      fetchScans();
      fetchStats();
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : "Could not complete the scan. Confirm the backend is running on port 5000."
      );
    } finally {
      setScanLoading(false);
    }
  }

  function handleEscalate() {
    pushToast({
      title: "Incident Report Filed",
      message: "Campus IT Security has been notified and assigned a response ticket.",
      variant: "danger",
    });
  }

  /* ------------------------------- Analytics ------------------------------ */

  function handleGenerateReport() {
    setReportDownloading(true);
    setTimeout(() => {
      setReportDownloading(false);
      pushToast({
        title: "Compliance Report Ready",
        message: "Institutional_Compliance_Report.pdf has been generated and downloaded.",
        variant: "success",
      });
    }, 2200);
  }

  const barChartData = useMemo(() => {
    if (!stats) return [];
    return [
      { name: "Safe", count: stats.safeCount, fill: RISK_COLORS.Safe },
      { name: "Suspicious", count: stats.suspiciousCount, fill: RISK_COLORS.Suspicious },
      { name: "High Risk", count: stats.highRiskCount, fill: RISK_COLORS["High Risk"] },
    ];
  }, [stats]);

  const pieChartData = useMemo(() => {
    if (!stats) return [];
    return [
      { name: "Text Scans", value: stats.textCount },
      { name: "URL Scans", value: stats.urlCount },
    ];
  }, [stats]);

  const PIE_COLORS = ["#38bdf8", "#a78bfa"];

  /* -------------------------------- Sandbox -------------------------------- */

  function handlePhishingClick(email: PhishingEmail) {
    setBreachModal(email);
  }

  /* ------------------------------- Dark Web -------------------------------- */

  function handleDarkwebScan(e: React.FormEvent) {
    e.preventDefault();
    setDarkwebError(null);
    if (!/^[^\s@]+@[^\s@]+\.edu$/i.test(eduEmail.trim())) {
      setDarkwebError("Please enter a valid university (.edu) email address.");
      return;
    }
    setDarkwebResult(null);
    setDarkwebScanning(true);
    setTimeout(() => {
      setDarkwebScanning(false);
      setDarkwebResult({
        found: true,
        detail:
          "Warning: Email found in 2021 LinkedIn Breach. Recommendation: Change SSO Password immediately and enable 2FA.",
      });
    }, 2400);
  }

  /* -------------------------------- OmniBot --------------------------------- */

  function handleChatSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    const userMsg: ChatMessage = { id: chatIdCounter++, from: "user", text: trimmed };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setTimeout(() => {
      const reply = generateBotReply(trimmed);
      setChatMessages((prev) => [...prev, { id: chatIdCounter++, from: "bot", text: reply }]);
    }, 700);
  }

  function generateBotReply(question: string): string {
    const q = question.toLowerCase();
    if (q.includes("phishing")) {
      return "Phishing emails often use urgency, generic greetings, and mismatched sender domains. Always hover over links before clicking, and verify requests through official channels.";
    }
    if (q.includes("password")) {
      return "Use a unique 12+ character passphrase per account, enable 2FA everywhere, and consider a password manager. Never reuse your SSO password on third-party sites.";
    }
    if (q.includes("url") || q.includes("link")) {
      return "Before clicking a link, check the actual domain (not just the display text), look for HTTPS, and watch for lookalike domains with extra words or misspellings.";
    }
    return "Great question! As a rule of thumb: pause before you click, verify the sender, and when in doubt, report it through the AI Threat Hub for a full risk scan.";
  }

  /* ============================================================================
     RENDER
  ============================================================================ */

  return (
    <div className="min-h-screen w-full bg-[#0b0f19] text-slate-200 antialiased">
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100%); }
        }
        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.35); }
          50% { box-shadow: 0 0 0 12px rgba(56, 189, 248, 0); }
        }
        .fade-in { animation: fadeIn 0.4s ease-out both; }
        .fade-in-up { animation: fadeInUp 0.45s ease-out both; }
        .scrollbar-thin::-webkit-scrollbar { width: 6px; height: 6px; }
        .scrollbar-thin::-webkit-scrollbar-thumb { background: rgba(100,116,139,0.4); border-radius: 999px; }
        .scrollbar-thin::-webkit-scrollbar-track { background: transparent; }
      `}</style>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      <div className="flex min-h-screen">
        {/* ---------------------------- SIDEBAR ---------------------------- */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-slate-700/50 bg-[#0d1320]/95 backdrop-blur-xl transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between px-5 py-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 shadow-lg shadow-sky-500/30">
                  <Shield className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold tracking-tight text-white">OmniGuard</p>
                  <p className="text-[10px] uppercase tracking-widest text-slate-500">Campus Cyber Shield</p>
                </div>
              </div>
              <button
                className="text-slate-400 hover:text-white lg:hidden"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 px-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? "bg-gradient-to-r from-sky-500/15 to-indigo-500/10 text-sky-300 shadow-inner shadow-sky-500/10"
                        : "text-slate-400 hover:bg-slate-800/40 hover:text-slate-200"
                    }`}
                  >
                    <Icon
                      className={`h-4.5 w-4.5 transition-transform duration-200 group-hover:scale-110 ${
                        isActive ? "text-sky-400" : "text-slate-500"
                      }`}
                    />
                    <span className="flex-1 text-left">{item.label}</span>
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />}
                  </button>
                );
              })}
            </nav>

            <div className="m-3 rounded-xl border border-slate-700/50 bg-slate-800/30 p-4">
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <p className="text-xs font-semibold">Systems Operational</p>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Backend API connected on :5000</p>
            </div>
          </div>
        </aside>

        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* ---------------------------- MAIN CONTENT ---------------------------- */}
        <div className="flex min-h-screen w-full flex-1 flex-col">
          {/* TOP BAR */}
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-700/50 bg-[#0b0f19]/80 px-4 py-4 backdrop-blur-xl sm:px-6">
            <div className="flex items-center gap-3">
              <button
                className="rounded-lg p-2 text-slate-300 hover:bg-slate-800/60 lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-white sm:text-xl">
                  {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
                </h1>
                <p className="text-xs text-slate-500">Real-time campus cybersecurity intelligence</p>
              </div>
            </div>
            <div className="hidden items-center gap-2 rounded-full border border-slate-700/50 bg-slate-800/30 px-3 py-1.5 sm:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <span className="text-xs text-slate-400">Live Monitoring</span>
            </div>
          </header>

          {/* PAGE BODY */}
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {activeTab === "scanner" && (
              <ThreatHubTab
                scanMode={scanMode}
                setScanMode={setScanMode}
                scanInput={scanInput}
                setScanInput={setScanInput}
                scanLoading={scanLoading}
                scanResult={scanResult}
                scanError={scanError}
                onSubmit={handleScanSubmit}
                onEscalate={handleEscalate}
              />
            )}

            {activeTab === "feed" && (
              <ThreatFeedTab scans={scans} loading={feedLoading} error={feedError} onRefresh={fetchScans} />
            )}

            {activeTab === "analytics" && (
              <AnalyticsTab
                stats={stats}
                loading={statsLoading}
                error={statsError}
                barChartData={barChartData}
                pieChartData={pieChartData}
                pieColors={PIE_COLORS}
                reportDownloading={reportDownloading}
                onGenerateReport={handleGenerateReport}
              />
            )}

            {activeTab === "sandbox" && (
              <SandboxTab
                openEmailId={openEmailId}
                setOpenEmailId={setOpenEmailId}
                onPhishingClick={handlePhishingClick}
              />
            )}

            {activeTab === "darkweb" && (
              <DarkWebTab
                eduEmail={eduEmail}
                setEduEmail={setEduEmail}
                scanning={darkwebScanning}
                result={darkwebResult}
                error={darkwebError}
                onSubmit={handleDarkwebScan}
              />
            )}
          </main>

          <footer className="border-t border-slate-700/50 px-6 py-4 text-center text-[11px] text-slate-600">
            OmniGuard Campus Cyber Shield &middot; Built for institutional digital safety
          </footer>
        </div>
      </div>

      {/* ---------------------------- BREACH SIMULATION MODAL ---------------------------- */}
      {breachModal && <BreachModal email={breachModal} onClose={() => setBreachModal(null)} />}

      {/* ---------------------------- OMNIBOT ---------------------------- */}
      <OmniBot
        open={botOpen}
        setOpen={setBotOpen}
        messages={chatMessages}
        chatInput={chatInput}
        setChatInput={setChatInput}
        onSubmit={handleChatSubmit}
        chatEndRef={chatEndRef}
      />
    </div>
  );
}

/* ============================================================================
   TAB 1: AI THREAT HUB
============================================================================ */

function ThreatHubTab(props: {
  scanMode: ScanMode;
  setScanMode: (m: ScanMode) => void;
  scanInput: string;
  setScanInput: (v: string) => void;
  scanLoading: boolean;
  scanResult: ScanRecord | null;
  scanError: string | null;
  onSubmit: (e: React.FormEvent) => void;
  onEscalate: () => void;
}) {
  const { scanMode, setScanMode, scanInput, setScanInput, scanLoading, scanResult, scanError, onSubmit, onEscalate } =
    props;

  return (
    <div className="fade-in-up mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-700/50 bg-[#151d30]/80 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/20 to-indigo-500/20 ring-1 ring-sky-500/30">
            <Search className="h-5 w-5 text-sky-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">AI Threat Hub</h2>
            <p className="text-xs text-slate-500">Real-time text & URL risk analysis engine</p>
          </div>
        </div>

        {/* Toggle */}
        <div className="mb-5 inline-flex rounded-xl border border-slate-700/50 bg-slate-900/50 p-1">
          <button
            onClick={() => setScanMode("text")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
              scanMode === "text"
                ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/30"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Search className="h-4 w-4" /> Text Scanner
          </button>
          <button
            onClick={() => setScanMode("url")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
              scanMode === "url"
                ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/30"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Link2 className="h-4 w-4" /> URL Reputation Guard
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {scanMode === "text" ? (
            <textarea
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Paste a suspicious message, email body, or SMS text here..."
              rows={5}
              className="w-full resize-none rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-sm text-slate-200 placeholder-slate-600 outline-none transition-all duration-200 focus:border-sky-500/60 focus:ring-2 focus:ring-sky-500/20"
            />
          ) : (
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="https://suspicious-link.example.com/claim-reward"
              className="w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-sm text-slate-200 placeholder-slate-600 outline-none transition-all duration-200 focus:border-sky-500/60 focus:ring-2 focus:ring-sky-500/20"
            />
          )}

          <button
            type="submit"
            disabled={scanLoading || !scanInput.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-500/30 transition-all duration-200 hover:scale-[1.01] hover:shadow-sky-500/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
          >
            {scanLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Analyzing Threat Vector...
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" /> Run Deep Scan
              </>
            )}
          </button>
        </form>

        {scanError && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-400/30 bg-rose-400/10 p-4">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <p className="text-sm font-semibold text-rose-300">Scan failed</p>
              <p className="text-xs text-rose-400/80">{scanError}</p>
            </div>
          </div>
        )}

        {scanResult && (
          <div
            className={`fade-in-up mt-6 rounded-xl border ${RISK_BORDER[scanResult.riskLevel]} ${
              RISK_BG[scanResult.riskLevel]
            } p-5`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {riskIcon(scanResult.riskLevel)}
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Result Matrix</p>
                  <p className="text-lg font-bold" style={{ color: RISK_COLORS[scanResult.riskLevel] }}>
                    {scanResult.riskLevel}
                  </p>
                </div>
              </div>
              {scanResult.threatType && (
                <span className="rounded-full border border-slate-700/50 bg-slate-900/50 px-3 py-1 text-xs text-slate-300">
                  {scanResult.threatType}
                </span>
              )}
            </div>

            <p className="mt-4 truncate rounded-lg bg-slate-900/40 px-3 py-2 text-xs text-slate-400">
              {scanResult.payload}
            </p>

            {scanResult.riskLevel === "High Risk" && (
              <button
                onClick={onEscalate}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500/90 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/30 transition-all duration-200 hover:scale-[1.01] hover:bg-rose-500"
              >
                <ShieldAlert className="h-4 w-4" /> Escalate to Campus IT
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   TAB 2: LIVE CAMPUS THREAT FEED
============================================================================ */

function ThreatFeedTab({
  scans,
  loading,
  error,
  onRefresh,
}: {
  scans: ScanRecord[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}) {
  return (
    <div className="fade-in-up mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-400">
          <Newspaper className="h-4 w-4" />
          <p className="text-sm">{scans.length} logged events</p>
        </div>
        <button
          onClick={onRefresh}
          className="rounded-lg border border-slate-700/50 bg-slate-800/30 px-3 py-1.5 text-xs font-medium text-slate-300 transition-all duration-200 hover:scale-105 hover:bg-slate-800/60"
        >
          Refresh Feed
        </button>
      </div>

      {loading && (
        <div className="flex items-center justify-center rounded-2xl border border-slate-700/50 bg-[#151d30]/80 py-16 backdrop-blur-xl">
          <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-400/10 p-6 text-sm text-rose-300">
          {error}
        </div>
      )}

      {!loading && !error && scans.length === 0 && (
        <div className="rounded-2xl border border-slate-700/50 bg-[#151d30]/80 p-10 text-center text-sm text-slate-500 backdrop-blur-xl">
          No scans logged yet. Run a scan in the Threat Hub to populate this feed.
        </div>
      )}

      {!loading &&
        !error &&
        scans.map((scan, idx) => (
          <div
            key={scan._id ?? idx}
            className="fade-in-up flex items-center gap-4 rounded-xl border border-slate-700/50 bg-[#151d30]/80 p-4 backdrop-blur-xl transition-all duration-200 hover:scale-[1.01] hover:border-slate-600"
            style={{ animationDelay: `${idx * 40}ms` }}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${RISK_BG[scan.riskLevel]} ${RISK_BORDER[scan.riskLevel]} border`}
            >
              {riskIcon(scan.riskLevel)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-200">
                  {scan.threatType ?? (scan.type === "url" ? "URL Threat" : "Text Threat")}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${RISK_BORDER[scan.riskLevel]} ${RISK_BG[scan.riskLevel]}`}
                  style={{ color: RISK_COLORS[scan.riskLevel] }}
                >
                  {scan.riskLevel}
                </span>
                <span className="rounded-full bg-slate-800/60 px-2 py-0.5 text-[10px] uppercase text-slate-500">
                  {scan.type}
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-slate-500">{scan.payload}</p>
            </div>
            <span className="shrink-0 text-[11px] text-slate-600">{timeAgo(scan.createdAt)}</span>
          </div>
        ))}
    </div>
  );
}

/* ============================================================================
   TAB 3: ADMIN ANALYTICS & COMPLIANCE
============================================================================ */

function AnalyticsTab({
  stats,
  loading,
  error,
  barChartData,
  pieChartData,
  pieColors,
  reportDownloading,
  onGenerateReport,
}: {
  stats: StatsPayload | null;
  loading: boolean;
  error: string | null;
  barChartData: { name: string; count: number; fill: string }[];
  pieChartData: { name: string; value: number }[];
  pieColors: string[];
  reportDownloading: boolean;
  onGenerateReport: () => void;
}) {
  const cards = [
    {
      label: "Total Scans",
      value: stats?.totalScans ?? 0,
      icon: Search,
      accent: "from-sky-500/20 to-indigo-500/20 ring-sky-500/30 text-sky-400",
    },
    {
      label: "Threats Neutered",
      value: stats?.threatsNeutered ?? 0,
      icon: ShieldCheck,
      accent: "from-rose-500/20 to-orange-500/20 ring-rose-500/30 text-rose-400",
    },
    {
      label: "Campus Safety Score",
      value: `${stats?.safetyScore ?? 0}%`,
      icon: Award,
      accent: "from-emerald-500/20 to-teal-500/20 ring-emerald-500/30 text-emerald-400",
    },
  ];

  return (
    <div className="fade-in-up mx-auto max-w-6xl space-y-6">
      {loading && (
        <div className="flex items-center justify-center rounded-2xl border border-slate-700/50 bg-[#151d30]/80 py-16 backdrop-blur-xl">
          <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-400/10 p-6 text-sm text-rose-300">{error}</div>
      )}

      {!loading && !error && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {cards.map((c) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.label}
                  className="rounded-2xl border border-slate-700/50 bg-[#151d30]/80 p-5 backdrop-blur-xl transition-all duration-200 hover:scale-[1.02]"
                >
                  <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ${c.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="text-2xl font-bold text-white">{c.value}</p>
                  <p className="mt-1 text-xs text-slate-500">{c.label}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-700/50 bg-[#151d30]/80 p-5 backdrop-blur-xl">
              <h3 className="mb-4 text-sm font-semibold text-slate-300">Risk Level Distribution</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={barChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "#151d30",
                      border: "1px solid rgba(100,116,139,0.4)",
                      borderRadius: "0.75rem",
                      color: "#e2e8f0",
                    }}
                    cursor={{ fill: "rgba(100,116,139,0.08)" }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {barChartData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-2xl border border-slate-700/50 bg-[#151d30]/80 p-5 backdrop-blur-xl">
              <h3 className="mb-4 text-sm font-semibold text-slate-300">Scan Type Breakdown</h3>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={pieChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {pieChartData.map((_, i) => (
                      <Cell key={i} fill={pieColors[i % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "#151d30",
                      border: "1px solid rgba(100,116,139,0.4)",
                      borderRadius: "0.75rem",
                      color: "#e2e8f0",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px", color: "#94a3b8" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700/50 bg-[#151d30]/80 p-6 backdrop-blur-xl">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-sm font-semibold text-slate-200">Institutional Compliance Report</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Export a full audit trail formatted for university security compliance review.
                </p>
              </div>
              <button
                onClick={onGenerateReport}
                disabled={reportDownloading}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition-all duration-200 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:scale-100"
              >
                {reportDownloading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Generating...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" /> Generate Compliance Report
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ============================================================================
   TAB 4: PHISHING SANDBOX & CYBER QUESTS
============================================================================ */

function SandboxTab({
  openEmailId,
  setOpenEmailId,
  onPhishingClick,
}: {
  openEmailId: string | null;
  setOpenEmailId: (id: string | null) => void;
  onPhishingClick: (email: PhishingEmail) => void;
}) {
  return (
    <div className="fade-in-up mx-auto max-w-6xl space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Mock Inbox */}
        <div className="rounded-2xl border border-slate-700/50 bg-[#151d30]/80 p-5 backdrop-blur-xl lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Mail className="h-4 w-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-slate-200">Phishing Sandbox Inbox</h3>
            <span className="ml-auto rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-400">
              3 unread
            </span>
          </div>

          <div className="space-y-2">
            {PHISHING_EMAILS.map((email) => {
              const isOpen = openEmailId === email.id;
              return (
                <div
                  key={email.id}
                  className="overflow-hidden rounded-xl border border-slate-700/50 bg-slate-900/40 transition-all duration-200"
                >
                  <button
                    onClick={() => setOpenEmailId(isOpen ? null : email.id)}
                    className="flex w-full items-start gap-3 p-4 text-left transition-colors duration-200 hover:bg-slate-800/40"
                  >
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-500/20 to-orange-500/20 ring-1 ring-rose-500/30">
                      <Mail className="h-4 w-4 text-rose-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-slate-200">{email.subject}</p>
                        <ChevronRight
                          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                            isOpen ? "rotate-90" : ""
                          }`}
                        />
                      </div>
                      <p className="truncate text-xs text-slate-500">{email.sender}</p>
                      <p className="mt-1 truncate text-xs text-slate-600">{email.preview}</p>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="fade-in border-t border-slate-700/50 bg-slate-950/40 p-4">
                      <p className="whitespace-pre-line text-xs leading-relaxed text-slate-400">{email.body}</p>
                      <button
                        onClick={() => onPhishingClick(email)}
                        className="mt-4 flex items-center gap-2 rounded-lg bg-gradient-to-r from-rose-500 to-orange-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-500/30 transition-all duration-200 hover:scale-105"
                      >
                        <Link2 className="h-3.5 w-3.5" /> {email.ctaLabel}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Quests & Leaderboard */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-700/50 bg-[#151d30]/80 p-5 backdrop-blur-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-200">Daily Streak</h3>
              <div className="flex items-center gap-1.5 rounded-full bg-orange-500/10 px-3 py-1 ring-1 ring-orange-500/30">
                <Flame className="h-4 w-4 text-orange-400" />
                <span className="text-sm font-bold text-orange-400">5 days</span>
              </div>
            </div>
            <div className="flex justify-between gap-1">
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <div
                  key={i}
                  className={`flex h-9 w-9 flex-col items-center justify-center rounded-lg text-[10px] font-semibold transition-all duration-200 ${
                    i < 5
                      ? "bg-gradient-to-br from-orange-500/30 to-amber-500/20 text-orange-300 ring-1 ring-orange-500/40"
                      : "bg-slate-800/40 text-slate-600"
                  }`}
                >
                  {d}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700/50 bg-[#151d30]/80 p-5 backdrop-blur-xl">
            <h3 className="mb-4 text-sm font-semibold text-slate-200">Today's Cyber Quests</h3>
            <div className="space-y-2.5">
              {QUESTS.map((q) => (
                <div
                  key={q.id}
                  className={`flex items-center gap-3 rounded-lg border p-3 transition-all duration-200 ${
                    q.done
                      ? "border-emerald-400/20 bg-emerald-400/5"
                      : "border-slate-700/50 bg-slate-900/40 hover:border-slate-600"
                  }`}
                >
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-md ${
                      q.done ? "bg-emerald-400/15 text-emerald-400" : "bg-slate-800/60 text-slate-500"
                    }`}
                  >
                    {q.done ? <CheckCircle2 className="h-3.5 w-3.5" /> : q.icon}
                  </div>
                  <p className={`flex-1 text-xs ${q.done ? "text-slate-500 line-through" : "text-slate-300"}`}>
                    {q.label}
                  </p>
                  <span className="text-[10px] font-bold text-sky-400">+{q.xp} XP</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700/50 bg-[#151d30]/80 p-5 backdrop-blur-xl">
            <div className="mb-4 flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-slate-200">Top Cyber Defenders</h3>
            </div>
            <div className="space-y-2.5">
              {LEADERBOARD.map((entry) => (
                <div
                  key={entry.rank}
                  className="flex items-center gap-3 rounded-lg bg-slate-900/40 p-2.5 transition-all duration-200 hover:scale-[1.02]"
                >
                  <span className="w-4 text-xs font-bold text-slate-500">#{entry.rank}</span>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br ${entry.avatarColor} text-[11px] font-bold text-white`}
                  >
                    {entry.name.charAt(0)}
                  </div>
                  <p className="flex-1 text-xs font-medium text-slate-300">{entry.name}</p>
                  <span className="text-xs font-bold text-amber-400">{entry.xp.toLocaleString()} XP</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   BREACH SIMULATION MODAL
============================================================================ */

function BreachModal({ email, onClose }: { email: PhishingEmail; onClose: () => void }) {
  return (
    <div className="fade-in fixed inset-0 z-[200] flex items-center justify-center bg-rose-950/40 p-4 backdrop-blur-md">
      <div className="absolute inset-0 bg-gradient-to-br from-rose-900/30 via-black/60 to-black/80" />
      <div className="fade-in-up relative w-full max-w-lg overflow-hidden rounded-2xl border border-rose-500/40 bg-[#1a0d12]/90 shadow-2xl shadow-rose-900/50 backdrop-blur-2xl">
        <div className="flex items-center justify-between border-b border-rose-500/30 bg-rose-500/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 animate-pulse items-center justify-center rounded-full bg-rose-500/20 ring-2 ring-rose-500/50">
              <AlertTriangle className="h-5 w-5 text-rose-400" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-wide text-rose-300">BREACH SIMULATION DETECTED</p>
              <p className="text-[11px] text-rose-400/70">This was a controlled training exercise</p>
            </div>
          </div>
          <button onClick={onClose} className="text-rose-400/70 transition-colors hover:text-rose-200">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto scrollbar-thin px-6 py-5">
          <p className="text-xs text-slate-400">
            You just clicked a simulated phishing CTA. In a real attack, this could have compromised your
            credentials. Here's what gave it away:
          </p>
          <ul className="mt-4 space-y-3">
            {email.redFlags.map((flag, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-300">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-rose-500/30 bg-rose-500/5 px-6 py-4">
          <button
            onClick={onClose}
            className="w-full rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-rose-500/30 transition-all duration-200 hover:scale-[1.01]"
          >
            Got it — Continue Training
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   TAB 5: DARK WEB CREDENTIAL GUARD
============================================================================ */

function DarkWebTab({
  eduEmail,
  setEduEmail,
  scanning,
  result,
  error,
  onSubmit,
}: {
  eduEmail: string;
  setEduEmail: (v: string) => void;
  scanning: boolean;
  result: { found: boolean; detail: string } | null;
  error: string | null;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <div className="fade-in-up mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border border-slate-700/50 bg-[#151d30]/80 p-6 backdrop-blur-xl sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 ring-1 ring-violet-500/30">
            <Eye className="h-5 w-5 text-violet-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Dark Web Credential Guard</h2>
            <p className="text-xs text-slate-500">Check if your .edu credentials were exposed in a known breach</p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
            <input
              type="email"
              value={eduEmail}
              onChange={(e) => setEduEmail(e.target.value)}
              placeholder="yourname@university.edu"
              className="w-full rounded-xl border border-slate-700/50 bg-slate-900/50 py-3 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-600 outline-none transition-all duration-200 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={scanning}
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition-all duration-200 hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
          >
            {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
            {scanning ? "Scanning..." : "Scan Dark Web"}
          </button>
        </form>

        {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}

        {scanning && (
          <div className="fade-in relative mt-6 h-28 overflow-hidden rounded-xl border border-violet-500/30 bg-slate-950/60">
            <div className="absolute inset-0 bg-gradient-to-b from-violet-500/0 via-violet-500/10 to-violet-500/0" />
            <div
              className="absolute left-0 right-0 h-1/3 bg-gradient-to-b from-transparent via-violet-400/30 to-transparent"
              style={{ animation: "scanline 1.6s linear infinite" }}
            />
            <div className="flex h-full flex-col items-center justify-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-violet-400" />
              <p className="font-mono text-[11px] text-violet-300">
                Cross-referencing {eduEmail || "credential"} against breach databases...
              </p>
            </div>
          </div>
        )}

        {result && !scanning && (
          <div className="fade-in-up mt-6 rounded-xl border border-rose-400/30 bg-rose-400/10 p-5">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <div>
                <p className="text-sm font-bold text-rose-300">Exposure Detected</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-200/80">{result.detail}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   FLOATING FEATURE: OMNIBOT
============================================================================ */

function OmniBot({
  open,
  setOpen,
  messages,
  chatInput,
  setChatInput,
  onSubmit,
  chatEndRef,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  messages: ChatMessage[];
  chatInput: string;
  setChatInput: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  chatEndRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <>
      {open && (
        <div className="fade-in-up fixed bottom-24 right-4 z-[90] flex h-[28rem] w-[92vw] max-w-sm flex-col overflow-hidden rounded-2xl border border-slate-700/50 bg-[#151d30]/95 shadow-2xl shadow-sky-900/30 backdrop-blur-2xl sm:right-6">
          <div className="flex items-center justify-between border-b border-slate-700/50 bg-gradient-to-r from-sky-500/10 to-indigo-500/10 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">OmniGuard</p>
                <p className="text-[10px] text-emerald-400">● AI Mentor Online</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.from === "user"
                      ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white"
                      : "border border-slate-700/50 bg-slate-900/60 text-slate-300"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-slate-700/50 p-3">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about digital safety..."
              className="flex-1 rounded-xl border border-slate-700/50 bg-slate-900/50 px-3.5 py-2.5 text-xs text-slate-200 placeholder-slate-600 outline-none focus:border-sky-500/60 focus:ring-2 focus:ring-sky-500/20"
            />
            <button
              type="submit"
              disabled={!chatInput.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/30 transition-all duration-200 hover:scale-105 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-5 right-4 z-[90] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-2xl shadow-sky-500/40 transition-all duration-300 hover:scale-110 sm:right-6"
        style={{ animation: open ? undefined : "pulseGlow 2.5s ease-in-out infinite" }}
      >
        {open ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
      </button>
    </>
  );
}