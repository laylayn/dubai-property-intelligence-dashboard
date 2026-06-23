import { useState } from "react";
import {
  LayoutDashboard, Map, TrendingUp, AlertTriangle, FileText,
  Settings, LogOut, Search, Bell, Upload, ChevronDown,
  X, ArrowUpRight, ArrowDownRight, Download, RefreshCw,
  Building, Cpu, Activity, Calendar, ChevronRight,
  Moon, Sun, Check, Database, RotateCcw, CheckCircle, Info,
  ChevronLeft, Send, BarChart2, Sparkles, MapPin, DollarSign,
  Star, Bookmark, Eye, Trash2, Edit2, Clock, Zap, AlertCircle,
  Library, TrendingDown, Target
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, ScatterChart, Scatter,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";

// ─── Types ────────────────────────────────────────────────────────────────────
type Page =
  | "dashboard" | "reports" | "area-insights" | "price-predictor"
  | "transactions" | "model-performance" | "reports-library" | "history";

interface Filters { dateRange: string; area: string; propertyType: string; }

// ─── Data ─────────────────────────────────────────────────────────────────────
const monthlyTrend = [
  { month: "Jan", pricePerSqft: 1240, volume: 2840 },
  { month: "Feb", pricePerSqft: 1285, volume: 3120 },
  { month: "Mar", pricePerSqft: 1310, volume: 3450 },
  { month: "Apr", pricePerSqft: 1298, volume: 3210 },
  { month: "May", pricePerSqft: 1345, volume: 3680 },
  { month: "Jun", pricePerSqft: 1390, volume: 3920 },
  { month: "Jul", pricePerSqft: 1420, volume: 4150 },
  { month: "Aug", pricePerSqft: 1455, volume: 4380 },
  { month: "Sep", pricePerSqft: 1440, volume: 4120 },
  { month: "Oct", pricePerSqft: 1510, volume: 4590 },
  { month: "Nov", pricePerSqft: 1575, volume: 4820 },
  { month: "Dec", pricePerSqft: 1620, volume: 5100 },
];

const volData = [
  { month: "Jan", residential: 1920, commercial: 920 },
  { month: "Feb", residential: 2100, commercial: 1020 },
  { month: "Mar", residential: 2380, commercial: 1070 },
  { month: "Apr", residential: 2190, commercial: 1020 },
  { month: "May", residential: 2510, commercial: 1170 },
  { month: "Jun", residential: 2700, commercial: 1220 },
  { month: "Jul", residential: 2850, commercial: 1300 },
  { month: "Aug", residential: 3010, commercial: 1370 },
  { month: "Sep", residential: 2840, commercial: 1280 },
  { month: "Oct", residential: 3150, commercial: 1440 },
  { month: "Nov", residential: 3320, commercial: 1500 },
  { month: "Dec", residential: 3500, commercial: 1600 },
];

const areaRankings = [
  { area: "Downtown Dubai",  median: 2450, psf: 2450, txns: 654,  change: 12.1, outliers: 1, topType: "Apartment", mx: 370, my: 185 },
  { area: "Palm Jumeirah",   median: 4200, psf: 3800, txns: 312,  change: 15.3, outliers: 2, topType: "Villa",     mx: 130, my: 240 },
  { area: "Dubai Marina",    median: 1850, psf: 1820, txns: 892,  change: 8.4,  outliers: 1, topType: "Apartment", mx: 160, my: 200 },
  { area: "Business Bay",    median: 1320, psf: 1420, txns: 1124, change: 6.7,  outliers: 0, topType: "Apartment", mx: 340, my: 205 },
  { area: "JVC",             median: 780,  psf: 890,  txns: 1456, change: 4.2,  outliers: 0, topType: "Apartment", mx: 230, my: 250 },
  { area: "JBR",             median: 2100, psf: 2100, txns: 445,  change: 9.8,  outliers: 0, topType: "Apartment", mx: 155, my: 215 },
  { area: "DIFC",            median: 3100, psf: 3200, txns: 223,  change: 7.5,  outliers: 0, topType: "Office",    mx: 390, my: 195 },
  { area: "Al Barsha",       median: 920,  psf: 980,  txns: 678,  change: 3.1,  outliers: 0, topType: "Villa",     mx: 280, my: 265 },
];

const areaDetailTrend = [
  { month: "Jul", psf: 1750 }, { month: "Aug", psf: 1780 },
  { month: "Sep", psf: 1770 }, { month: "Oct", psf: 1800 },
  { month: "Nov", psf: 1810 }, { month: "Dec", psf: 1820 },
];

const areaTypeSplit = [
  { name: "Apartment", value: 68, color: "#059669" },
  { name: "Villa",     value: 18, color: "#34D399" },
  { name: "Townhouse", value: 8,  color: "#6EE7B7" },
  { name: "Commercial",value: 6,  color: "#A7F3D0" },
];

const outlierData = [
  { id: "TXN-001", date: "2024-12-15", area: "Dubai Marina",   type: "Apartment", subType: "1BR",       size: 820,  amount: 1480000,  psf: 1805, areaMedian: 1800, deviation: 0.3,   score: 12, level: "none",   reason: "Within normal range for Dubai Marina 1BR apartments",                                   regType: "Ready",    rooms: 1 },
  { id: "TXN-002", date: "2024-12-15", area: "Downtown Dubai", type: "Apartment", subType: "2BR",       size: 1240, amount: 3200000,  psf: 2581, areaMedian: 2400, deviation: 7.5,   score: 24, level: "none",   reason: "Slightly above median — consistent with upper-tier Downtown units",                     regType: "Off-Plan", rooms: 2 },
  { id: "TXN-003", date: "2024-12-14", area: "Palm Jumeirah",  type: "Villa",     subType: "5BR",       size: 6800, amount: 28500000, psf: 4191, areaMedian: 2700, deviation: 55.2,  score: 94, level: "high",   reason: "Price/sqft 55% above area median for Palm Jumeirah villas — luxury finishes or waterfront premium", regType: "Ready",  rooms: 5 },
  { id: "TXN-004", date: "2024-12-14", area: "Business Bay",   type: "Apartment", subType: "Studio",    size: 480,  amount: 685000,   psf: 1427, areaMedian: 1400, deviation: 1.9,   score: 8,  level: "none",   reason: "Normal range for Business Bay studios",                                                 regType: "Ready",    rooms: 0 },
  { id: "TXN-005", date: "2024-12-13", area: "JVC",            type: "Apartment", subType: "2BR",       size: 1100, amount: 960000,   psf: 873,  areaMedian: 870,  deviation: 0.3,   score: 5,  level: "none",   reason: "Consistent with JVC apartment pricing",                                                 regType: "Off-Plan", rooms: 2 },
  { id: "TXN-006", date: "2024-12-13", area: "DIFC",           type: "Office",    subType: "Commercial",size: 2400, amount: 7200000,  psf: 3000, areaMedian: 3000, deviation: 0,     score: 3,  level: "none",   reason: "Matches DIFC commercial median exactly",                                               regType: "Ready",    rooms: 0 },
  { id: "TXN-007", date: "2024-12-12", area: "JBR",            type: "Apartment", subType: "3BR",       size: 1680, amount: 3780000,  psf: 2250, areaMedian: 2050, deviation: 9.8,   score: 19, level: "none",   reason: "Marginally above JBR median — sea-view premium expected",                              regType: "Ready",    rooms: 3 },
  { id: "TXN-008", date: "2024-12-12", area: "Al Barsha",      type: "Villa",     subType: "4BR",       size: 3200, amount: 3100000,  psf: 969,  areaMedian: 950,  deviation: 2.0,   score: 9,  level: "none",   reason: "Normal range for Al Barsha villas",                                                     regType: "Ready",    rooms: 4 },
  { id: "TXN-009", date: "2024-12-11", area: "Dubai Marina",   type: "Penthouse", subType: "4BR",       size: 4200, amount: 18900000, psf: 4500, areaMedian: 1820, deviation: 147.3, score: 98, level: "high",   reason: "Extreme deviation — penthouse 147% above Marina median. Luxury unit or possible data error", regType: "Ready", rooms: 4 },
  { id: "TXN-010", date: "2024-12-11", area: "Business Bay",   type: "Apartment", subType: "1BR",       size: 720,  amount: 1010000,  psf: 1403, areaMedian: 1400, deviation: 0.2,   score: 4,  level: "none",   reason: "Well within normal range",                                                              regType: "Off-Plan", rooms: 1 },
  { id: "TXN-011", date: "2024-12-10", area: "JVC",            type: "Apartment", subType: "Studio",    size: 420,  amount: 365000,   psf: 869,  areaMedian: 870,  deviation: -0.1,  score: 2,  level: "none",   reason: "Slightly below median — normal for JVC studios",                                        regType: "Off-Plan", rooms: 0 },
  { id: "TXN-012", date: "2024-12-10", area: "Downtown Dubai", type: "Penthouse", subType: "3BR",       size: 2800, amount: 11200000, psf: 4000, areaMedian: 2450, deviation: 63.3,  score: 79, level: "medium", reason: "Penthouse 63% above Downtown median — elevated but plausible for upper floors",          regType: "Ready",    rooms: 3 },
  { id: "TXN-013", date: "2024-12-09", area: "DIFC",           type: "Apartment", subType: "2BR",       size: 1400, amount: 4480000,  psf: 3200, areaMedian: 3000, deviation: 6.7,   score: 17, level: "none",   reason: "Above DIFC median — consistent with premium residential units",                          regType: "Ready",    rooms: 2 },
  { id: "TXN-014", date: "2024-12-09", area: "Al Barsha",      type: "Apartment", subType: "1BR",       size: 850,  amount: 830000,   psf: 976,  areaMedian: 950,  deviation: 2.7,   score: 10, level: "none",   reason: "Slightly above Al Barsha median — normal variation",                                    regType: "Ready",    rooms: 1 },
  { id: "TXN-015", date: "2024-12-08", area: "Palm Jumeirah",  type: "Villa",     subType: "6BR",       size: 9200, amount: 42000000, psf: 4565, areaMedian: 2700, deviation: 69.1,  score: 96, level: "high",   reason: "Ultra-luxury villa — 69% above Palm Jumeirah area median",                              regType: "Ready",    rooms: 6 },
];

const pjComparables = [
  { id: "CMP-01", subType: "Villa 4BR", size: 5200, psf: 2850, date: "Nov 2024", level: "none" },
  { id: "CMP-02", subType: "Villa 5BR", size: 7100, psf: 3100, date: "Nov 2024", level: "none" },
  { id: "CMP-03", subType: "Villa 5BR", size: 6400, psf: 2950, date: "Oct 2024", level: "none" },
  { id: "CMP-04", subType: "Villa 5BR", size: 6800, psf: 4191, date: "Dec 2024", level: "high" },
  { id: "CMP-05", subType: "Villa 6BR", size: 9200, psf: 4565, date: "Dec 2024", level: "high" },
];

const predVsActual = [
  { actual: 890,  predicted: 920  }, { actual: 1240, predicted: 1210 },
  { actual: 1580, predicted: 1610 }, { actual: 2100, predicted: 2050 },
  { actual: 1820, predicted: 1840 }, { actual: 980,  predicted: 1020 },
  { actual: 3200, predicted: 3150 }, { actual: 1450, predicted: 1480 },
  { actual: 2850, predicted: 2900 }, { actual: 760,  predicted: 790  },
  { actual: 1120, predicted: 1090 }, { actual: 4200, predicted: 4050 },
  { actual: 2400, predicted: 2380 }, { actual: 1680, predicted: 1720 },
  { actual: 3800, predicted: 3850 }, { actual: 1350, predicted: 1320 },
];

const errorDist = [
  { range: "-20%+", count: 1 }, { range: "-15%", count: 4 },
  { range: "-10%", count: 11 }, { range: "-5%", count: 26 },
  { range: "0%",   count: 44 }, { range: "+5%", count: 30 },
  { range: "+10%", count: 14 }, { range: "+15%", count: 5 },
  { range: "+20%+",count: 2  },
];

const featureImportance = [
  { feature: "Area / Location",    importance: 34.2 },
  { feature: "Property Type",      importance: 19.8 },
  { feature: "Size (sqft)",        importance: 18.7 },
  { feature: "Registration Type",  importance: 12.4 },
  { feature: "Bedrooms",           importance: 8.9  },
  { feature: "Transaction Month",  importance: 6.0  },
];

const predictorComparables = [
  { id: "C-01", area: "Dubai Marina", type: "2BR Apt", size: 1180, psf: 1795, date: "Dec 2024" },
  { id: "C-02", area: "Dubai Marina", type: "2BR Apt", size: 1260, psf: 1840, date: "Nov 2024" },
  { id: "C-03", area: "Dubai Marina", type: "2BR Apt", size: 1150, psf: 1782, date: "Dec 2024" },
];

const reportCards = [
  { id: "R001", title: "Monthly Market Summary",  period: "Dec 2024", tag: "Market",  desc: "Comprehensive overview of Dubai property transactions with price trends, volume, and top performers." },
  { id: "R002", title: "Area Comparison Report",  period: "Dec 2024", tag: "Areas",   desc: "Side-by-side comparison of Marina, Downtown, Business Bay, JVC, and Palm Jumeirah." },
  { id: "R003", title: "Rental Trends Analysis",  period: "Q4 2024",  tag: "Rental",  desc: "Rental yield trends and occupancy rates across residential and commercial properties." },
  { id: "R004", title: "Outlier Properties Report",period: "Dec 2024",tag: "Outliers",desc: "4 properties flagged by the ML model this period, with explanations and comparables." },
];

const libDocuments = [
  { id: "D001", name: "Dec_2024_Market_Summary.pdf",   type: "PDF", size: "2.4 MB", date: "2024-12-15" },
  { id: "D002", name: "transactions_dec_2024.csv",     type: "CSV", size: "1.8 MB", date: "2024-12-15" },
  { id: "D003", name: "area_comparison_q4_2024.pdf",   type: "PDF", size: "3.1 MB", date: "2024-12-10" },
  { id: "D004", name: "outliers_dec_2024.csv",         type: "CSV", size: "0.6 MB", date: "2024-12-12" },
  { id: "D005", name: "rental_trends_q4_2024.pdf",     type: "PDF", size: "1.9 MB", date: "2024-12-08" },
  { id: "D006", name: "model_performance_dec.pdf",     type: "PDF", size: "0.9 MB", date: "2024-12-06" },
];

const historyItems = [
  { id: "H001", type: "refresh",    title: "Dashboard Refresh",     detail: "Full data refresh — 5,847 records synced",                      time: "Today 09:45",   page: "dashboard"         as Page },
  { id: "H002", type: "prediction", title: "Price Prediction",      detail: "Dubai Marina 2BR, 1,200 sqft — AED 1,847/sqft",                 time: "Yesterday 16:22",page: "price-predictor"  as Page },
  { id: "H003", type: "upload",     title: "Data Upload",           detail: "transactions_dec_2024.csv — 5,847 records imported",            time: "Yesterday 10:15",page: "dashboard"         as Page },
  { id: "H004", type: "report",     title: "Report Generated",      detail: "Monthly Market Summary — Dec 2024",                             time: "Dec 13, 14:30", page: "reports"           as Page },
  { id: "H005", type: "model",      title: "Model Retrained",       detail: "R² improved from 0.891 → 0.923. LightGBM v2.3.1 deployed.",    time: "Dec 12, 11:00", page: "model-performance" as Page },
  { id: "H006", type: "analysis",   title: "Area Insights Viewed",  detail: "Downtown Dubai deep-dive — 654 transactions analysed",          time: "Dec 11, 15:45", page: "area-insights"     as Page },
];

const notifications = [
  { id: "N001", type: "warning", title: "New Outlier Detected",       detail: "Palm Jumeirah Villa TXN-015 flagged (+69% above area median)", time: "2 min ago",  unread: true  },
  { id: "N002", type: "success", title: "Model Retraining Complete",   detail: "R² improved to 0.923. LightGBM v2.3.1 is live.",               time: "1 hr ago",   unread: true  },
  { id: "N003", type: "info",    title: "Monthly Report Ready",        detail: "December 2024 Market Summary is ready for download.",          time: "2 hrs ago",  unread: true  },
  { id: "N004", type: "success", title: "Data Upload Successful",      detail: "5,847 transactions imported from CSV.",                         time: "Yesterday",  unread: false },
  { id: "N005", type: "info",    title: "Price Trend Alert",           detail: "Palm Jumeirah prices up 15.3% MoM — above alert threshold.",   time: "Yesterday",  unread: false },
];

// CSV column preview for upload modal
const csvColumns = [
  { col: "transaction_date",  mapped: "Transaction Date", status: "ok"      },
  { col: "area_name",         mapped: "Area",             status: "ok"      },
  { col: "property_type",     mapped: "Property Type",    status: "ok"      },
  { col: "property_subtype",  mapped: "Sub-Type",         status: "ok"      },
  { col: "size_sqft",         mapped: "Size (sqft)",      status: "ok"      },
  { col: "amount_aed",        mapped: "Amount (AED)",     status: "ok"      },
  { col: "registration_type", mapped: "Reg. Type",        status: "ok"      },
  { col: "bedrooms",          mapped: "Bedrooms",         status: "ok"      },
  { col: "landmark",          mapped: "Landmark",         status: "optional"},
  { col: "floor_number",      mapped: "—",                status: "ignored" },
];

// ─── Utils ────────────────────────────────────────────────────────────────────
const fmtAED = (n: number) =>
  n >= 1_000_000 ? `AED ${(n / 1_000_000).toFixed(2)}M` : `AED ${(n / 1_000).toFixed(0)}K`;

// Simple toast shim (no external dep needed for this prototype)
function useToast() {
  const [toasts, setToasts] = useState<{ id: number; msg: string; type: "success" | "info" }[]>([]);
  let counter = 0;
  const show = (msg: string, type: "success" | "info" = "success") => {
    const id = ++counter;
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000);
  };
  return { toasts, show };
}

function ToastContainer({ toasts }: { toasts: { id: number; msg: string; type: string }[] }) {
  return (
    <div className="fixed bottom-6 right-6 z-[200] flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-lg text-sm font-medium max-w-xs transition-all ${
          t.type === "success"
            ? "bg-emerald-600 text-white"
            : "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900"
        }`}>
          {t.type === "success" ? <CheckCircle className="w-4 h-4 shrink-0" /> : <Info className="w-4 h-4 shrink-0" />}
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ─── Chart Tooltip ────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-white/10 rounded-2xl shadow-xl p-3 text-xs">
      <p className="font-semibold text-gray-700 dark:text-gray-200 mb-1.5">{label}</p>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />
          <span className="text-gray-500 dark:text-gray-400">{p.name}:</span>
          <span className="font-semibold text-gray-800 dark:text-gray-100">{typeof p.value === "number" ? p.value.toLocaleString() : p.value}</span>
        </div>
      ))}
    </div>
  );
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KPICard({ label, value, sub, trend, up, icon: Icon, warn }: {
  label: string; value: string; sub?: string; trend?: string; up?: boolean;
  icon: React.ElementType; warn?: boolean;
}) {
  return (
    <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-gray-100 dark:border-white/8 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${warn ? "bg-amber-50 dark:bg-amber-900/30" : "bg-emerald-50 dark:bg-emerald-900/30"}`}>
          <Icon className={`w-4.5 h-4.5 ${warn ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`} style={{ width: 18, height: 18 }} />
        </div>
        {trend && (
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 ${
            up ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400"
               : "bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400"
          }`}>
            {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {trend}
          </span>
        )}
      </div>
      <p className="text-xl font-bold text-gray-900 dark:text-white tracking-tight leading-tight">{value}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
      {sub && <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Filter Pill ──────────────────────────────────────────────────────────────
function FilterPill({ icon: Icon, label, value, options, onChange, onApply }: {
  icon: React.ElementType; label: string; value: string; options: string[];
  onChange: (v: string) => void; onApply?: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const active = value !== options[0];
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[13px] font-medium transition-all ${
          active
            ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
            : "bg-white dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-white/20"
        }`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span className="whitespace-nowrap">{active ? value : label}</span>
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute top-full mt-1.5 left-0 z-30 bg-white dark:bg-gray-800 border border-gray-100 dark:border-white/10 rounded-2xl shadow-xl py-1 min-w-[170px]">
          {options.map(opt => (
            <button
              key={opt}
              onClick={() => { onChange(opt); onApply?.(opt); setOpen(false); }}
              className={`w-full text-left px-4 py-2 text-[13px] flex items-center justify-between transition-colors ${
                value === opt
                  ? "text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-900/20"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5"
              }`}
            >
              {opt}
              {value === opt && <Check className="w-3.5 h-3.5" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
const sidebarNav = [
  { id: "dashboard",         icon: LayoutDashboard, label: "Overview"          },
  { id: "area-insights",     icon: Map,             label: "Area Insights"     },
  { id: "price-predictor",   icon: TrendingUp,      label: "Price Prediction"  },
  { id: "transactions",      icon: AlertTriangle,   label: "Outlier Detection" },
  { id: "model-performance", icon: Cpu,             label: "Model Performance" },
];

function Sidebar({ activePage, setPage }: { activePage: Page; setPage: (p: Page) => void }) {
  return (
    <aside className="w-[72px] flex-shrink-0 flex flex-col items-center pt-5 pb-4 gap-1.5 border-r border-gray-100 dark:border-white/8">
      <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center mb-4 shrink-0">
        <Building className="w-5 h-5 text-white" />
      </div>
      {sidebarNav.map(({ id, icon: Icon, label }) => {
        const active = activePage === id;
        return (
          <button
            key={id}
            onClick={() => setPage(id as Page)}
            title={label}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-150 ${
              active
                ? "bg-emerald-600 dark:bg-emerald-500 text-white shadow-md shadow-emerald-200/60 dark:shadow-emerald-900/40"
                : "text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-white/8 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
          >
            <Icon className="w-[18px] h-[18px]" />
          </button>
        );
      })}
      <div className="flex-1" />
      <button onClick={() => setPage("reports-library")} title="Reports Library"
        className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
          activePage === "reports-library"
            ? "bg-emerald-600 dark:bg-emerald-500 text-white shadow-md"
            : "text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-white/8 hover:text-gray-700 dark:hover:text-gray-300"
        }`}>
        <Library className="w-[18px] h-[18px]" />
      </button>
      <button onClick={() => setPage("history")} title="History"
        className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
          activePage === "history"
            ? "bg-emerald-600 dark:bg-emerald-500 text-white shadow-md"
            : "text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-white/8 hover:text-gray-700 dark:hover:text-gray-300"
        }`}>
        <Clock className="w-[18px] h-[18px]" />
      </button>
      <button className="w-11 h-11 rounded-xl flex items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-white/8 hover:text-gray-700 transition-all" title="Settings">
        <Settings className="w-[18px] h-[18px]" />
      </button>
      <button className="w-11 h-11 rounded-xl flex items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 transition-all" title="Sign out">
        <LogOut className="w-[18px] h-[18px]" />
      </button>
    </aside>
  );
}

// ─── Top Nav ──────────────────────────────────────────────────────────────────
const PAGE_TITLES: Record<Page, string> = {
  dashboard:           "Overview",
  "area-insights":     "Area Insights",
  "price-predictor":   "Price Prediction",
  transactions:        "Outlier Detection",
  "model-performance": "Model Performance",
  reports:             "Reports",
  "reports-library":   "Reports Library",
  history:             "History",
};

function TopNav({ activePage, isDark, setIsDark, filters, setFilters, onFilterApply, setShowNotif, setShowSearch, setShowProfile, setShowUpload }: {
  activePage: Page; isDark: boolean; setIsDark: (v: boolean) => void;
  filters: Filters; setFilters: (f: Filters) => void; onFilterApply: (label: string) => void;
  setShowNotif: (v: boolean) => void; setShowSearch: (v: boolean) => void;
  setShowProfile: (v: boolean) => void; setShowUpload: (v: boolean) => void;
}) {
  const dateOpts = ["All time", "Jan–Dec 2024", "Jul–Dec 2024", "Oct–Dec 2024", "Dec 2024"];
  const areaOpts = ["All Areas", "Dubai Marina", "Downtown Dubai", "Business Bay", "JVC", "Palm Jumeirah", "DIFC", "JBR", "Al Barsha"];
  const typeOpts = ["All Types", "Apartment", "Villa", "Townhouse", "Penthouse", "Office", "Retail"];
  return (
    <header className="h-[60px] flex items-center px-5 gap-3 border-b border-gray-100 dark:border-white/8 shrink-0">
      <div className="flex items-center gap-2 mr-1 shrink-0">
        <span className="font-bold text-gray-900 dark:text-white text-base tracking-tight">DPI</span>
        <span className="hidden xl:block text-gray-400 dark:text-gray-500 text-xs">Dubai Property Intelligence</span>
      </div>
      <div className="w-px h-5 bg-gray-200 dark:bg-white/10 shrink-0" />
      <span className="text-sm font-semibold text-gray-600 dark:text-gray-400 hidden md:block">{PAGE_TITLES[activePage]}</span>
      <div className="flex-1" />
      <div className="flex items-center gap-2">
        <FilterPill icon={Calendar} label="Date Range"    value={filters.dateRange}    options={dateOpts} onChange={v => setFilters({ ...filters, dateRange: v })}    onApply={v => onFilterApply(`Date: ${v}`)} />
        <FilterPill icon={MapPin}   label="All Areas"     value={filters.area}         options={areaOpts} onChange={v => setFilters({ ...filters, area: v })}         onApply={v => onFilterApply(`Area: ${v}`)} />
        <FilterPill icon={Building} label="Property Type" value={filters.propertyType} options={typeOpts} onChange={v => setFilters({ ...filters, propertyType: v })} onApply={v => onFilterApply(`Type: ${v}`)} />
      </div>
      <div className="w-px h-5 bg-gray-200 dark:bg-white/10 shrink-0 mx-0.5" />
      <button onClick={() => setShowSearch(true)} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-white/8 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"><Search className="w-4 h-4" /></button>
      <button onClick={() => setShowNotif(true)}  className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-white/8 hover:text-gray-700 dark:hover:text-gray-300 transition-colors relative"><Bell className="w-4 h-4" /><span className="absolute top-1 right-1 w-1.5 h-1.5 bg-emerald-500 rounded-full" /></button>
      <button onClick={() => setIsDark(!isDark)}  className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-white/8 hover:text-gray-700 dark:hover:text-gray-300 transition-colors">{isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}</button>
      <button onClick={() => setShowUpload(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-semibold rounded-xl transition-colors"><Upload className="w-3.5 h-3.5" /><span className="hidden sm:block">Upload</span></button>
      <button onClick={() => setShowProfile(true)} className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white text-[11px] font-bold hover:opacity-90 transition-opacity shrink-0">AH</button>
    </header>
  );
}

// ─── Dashboard Page ───────────────────────────────────────────────────────────
function DashboardPage({ setPage, filters, showToast }: { setPage: (p: Page) => void; filters: Filters; showToast: (m: string) => void }) {
  const [trendRange, setTrendRange] = useState("1Y");
  const trendData = trendRange === "3M" ? monthlyTrend.slice(-3) : trendRange === "6M" ? monthlyTrend.slice(-6) : monthlyTrend;
  const outlierCount = outlierData.filter(t => t.level !== "none").length;

  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Overview</h1>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            Source: Dubai Land Department (DLD) Registry ·
            <span className="ml-1 text-emerald-600 dark:text-emerald-400 font-medium">Last updated Dec 15, 2024, 09:45</span>
            {(filters.area !== "All Areas" || filters.propertyType !== "All Types") && (
              <span className="ml-2 px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-full font-semibold">Filtered</span>
            )}
          </p>
        </div>
        <button onClick={() => showToast("Data refreshed successfully")} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 text-sm hover:bg-gray-200 dark:hover:bg-white/15 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
        <KPICard label="Total Transactions" value="5,847" sub="Dec 2024"           trend="+12.3%" up icon={Activity} />
        <KPICard label="Median Sale Price"  value="AED 1.58M" sub="All types"      trend="+8.6%"  up icon={DollarSign} />
        <KPICard label="Avg. Price / sqft"  value="AED 1,620" sub="Residential"    trend="+5.4%"  up icon={TrendingUp} />
        <KPICard label="Top Area by Volume" value="JVC"       sub="1,456 transactions" icon={MapPin} />
        <KPICard label="Most Expensive"     value="Palm Jumeirah" sub="AED 3,800/sqft" trend="+15.3%" up icon={Star} />
        <KPICard label="Outliers Detected"  value={String(outlierCount)} sub="This period — needs review" warn icon={AlertTriangle} />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-8 bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Price per sqft Trend</h3>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">AED / sqft · 2024</p>
            </div>
            <div className="flex p-0.5 bg-gray-100 dark:bg-white/8 rounded-lg">
              {["3M", "6M", "1Y"].map(t => (
                <button key={t} onClick={() => setTrendRange(t)} className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  trendRange === t ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm" : "text-gray-500 dark:text-gray-400"
                }`}>{t}</button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={190}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="dashTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#059669" stopOpacity={0.12} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0}    />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} domain={["auto","auto"]} />
              <Tooltip content={<ChartTooltip />} />
              <Area key="dash-psf" type="monotone" dataKey="pricePerSqft" stroke="#059669" strokeWidth={2.5} fill="url(#dashTrendGrad)" name="AED/sqft" dot={false} activeDot={{ r: 4, fill: "#059669" }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="col-span-12 lg:col-span-4 bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-gray-100 dark:border-white/8 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Area Rankings</h3>
            <button onClick={() => setPage("area-insights")} className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium hover:underline">All areas →</button>
          </div>
          <div className="space-y-2">
            {areaRankings.slice(0, 6).map((a, i) => (
              <button key={a.area} onClick={() => setPage("area-insights")} className="w-full flex items-center gap-2.5 hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl px-2 py-1.5 transition-colors">
                <span className="text-[11px] font-bold text-gray-300 dark:text-gray-600 w-3.5 shrink-0">{i + 1}</span>
                <div className="flex-1 text-left min-w-0">
                  <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">{a.area}</p>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500">AED {a.psf.toLocaleString()}/sqft</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">+{a.change}%</span>
                  <div className="w-10 h-1.5 bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, (a.change / 16) * 100)}%` }} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-7 bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Transaction Volume</h3>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Residential vs. Commercial · 2024</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-gray-400 dark:text-gray-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />Residential</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-200 inline-block" />Commercial</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={165}>
            <BarChart data={volData} barGap={2} barCategoryGap="25%">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Bar key="dash-res" dataKey="residential" name="Residential" fill="#059669"  radius={[4,4,0,0]} />
              <Bar key="dash-com" dataKey="commercial"   name="Commercial"  fill="#A7F3D0" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="col-span-12 lg:col-span-5 flex flex-col gap-4">
          {/* Prediction CTA */}
          <div className="flex-1 bg-gradient-to-br from-emerald-600 to-emerald-700 dark:from-emerald-700 dark:to-emerald-900 rounded-2xl p-4 relative overflow-hidden shadow-md shadow-emerald-200/50 dark:shadow-emerald-900/30">
            <div className="absolute -top-6 -right-6 w-24 h-24 bg-white/5 rounded-full" />
            <div className="absolute -bottom-4 -left-4 w-20 h-20 bg-white/5 rounded-full" />
            <div className="relative">
              <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center mb-2.5">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <p className="font-bold text-white text-sm mb-0.5">Price Prediction</p>
              <p className="text-emerald-100 text-xs mb-3 leading-relaxed">LightGBM model trained on 47k+ Dubai transactions. Get instant AED/sqft estimates.</p>
              <div className="bg-white/10 rounded-xl p-2.5 mb-3">
                <p className="text-emerald-100 text-[10px] mb-0.5">Last prediction</p>
                <p className="text-white font-bold">AED 1,847/sqft</p>
                <p className="text-emerald-200 text-[10px]">Dubai Marina · 2BR · 1,200 sqft · 91% confidence</p>
              </div>
              <button onClick={() => setPage("price-predictor")} className="w-full bg-white text-emerald-700 font-semibold py-2 rounded-xl text-xs hover:bg-emerald-50 transition-colors">
                Run New Prediction →
              </button>
            </div>
          </div>

          {/* Model snapshot */}
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-gray-100 dark:border-white/8 shadow-sm">
            <div className="flex items-center justify-between mb-2.5">
              <p className="font-semibold text-gray-900 dark:text-white text-sm">Model Snapshot</p>
              <button onClick={() => setPage("model-performance")} className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium hover:underline">Full view →</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[{ l: "R²", v: "0.923" }, { l: "MAE", v: "87.4" }, { l: "RMSE", v: "124.8" }, { l: "MAPE", v: "5.8%" }].map(m => (
                <div key={m.l} className="bg-gray-50 dark:bg-white/5 rounded-xl p-2.5">
                  <p className="text-[10px] text-gray-400 dark:text-gray-500">{m.l}</p>
                  <p className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">{m.v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent transactions */}
      <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-white/8 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-50 dark:border-white/5">
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Recent Transactions</h3>
            <p className="text-[11px] text-gray-400 dark:text-gray-500">Dec 2024 · Click a row to inspect</p>
          </div>
          <button onClick={() => setPage("transactions")} className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium hover:underline flex items-center gap-1">
            View outliers <ChevronRight className="w-3 h-3" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50/60 dark:bg-white/3">
                {["Date", "Area", "Type", "Size (sqft)", "Amount (AED)", "AED/sqft", "Status"].map(h => (
                  <th key={h} className="text-left py-2.5 px-4 text-[11px] font-semibold text-gray-400 dark:text-gray-500 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {outlierData.slice(0, 7).map(tx => (
                <tr key={tx.id} className={`border-t border-gray-50 dark:border-white/5 cursor-pointer transition-colors ${
                  tx.level === "high" ? "bg-red-50/30 dark:bg-red-900/5 hover:bg-red-50/60" :
                  tx.level === "medium" ? "bg-amber-50/30 dark:bg-amber-900/5 hover:bg-amber-50/60" :
                  "hover:bg-gray-50/70 dark:hover:bg-white/4"
                }`}
                  onClick={() => setPage("transactions")}
                >
                  <td className="py-2.5 px-4 text-gray-500 dark:text-gray-500 font-mono">{tx.date}</td>
                  <td className="py-2.5 px-4 text-gray-800 dark:text-gray-200 font-semibold">{tx.area}</td>
                  <td className="py-2.5 px-4 text-gray-500 dark:text-gray-400">{tx.type}</td>
                  <td className="py-2.5 px-4 font-mono text-gray-500 dark:text-gray-400">{tx.size.toLocaleString()}</td>
                  <td className="py-2.5 px-4 font-mono font-semibold text-gray-800 dark:text-gray-200">{tx.amount.toLocaleString()}</td>
                  <td className={`py-2.5 px-4 font-mono font-bold ${tx.level !== "none" ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>{tx.psf.toLocaleString()}</td>
                  <td className="py-2.5 px-4">
                    {tx.level === "high"   ? <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 font-bold rounded-full text-[10px]">⬤ High</span>
                    : tx.level === "medium" ? <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 font-bold rounded-full text-[10px]">◐ Medium</span>
                    : <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 font-semibold rounded-full text-[10px]">✓ Normal</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Reports Page ─────────────────────────────────────────────────────────────
function ReportsPage({ activeReport, setActiveReport, showToast }: { activeReport: string | null; setActiveReport: (r: string | null) => void; showToast: (m: string) => void }) {
  if (activeReport) {
    const rpt = reportCards.find(r => r.id === activeReport)!;
    return (
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => setActiveReport(null)} className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-white/10 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/15 transition-colors"><ChevronLeft className="w-4 h-4" /></button>
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">{rpt.title}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">{rpt.period} · {rpt.tag}</p>
          </div>
          <div className="flex-1" />
          <button onClick={() => showToast("PDF download started")} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"><Download className="w-4 h-4" /> Download PDF</button>
          <button onClick={() => showToast("Share link copied")} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 text-sm font-medium hover:bg-gray-200 dark:hover:bg-white/15 transition-colors">Share</button>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[{ l: "Total Transactions", v: "5,847", t: "+12.3%" }, { l: "Median Price", v: "AED 1.58M", t: "+8.6%" }, { l: "Avg. Price/sqft", v: "AED 1,620", t: "+5.4%" }].map(s => (
            <div key={s.l} className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-gray-100 dark:border-white/8">
              <p className="text-sm text-gray-500 dark:text-gray-400">{s.l}</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{s.v}</p>
              <p className="text-sm text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">{s.t} MoM</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-5">
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm">Price per Sqft Trend</h4>
            <ResponsiveContainer width="100%" height={190}>
              <AreaChart data={monthlyTrend}>
                <defs>
                  <linearGradient id="rptDetailGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#059669" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0}    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area key="rpt-psf" type="monotone" dataKey="pricePerSqft" stroke="#059669" strokeWidth={2} fill="url(#rptDetailGrad)" name="AED/sqft" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm">Transaction Volume</h4>
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={volData.slice(-6)}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar key="rpt-res" dataKey="residential" name="Residential" fill="#059669" radius={[4,4,0,0]} />
                <Bar key="rpt-com" dataKey="commercial"   name="Commercial"  fill="#A7F3D0" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8">
          <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Key Insights</h4>
          <div className="space-y-3">
            {["Transaction volume surged 12.3% MoM in December 2024, driven by off-plan apartment sales in JVC and Business Bay.",
              "Palm Jumeirah recorded the highest price growth at +15.3% MoM, with villa transactions averaging AED 3,800/sqft.",
              "JVC maintained the highest transaction volume with 1,456 deals — Dubai's most active affordable market.",
              "LightGBM model flagged 4 outlier properties this period, predominantly penthouses in Dubai Marina and Downtown."]
              .map((insight, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-5 h-5 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">{i + 1}</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{insight}</p>
                </div>
              ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div><h2 className="text-xl font-bold text-gray-900 dark:text-white">Reports</h2><p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Generated analyses and market reports</p></div>
        <button onClick={() => showToast("New report generation started")} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors">
          + Generate Report
        </button>
      </div>
      <div className="grid grid-cols-2 gap-5">
        {reportCards.map(r => (
          <div key={r.id} className="bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center">
                  <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white text-sm">{r.title}</h4>
                  <p className="text-xs text-gray-400 dark:text-gray-500">{r.period}</p>
                </div>
              </div>
              <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-xs font-semibold rounded-full">{r.tag}</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 leading-relaxed">{r.desc}</p>
            <div className="flex gap-2">
              <button onClick={() => setActiveReport(r.id)} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gray-50 dark:bg-white/5 text-gray-700 dark:text-gray-300 text-xs font-medium hover:bg-gray-100 dark:hover:bg-white/10 transition-colors border border-gray-200 dark:border-white/10"><Eye className="w-3.5 h-3.5" /> View</button>
              <button onClick={() => showToast("PDF download started")} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-xs font-medium hover:bg-emerald-100 transition-colors"><Download className="w-3.5 h-3.5" /> PDF</button>
              <button onClick={() => showToast("CSV export started")} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 text-xs font-medium hover:bg-blue-100 transition-colors">CSV</button>
              <button onClick={() => showToast("Share link copied")} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gray-50 dark:bg-white/5 text-gray-600 dark:text-gray-400 text-xs font-medium hover:bg-gray-100 transition-colors border border-gray-200 dark:border-white/10">Share</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Area Insights Page ───────────────────────────────────────────────────────
function AreaInsightsPage({ selectedArea, setSelectedArea, showToast }: { selectedArea: string | null; setSelectedArea: (a: string | null) => void; showToast: (m: string) => void }) {
  const [search, setSearch] = useState("");
  const [mapHovered, setMapHovered] = useState<string | null>(null);

  if (selectedArea) {
    const area = areaRankings.find(a => a.area === selectedArea)!;
    return (
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedArea(null)} className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-white/10 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-200 transition-colors"><ChevronLeft className="w-4 h-4" /></button>
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">{area.area}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Area deep-dive · Dec 2024</p>
          </div>
          <div className="flex-1" />
          <button onClick={() => showToast("Area report exported")} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"><Download className="w-4 h-4" /> Export</button>
        </div>

        <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
          <KPICard label="Median Sale Price"     value={`AED ${(area.median / 1000).toFixed(0)}K`} trend={`+${area.change}%`} up icon={DollarSign} />
          <KPICard label="Avg. Price / sqft"     value={`AED ${area.psf.toLocaleString()}`}        trend={`+${area.change}%`} up icon={TrendingUp} />
          <KPICard label="Transactions"          value={area.txns.toLocaleString()}                sub="Dec 2024" trend="+8.2%" up icon={Activity} />
          <KPICard label="MoM Growth"            value={`+${area.change}%`}                        sub="Price per sqft" icon={ArrowUpRight} />
          <KPICard label="Most Common Type"      value={area.topType}                              sub="Dominant property" icon={Building} />
          <KPICard label="Outliers Detected"     value={String(area.outliers)}                     sub="This period" warn={area.outliers > 0} icon={AlertTriangle} />
        </div>

        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-8 bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-1 text-sm">6-Month Price Trend</h4>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">AED/sqft · Jul–Dec 2024</p>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={areaDetailTrend}>
                <defs>
                  <linearGradient id="areaDetailGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#059669" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0}    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} domain={[1700,1900]} />
                <Tooltip content={<ChartTooltip />} />
                <Area key="area-psf-detail" type="monotone" dataKey="psf" stroke="#059669" strokeWidth={2.5} fill="url(#areaDetailGrad)" name="AED/sqft" dot={false} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="col-span-4 bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-4 text-sm">Property Type Split</h4>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={areaTypeSplit} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                  {areaTypeSplit.map(e => <Cell key={`pie-${e.name}`} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={(v: any) => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5 mt-2">
              {areaTypeSplit.map(d => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                    <span className="text-gray-600 dark:text-gray-400">{d.name}</span>
                  </div>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{d.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-white/8 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-50 dark:border-white/5">
            <h4 className="font-semibold text-gray-900 dark:text-white text-sm">Recent Transactions in {area.area}</h4>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50/60 dark:bg-white/3">
                {["TXN ID", "Date", "Type", "Size (sqft)", "Amount (AED)", "AED/sqft", "Flag"].map(h => (
                  <th key={h} className="text-left py-2.5 px-4 text-[11px] font-semibold text-gray-400 dark:text-gray-500 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {outlierData.filter(t => t.area === area.area).map(tx => (
                <tr key={tx.id} className={`border-t border-gray-50 dark:border-white/5 transition-colors ${tx.level === "high" ? "bg-red-50/40 dark:bg-red-900/10" : tx.level === "medium" ? "bg-amber-50/30" : "hover:bg-gray-50/60 dark:hover:bg-white/4"}`}>
                  <td className="py-2.5 px-4 font-mono text-gray-500 dark:text-gray-500">{tx.id}</td>
                  <td className="py-2.5 px-4 font-mono text-gray-500 dark:text-gray-400">{tx.date}</td>
                  <td className="py-2.5 px-4 text-gray-700 dark:text-gray-300">{tx.type}</td>
                  <td className="py-2.5 px-4 font-mono text-gray-500 dark:text-gray-400">{tx.size.toLocaleString()}</td>
                  <td className="py-2.5 px-4 font-mono font-semibold text-gray-800 dark:text-gray-200">{tx.amount.toLocaleString()}</td>
                  <td className={`py-2.5 px-4 font-mono font-bold ${tx.level !== "none" ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>{tx.psf.toLocaleString()}</td>
                  <td className="py-2.5 px-4">
                    {tx.level === "high"   ? <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-[10px] font-bold rounded-full">⬤ High</span>
                    : tx.level === "medium" ? <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-[10px] font-bold rounded-full">◐ Medium</span>
                    : <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold rounded-full">✓</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const filtered = areaRankings.filter(a => a.area.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div><h2 className="text-xl font-bold text-gray-900 dark:text-white">Area Insights</h2><p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Dubai market by geographic area</p></div>
      </div>
      <div className="grid grid-cols-12 gap-5">
        {/* Interactive map */}
        <div className="col-span-7 bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-white/8 shadow-sm overflow-hidden">
          <div className="px-5 pt-4 pb-3 border-b border-gray-50 dark:border-white/5">
            <h4 className="font-semibold text-gray-900 dark:text-white text-sm">Dubai Area Map</h4>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Circle size = transaction volume · Hover for details · Click to drill down</p>
          </div>
          <div className="relative p-1">
            <svg viewBox="0 0 560 340" className="w-full" style={{ maxHeight: 300 }}>
              {/* Sea */}
              <rect width="560" height="230" fill="#E0F2FE" className="dark:fill-[#0c1a2e]" />
              {/* Land */}
              <path d="M0 205 Q100 185 200 190 Q280 190 350 194 Q420 194 480 189 Q520 187 560 189 L560 340 L0 340 Z" fill="#F1F5F9" className="dark:fill-[#1a2035]" />
              {/* Coast */}
              <path d="M0 205 Q100 185 200 190 Q280 190 350 194 Q420 194 480 189 Q520 187 560 189" fill="none" stroke="#93C5FD" strokeWidth="1.5" />
              {/* Palm Jumeirah outline */}
              <ellipse cx="128" cy="158" rx="26" ry="16" fill="#DBEAFE" className="dark:fill-[#0c1a2e]" opacity="0.7" />
              <path d="M118 172 Q128 188 138 172" fill="none" stroke="#93C5FD" strokeWidth="1.5" />
              {/* Grid */}
              {[140,280,420].map(x => <line key={`gx-${x}`} x1={x} y1="0" x2={x} y2="340" stroke="rgba(0,0,0,0.03)" strokeWidth="1" />)}
              {[100,200,300].map(y => <line key={`gy-${y}`} x1="0" y1={y} x2="560" y2={y} stroke="rgba(0,0,0,0.03)" strokeWidth="1" />)}
              {/* Area circles */}
              {areaRankings.map(a => {
                const r = Math.max(11, Math.sqrt(a.txns / Math.PI) * 1.35);
                const isHovered = mapHovered === a.area;
                const isSelected = selectedArea === a.area;
                return (
                  <g key={a.area}
                    onClick={() => setSelectedArea(a.area)}
                    onMouseEnter={() => setMapHovered(a.area)}
                    onMouseLeave={() => setMapHovered(null)}
                    className="cursor-pointer"
                  >
                    {isHovered && <circle cx={a.mx} cy={a.my} r={r + 10} fill="#059669" opacity={0.12} />}
                    {isSelected && <circle cx={a.mx} cy={a.my} r={r + 13} fill="none" stroke="#059669" strokeWidth={2} strokeDasharray="4 2" opacity={0.9} />}
                    <circle cx={a.mx} cy={a.my} r={r} fill={isSelected ? "#047857" : "#059669"} opacity={isHovered ? 1 : isSelected ? 0.95 : 0.75} style={{ transition: "all 0.15s" }} />
                    <text x={a.mx} y={a.my + r + 12} textAnchor="middle" fontSize="8.5" fill="#374151" fontWeight="600" className="dark:fill-[#D1FAE5] pointer-events-none">{a.area}</text>
                    <text x={a.mx} y={a.my + 4} textAnchor="middle" fontSize="8" fill="white" fontWeight="700" className="pointer-events-none">{a.psf.toLocaleString()}</text>
                  </g>
                );
              })}
              {/* Legend */}
              <g transform="translate(450,248)">
                <rect x="0" y="0" width="100" height="65" rx="8" fill="white" fillOpacity="0.92" className="dark:fill-[#111827]" />
                <text x="8" y="15" fontSize="8" fontWeight="700" fill="#9CA3AF">LEGEND</text>
                <circle cx="16" cy="30" r="5" fill="#059669" opacity="0.4" /><text x="25" y="34" fontSize="8" fill="#6B7280">Low price</text>
                <circle cx="16" cy="48" r="9" fill="#059669" opacity="0.9" /><text x="29" y="52" fontSize="8" fill="#6B7280">High price</text>
              </g>
            </svg>
            {/* Hover tooltip */}
            {mapHovered && (() => {
              const a = areaRankings.find(x => x.area === mapHovered)!;
              const leftPct = Math.min((a.mx / 560) * 100 + 5, 68);
              const topPct  = Math.max((a.my / 340) * 100 - 20, 2);
              return (
                <div className="absolute z-20 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-white/10 p-3 pointer-events-none min-w-[150px]"
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}>
                  <p className="font-bold text-gray-900 dark:text-white text-sm mb-1">{a.area}</p>
                  <div className="space-y-0.5 text-xs">
                    <p className="text-gray-500 dark:text-gray-400">AED <span className="font-semibold text-gray-800 dark:text-gray-200">{a.psf.toLocaleString()}</span>/sqft</p>
                    <p className="text-gray-500 dark:text-gray-400"><span className="font-semibold text-gray-800 dark:text-gray-200">{a.txns.toLocaleString()}</span> transactions</p>
                    <p className="text-emerald-600 dark:text-emerald-400 font-semibold">+{a.change}% MoM</p>
                    {a.outliers > 0 && <p className="text-amber-600 dark:text-amber-400 font-semibold">⚠ {a.outliers} outlier{a.outliers > 1 ? "s" : ""}</p>}
                  </div>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1.5">Click to open detail view</p>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Area list */}
        <div className="col-span-5 bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-white/8 shadow-sm flex flex-col">
          <div className="px-4 pt-4 pb-3 border-b border-gray-50 dark:border-white/5">
            <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-2.5">All Areas</h4>
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10">
              <Search className="w-3.5 h-3.5 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search areas…" className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-200 outline-none placeholder-gray-400 text-xs" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filtered.map(a => (
              <button key={a.area} onClick={() => setSelectedArea(a.area)} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 transition-colors text-left group">
                <div className="w-8 h-8 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg flex items-center justify-center shrink-0">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-xs text-gray-800 dark:text-gray-200">{a.area}</p>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500">AED {a.psf.toLocaleString()}/sqft · {a.txns} txns</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">+{a.change}%</p>
                  {a.outliers > 0 && <p className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">⚠ {a.outliers}</p>}
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-gray-300 dark:text-gray-600 group-hover:text-gray-500 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Price Predictor Page ─────────────────────────────────────────────────────
function PricePredictorPage({ showToast }: { showToast: (m: string) => void }) {
  const [form, setForm] = useState({ area: "Dubai Marina", type: "Apartment", subType: "2BR", size: "1200", bedrooms: "2", regType: "Ready", month: "December 2024", landmark: "Dubai Marina Mall", status: "Ready" });
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const handlePredict = () => {
    setLoading(true); setSaved(false);
    setTimeout(() => {
      setResult({ psf: 1847, total: 2216400, confidence: 91.4, lower: 1720, upper: 1974, areaMedian: 1800, vsMedian: 2.6 });
      setLoading(false);
    }, 1400);
  };

  const inp = "w-full px-3 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm text-gray-800 dark:text-gray-200 outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all";

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="grid grid-cols-12 gap-6">
        {/* Form */}
        <div className="col-span-5 space-y-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Price Prediction</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">LightGBM model · trained on 47,284 Dubai transactions</p>
          </div>
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8 space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">Area</label>
                <select value={form.area} onChange={e => setForm({...form, area: e.target.value})} className={inp}>
                  {areaRankings.map(a => <option key={a.area}>{a.area}</option>)}
                </select>
              </div>
              <div><label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">Property Type</label>
                <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className={inp}>
                  {["Apartment","Villa","Townhouse","Penthouse","Office","Retail"].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">Sub-Type</label>
                <select value={form.subType} onChange={e => setForm({...form, subType: e.target.value})} className={inp}>
                  {["Studio","1BR","2BR","3BR","4BR","5BR+"].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div><label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">Bedrooms</label>
                <select value={form.bedrooms} onChange={e => setForm({...form, bedrooms: e.target.value})} className={inp}>
                  {["0 (Studio)","1","2","3","4","5+"].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div><label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">Property Size (sqft)</label>
              <input type="number" value={form.size} onChange={e => setForm({...form, size: e.target.value})} className={inp} placeholder="e.g. 1200" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">Registration Type</label>
                <select value={form.regType} onChange={e => setForm({...form, regType: e.target.value})} className={inp}>
                  {["Ready","Off-Plan","Transfer","Gift"].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div><label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">Transaction Month</label>
                <select value={form.month} onChange={e => setForm({...form, month: e.target.value})} className={inp}>
                  {["Jan 2024","Feb 2024","Mar 2024","Apr 2024","May 2024","Jun 2024","Jul 2024","Aug 2024","Sep 2024","Oct 2024","Nov 2024","Dec 2024"].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div><label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">Nearest Landmark</label>
              <input value={form.landmark} onChange={e => setForm({...form, landmark: e.target.value})} className={inp} placeholder="e.g. Dubai Mall…" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">Property Status</label>
              <div className="flex gap-2">
                {["Ready","Off-Plan"].map(s => (
                  <button key={s} onClick={() => setForm({...form, status: s})} className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${form.status===s ? "bg-emerald-600 text-white" : "bg-gray-50 dark:bg-white/5 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-white/10 hover:bg-gray-100"}`}>{s}</button>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={handlePredict} disabled={loading} className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 text-sm">
                {loading ? <><RefreshCw className="w-4 h-4 animate-spin" />Predicting…</> : <><Zap className="w-4 h-4" />Predict Price</>}
              </button>
              <button onClick={() => { setResult(null); setSaved(false); }} title="Reset form" className="px-4 py-2.5 bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 rounded-xl hover:bg-gray-200 dark:hover:bg-white/15 transition-colors flex items-center gap-1.5 text-sm font-medium">
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>
          </div>
        </div>

        {/* Result panel */}
        <div className="col-span-7 space-y-4">
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Prediction Result</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">ML model output · Not an official valuation</p>
          </div>

          {!result && !loading && (
            <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-white/8 flex items-center justify-center" style={{ minHeight: 380 }}>
              <div className="text-center px-8 py-12">
                <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-7 h-7 text-emerald-500" />
                </div>
                <p className="font-semibold text-gray-800 dark:text-gray-200 mb-1">Ready to predict</p>
                <p className="text-sm text-gray-400 dark:text-gray-500">Fill in the property details and click "Predict Price".</p>
              </div>
            </div>
          )}

          {loading && (
            <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-white/8 flex items-center justify-center" style={{ minHeight: 380 }}>
              <div className="text-center">
                <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse">
                  <Cpu className="w-7 h-7 text-emerald-500" />
                </div>
                <p className="font-semibold text-gray-800 dark:text-gray-200 mb-1">Running LightGBM model…</p>
                <p className="text-sm text-gray-400 dark:text-gray-500">Analysing 47,284 comparable transactions</p>
              </div>
            </div>
          )}

          {result && !loading && (
            <div className="space-y-4">
              {/* Hero result */}
              <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 dark:from-emerald-700 dark:to-emerald-900 rounded-2xl p-5 shadow-lg shadow-emerald-200/40 dark:shadow-emerald-900/40">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-emerald-100 text-xs mb-1">Predicted Price per sqft</p>
                    <p className="text-4xl font-bold text-white">AED {result.psf.toLocaleString()}</p>
                    <p className="text-emerald-200 text-xs mt-1">Range: AED {result.lower.toLocaleString()} – {result.upper.toLocaleString()}/sqft</p>
                  </div>
                  <div className="text-right">
                    <p className="text-emerald-100 text-xs mb-1">Estimated Value</p>
                    <p className="text-2xl font-bold text-white">{fmtAED(result.total)}</p>
                    <p className="text-emerald-200 text-xs mt-1">{form.size} sqft × AED {result.psf.toLocaleString()}</p>
                  </div>
                </div>
                {/* Confidence + vs median */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white/10 rounded-xl p-3">
                    <p className="text-emerald-100 text-[10px] mb-1.5">Confidence Level</p>
                    <div className="h-1.5 bg-white/20 rounded-full overflow-hidden mb-1">
                      <div className="h-full bg-white rounded-full" style={{ width: `${result.confidence}%` }} />
                    </div>
                    <p className="text-white font-bold text-sm">{result.confidence}%</p>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3">
                    <p className="text-emerald-100 text-[10px] mb-1">vs. Area Median</p>
                    <p className="text-white font-bold text-sm">+{result.vsMedian}% above</p>
                    <p className="text-emerald-200 text-[10px]">Median: AED {result.areaMedian.toLocaleString()}/sqft</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Feature influence */}
                <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-gray-100 dark:border-white/8">
                  <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-3">Feature Influence</h4>
                  <div className="space-y-2.5">
                    {featureImportance.map(f => (
                      <div key={f.feature}>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-gray-600 dark:text-gray-400 truncate">{f.feature}</span>
                          <span className="font-bold text-gray-800 dark:text-gray-200 ml-2 shrink-0">{f.importance}%</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${f.importance}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Comparables */}
                <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-gray-100 dark:border-white/8">
                  <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-3">Similar Transactions</h4>
                  <div className="space-y-2">
                    {predictorComparables.map(c => (
                      <div key={c.id} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-white/5 rounded-xl">
                        <div>
                          <p className="text-xs font-medium text-gray-800 dark:text-gray-200">{c.type}</p>
                          <p className="text-[10px] text-gray-400 dark:text-gray-500">{c.size.toLocaleString()} sqft · {c.date}</p>
                        </div>
                        <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">AED {c.psf.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-2">Your prediction: <span className="font-semibold text-emerald-600 dark:text-emerald-400">AED {result.psf.toLocaleString()}/sqft</span></p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button onClick={() => { setSaved(true); showToast("Prediction saved to history"); }} className={`flex-1 py-2.5 rounded-2xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${saved ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800" : "bg-emerald-600 hover:bg-emerald-700 text-white"}`}>
                  {saved ? <><CheckCircle className="w-4 h-4" /> Saved</> : <><Bookmark className="w-4 h-4" /> Save Prediction</>}
                </button>
                <button onClick={() => showToast("Prediction result exported as PDF")} className="flex-1 py-2.5 bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 rounded-2xl font-semibold text-sm hover:bg-gray-200 dark:hover:bg-white/15 transition-colors flex items-center justify-center gap-2">
                  <Download className="w-4 h-4" /> Export Result
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Outlier Detail Drawer ────────────────────────────────────────────────────
function OutlierDetailDrawer({ tx, onClose, showToast }: { tx: any; onClose: () => void; showToast: (m: string) => void }) {
  const [reviewed, setReviewed] = useState(false);
  const [showComps, setShowComps] = useState(false);
  const isOutlier = tx.level !== "none";
  const levelCls = tx.level === "high" ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20"
    : tx.level === "medium" ? "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20"
    : "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20";
  const explanations = tx.level === "high" && tx.area === "Palm Jumeirah"
    ? ["Luxury finishes and bespoke interior design", "Waterfront or beachfront position", "Private pool and landscaped grounds", "Unusually large plot for the area", "Possible data entry issue — verify source"]
    : tx.level === "high"
    ? ["Penthouse premium with panoramic views", "Private terrace or rooftop access", "Premium floor level (40th+)", "Limited comparable supply drives price up"]
    : tx.level === "medium"
    ? ["Upper-floor penthouse premium", "Upgraded specs vs comparable units", "Favourable payment plan or completion date"]
    : ["Within normal market range"];
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1" onClick={onClose} />
      <div className="w-[460px] bg-white dark:bg-gray-900 h-full shadow-2xl flex flex-col border-l border-gray-100 dark:border-white/8 overflow-hidden">
        <div className={`px-6 py-4 border-b border-gray-100 dark:border-white/8 flex items-start justify-between ${tx.level==="high"?"bg-red-50/40 dark:bg-red-900/10":tx.level==="medium"?"bg-amber-50/40 dark:bg-amber-900/10":""}`}>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="font-mono text-xs text-gray-400 dark:text-gray-500">{tx.id}</span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${levelCls}`}>
                {tx.level==="high"?"⬤ HIGH":tx.level==="medium"?"◐ MEDIUM":"✓ NORMAL"}
              </span>
            </div>
            <h3 className="font-bold text-gray-900 dark:text-white text-lg leading-tight">{tx.area}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">{tx.type} · {tx.subType} · {tx.size.toLocaleString()} sqft</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors mt-0.5"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {[["Transaction Amount",`AED ${tx.amount.toLocaleString()}`],["Price per sqft",`AED ${tx.psf.toLocaleString()}`],["Area Median PSF",`AED ${tx.areaMedian.toLocaleString()}`]].map(([k,v])=>(
              <div key={k as string} className="bg-gray-50 dark:bg-white/5 rounded-2xl p-3">
                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-wide mb-1">{k}</p>
                <p className="text-base font-bold text-gray-900 dark:text-white">{v}</p>
              </div>
            ))}
            <div className={`rounded-2xl p-3 ${tx.level==="high"?"bg-red-50 dark:bg-red-900/20":tx.level==="medium"?"bg-amber-50 dark:bg-amber-900/20":"bg-emerald-50 dark:bg-emerald-900/20"}`}>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-wide mb-1">Deviation</p>
              <p className={`text-base font-bold ${tx.level==="high"?"text-red-600 dark:text-red-400":tx.level==="medium"?"text-amber-600 dark:text-amber-400":"text-emerald-600 dark:text-emerald-400"}`}>{tx.deviation>0?"+":""}{tx.deviation.toFixed(1)}%</p>
            </div>
          </div>
          {/* Score */}
          <div className="bg-gray-50 dark:bg-white/5 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-gray-600 dark:text-gray-400">Outlier Score</p>
              <span className={`text-sm font-bold ${tx.score>=80?"text-red-600 dark:text-red-400":tx.score>=50?"text-amber-600 dark:text-amber-400":"text-emerald-600 dark:text-emerald-400"}`}>{tx.score} / 100</span>
            </div>
            <div className="h-2 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${tx.score>=80?"bg-red-500":tx.score>=50?"bg-amber-500":"bg-emerald-500"}`} style={{width:`${tx.score}%`}} />
            </div>
          </div>
          {/* Why flagged */}
          {isOutlier && (
            <div>
              <p className="text-xs font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5 text-amber-500" />Why flagged</p>
              <div className={`rounded-2xl p-3.5 text-sm leading-relaxed border ${tx.level==="high"?"bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-800/30 text-red-800 dark:text-red-300":"bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-800/30 text-amber-800 dark:text-amber-300"}`}>{tx.reason}</div>
            </div>
          )}
          {/* Explanations */}
          <div>
            <p className="text-xs font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-1.5"><Info className="w-3.5 h-3.5 text-blue-500" />Possible explanations</p>
            <div className="space-y-1.5">
              {explanations.map((e,i)=>(
                <div key={i} className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-white/5 rounded-xl px-3 py-2">
                  <span className="text-gray-300 dark:text-gray-600 mt-0.5">→</span>{e}
                </div>
              ))}
            </div>
          </div>
          {/* Recommended action */}
          <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/30 rounded-2xl p-3.5">
            <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-1 flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5" />Recommended Action</p>
            <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">{isOutlier?"Review manually before including in pricing analysis or model training. Cross-check with DLD source records and verify property description.":"No action required — within normal market parameters."}</p>
          </div>
          {/* Comparables */}
          {tx.area === "Palm Jumeirah" && (
            <div>
              <button onClick={()=>setShowComps(v=>!v)} className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline">
                <BarChart2 className="w-3.5 h-3.5" />{showComps?"Hide":"View"} Similar Palm Jumeirah Transactions<ChevronRight className={`w-3.5 h-3.5 transition-transform ${showComps?"rotate-90":""}`} />
              </button>
              {showComps && (
                <div className="mt-2 bg-gray-50 dark:bg-white/5 rounded-2xl overflow-hidden border border-gray-100 dark:border-white/8">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-white/8">
                        {["Sub-Type","Size","AED/sqft",""].map(h=><th key={h} className="text-left py-2 px-3 text-[10px] font-semibold text-gray-400">{h}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {pjComparables.map(c=>(
                        <tr key={c.id} className={`border-t border-gray-100 dark:border-white/5 ${c.level!=="none"?"bg-red-50/50 dark:bg-red-900/10":""}`}>
                          <td className="py-2 px-3 font-medium text-gray-700 dark:text-gray-300">{c.subType}</td>
                          <td className="py-2 px-3 font-mono text-gray-500">{c.size.toLocaleString()}</td>
                          <td className={`py-2 px-3 font-bold font-mono ${c.level!=="none"?"text-red-600 dark:text-red-400":"text-gray-800 dark:text-gray-200"}`}>{c.psf.toLocaleString()}</td>
                          <td className="py-2 px-3">{c.level!=="none"?<span className="px-1.5 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded text-[10px] font-bold">FLAGGED</span>:<span className="text-emerald-600 dark:text-emerald-400 text-[10px]">Normal</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="text-[10px] text-gray-400 px-3 py-2">Area median: AED 2,700/sqft</p>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="p-5 border-t border-gray-100 dark:border-white/8 space-y-2">
          {reviewed
            ? <div className="flex items-center gap-2 py-2.5 justify-center text-sm font-semibold text-emerald-600 dark:text-emerald-400"><CheckCircle className="w-4 h-4" />Marked as Reviewed</div>
            : <button onClick={()=>{setReviewed(true);showToast("Transaction marked as reviewed");}} className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"><Check className="w-4 h-4" />Mark Reviewed</button>}
          <div className="flex gap-2">
            <button onClick={()=>showToast("Case exported as PDF")} className="flex-1 py-2.5 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5"><Download className="w-3.5 h-3.5" />Export Case</button>
            <button onClick={()=>setShowComps(true)} className="flex-1 py-2.5 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5"><BarChart2 className="w-3.5 h-3.5" />Comparables</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Outlier Detection Page ───────────────────────────────────────────────────
function OutlierDetectionPage({ filters, showToast }: { filters: Filters; showToast: (m: string) => void }) {
  const [activeTab, setActiveTab] = useState<"flagged"|"all"|"high"|"medium"|"ready"|"offplan">("flagged");
  const [outlierLevel, setOutlierLevel] = useState("All");
  const [search, setSearch] = useState("");
  const [detailTxn, setDetailTxn] = useState<any>(null);
  const [hovered, setHovered] = useState<string|null>(null);

  const counts = { total: outlierData.length, flagged: outlierData.filter(t=>t.level!=="none").length, high: outlierData.filter(t=>t.level==="high").length, medium: outlierData.filter(t=>t.level==="medium").length };
  const highestDev = Math.max(...outlierData.map(t=>Math.abs(t.deviation)));
  const highestPsf = Math.max(...outlierData.map(t=>t.psf));

  const filtered = outlierData.filter(t => {
    const ms = !search || t.area.toLowerCase().includes(search.toLowerCase()) || t.id.toLowerCase().includes(search.toLowerCase());
    const ma = filters.area === "All Areas" || t.area === filters.area;
    const mt = filters.propertyType === "All Types" || t.type === filters.propertyType;
    const mTab = activeTab==="all"?true:activeTab==="flagged"?t.level!=="none":activeTab==="high"?t.level==="high":activeTab==="medium"?t.level==="medium":activeTab==="ready"?t.regType==="Ready":t.regType==="Off-Plan";
    const ml = outlierLevel==="All"?true:outlierLevel==="High"?t.level==="high":outlierLevel==="Medium"?t.level==="medium":true;
    return ms && ma && mt && mTab && ml;
  });

  const chartData = outlierData.map(t => ({
    name: t.id.replace("TXN-","#"),
    psf: t.psf, median: t.areaMedian, level: t.level,
    fill: t.level==="high"?"#EF4444":t.level==="medium"?"#F59E0B":"#6EE7B7",
  }));

  const rowBg = (l: string) => l==="high"?"bg-red-50/50 dark:bg-red-900/10 hover:bg-red-50 dark:hover:bg-red-900/15":l==="medium"?"bg-amber-50/40 dark:bg-amber-900/8 hover:bg-amber-50 dark:hover:bg-amber-900/12":"hover:bg-gray-50/70 dark:hover:bg-white/4";

  const tabs: {id:typeof activeTab;label:string;count?:number}[] = [
    {id:"flagged",label:"Flagged",count:counts.flagged},{id:"all",label:"All",count:counts.total},
    {id:"high",label:"High Risk",count:counts.high},{id:"medium",label:"Medium Risk",count:counts.medium},
    {id:"ready",label:"Ready"},{id:"offplan",label:"Off-Plan"},
  ];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-7 pt-5 pb-0">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Outlier Detection</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              {counts.total} checked · <span className="text-amber-600 dark:text-amber-400 font-semibold">{counts.flagged} outliers detected</span> · Dec 2024
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-2xl">Transactions are flagged when price/sqft is unusually high or low vs. similar properties in the same area and type, based on the LightGBM model's distribution analysis.</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button onClick={()=>showToast("Outlier report exported")} className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 rounded-xl text-sm hover:bg-gray-50 transition-colors shadow-sm"><Download className="w-3.5 h-3.5" />Export</button>
            <button onClick={()=>showToast("View saved")} className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 rounded-xl text-sm hover:bg-gray-50 transition-colors shadow-sm"><Bookmark className="w-3.5 h-3.5" />Save View</button>
          </div>
        </div>
        {/* Filters */}
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-gray-800/60 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm">
            <Search className="w-3.5 h-3.5 text-gray-400" />
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by area or ID…" className="bg-transparent text-sm text-gray-800 dark:text-gray-200 outline-none placeholder-gray-400 w-40" />
          </div>
          <div className="flex items-center p-0.5 bg-gray-100 dark:bg-white/8 rounded-xl">
            {["All","Medium","High"].map(l=>(
              <button key={l} onClick={()=>setOutlierLevel(l)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${outlierLevel===l?l==="High"?"bg-red-500 text-white shadow-sm":l==="Medium"?"bg-amber-500 text-white shadow-sm":"bg-white dark:bg-gray-700 text-gray-800 dark:text-white shadow-sm":"text-gray-500 dark:text-gray-400"}`}>
                {l==="All"?"All Levels":`${l} Risk`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-7 space-y-4">
        {/* KPIs */}
        <div className="grid grid-cols-5 gap-3">
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-gray-100 dark:border-white/8 shadow-sm">
            <div className="w-8 h-8 bg-gray-100 dark:bg-white/8 rounded-xl flex items-center justify-center mb-3"><Activity className="w-4 h-4 text-gray-500 dark:text-gray-400" /></div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{counts.total}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Transactions Analysed</p>
          </div>
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-amber-100 dark:border-amber-800/30 shadow-sm">
            <div className="w-8 h-8 bg-amber-50 dark:bg-amber-900/30 rounded-xl flex items-center justify-center mb-3"><AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" /></div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{counts.flagged}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Outliers Found</p>
            <p className="text-[10px] text-amber-600 dark:text-amber-400">{counts.high} high · {counts.medium} medium</p>
          </div>
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-red-100 dark:border-red-800/30 shadow-sm">
            <div className="w-8 h-8 bg-red-50 dark:bg-red-900/20 rounded-xl flex items-center justify-center mb-3"><TrendingUp className="w-4 h-4 text-red-500 dark:text-red-400" /></div>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">+{highestDev.toFixed(0)}%</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Highest Deviation</p>
          </div>
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-gray-100 dark:border-white/8 shadow-sm">
            <div className="w-8 h-8 bg-gray-100 dark:bg-white/8 rounded-xl flex items-center justify-center mb-3"><DollarSign className="w-4 h-4 text-gray-500 dark:text-gray-400" /></div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">{highestPsf.toLocaleString()}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Highest AED/sqft</p>
            <p className="text-[10px] text-gray-400">Palm Jumeirah Villa</p>
          </div>
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-gray-100 dark:border-white/8 shadow-sm">
            <div className="w-8 h-8 bg-orange-50 dark:bg-orange-900/20 rounded-xl flex items-center justify-center mb-3"><MapPin className="w-4 h-4 text-orange-500 dark:text-orange-400" /></div>
            <p className="text-base font-bold text-gray-900 dark:text-white leading-tight">Palm Jumeirah</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Most Flagged Area</p>
            <p className="text-[10px] text-orange-600 dark:text-orange-400">2 of {counts.flagged} outliers</p>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-8 bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white text-sm">Price/sqft vs. Area Median</h4>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Each bar = one transaction · Gray = area median · Color = outlier level</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-gray-500">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-[#6EE7B7] inline-block" />Normal</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-amber-400 inline-block" />Medium</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-red-500 inline-block" />High</span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={chartData} barGap={1} barCategoryGap="16%">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} tickFormatter={v=>`${v.toLocaleString()}`} />
                <Tooltip content={({ active, payload, label }: any) => {
                  if (!active||!payload?.length) return null;
                  const d = payload[0]?.payload;
                  return (
                    <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-white/10 rounded-xl shadow-xl p-3 text-xs">
                      <p className="font-semibold text-gray-700 dark:text-gray-200 mb-1">{label}</p>
                      <p className="text-gray-600 dark:text-gray-400">Actual: <span className="font-bold">{payload[0]?.value?.toLocaleString()}</span></p>
                      <p className="text-gray-600 dark:text-gray-400">Median: <span className="font-bold">{payload[1]?.value?.toLocaleString()}</span></p>
                      {d?.level!=="none"&&<p className={`font-bold mt-0.5 ${d?.level==="high"?"text-red-500":"text-amber-500"}`}>⚠ {d?.level?.toUpperCase()}</p>}
                    </div>
                  );
                }} />
                <Bar key="outlier-psf-bar" dataKey="psf" name="Price/sqft" radius={[4,4,0,0]}>
                  {chartData.map(d=><Cell key={`cell-psf-${d.name}`} fill={d.fill} />)}
                </Bar>
                <Bar key="outlier-med-bar" dataKey="median" name="Area Median" fill="#E5E7EB" radius={[4,4,0,0]} opacity={0.7} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="col-span-4 bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8 shadow-sm flex flex-col">
            <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-4">Outlier Breakdown</h4>
            <div className="space-y-3 flex-1">
              {[{label:"Normal",count:outlierData.filter(t=>t.level==="none").length,color:"#6EE7B7",bg:"bg-emerald-50 dark:bg-emerald-900/20",text:"text-emerald-700 dark:text-emerald-400"},
                {label:"Medium",count:counts.medium,color:"#F59E0B",bg:"bg-amber-50 dark:bg-amber-900/20",text:"text-amber-700 dark:text-amber-400"},
                {label:"High Outlier",count:counts.high,color:"#EF4444",bg:"bg-red-50 dark:bg-red-900/20",text:"text-red-700 dark:text-red-400"}]
                .map(b=>(
                  <div key={b.label} className={`${b.bg} rounded-2xl p-3.5`}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-xs font-semibold ${b.text}`}>{b.label}</span>
                      <span className={`text-xl font-bold ${b.text}`}>{b.count}</span>
                    </div>
                    <div className="h-1.5 bg-white/50 dark:bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{background:b.color,width:`${(b.count/counts.total)*100}%`}} />
                    </div>
                    <p className="text-[10px] mt-1" style={{color:b.color}}>{((b.count/counts.total)*100).toFixed(0)}% of transactions</p>
                  </div>
                ))}
            </div>
            <div className="mt-3 pt-3 border-t border-gray-100 dark:border-white/8">
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-0.5">Most common reason</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">Price per sqft above area median</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-gray-100 dark:border-white/8">
          {tabs.map(tab=>(
            <button key={tab.id} onClick={()=>setActiveTab(tab.id)} className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-all -mb-px ${activeTab===tab.id?"border-emerald-600 text-emerald-700 dark:text-emerald-400":"border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"}`}>
              {tab.label}
              {tab.count!==undefined&&<span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${activeTab===tab.id?"bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400":"bg-gray-100 dark:bg-white/10 text-gray-500"}`}>{tab.count}</span>}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-white/8 shadow-sm overflow-hidden mb-6">
          <div className="overflow-x-auto">
            <table className="w-full" style={{minWidth:1100}}>
              <thead>
                <tr className="bg-gray-50/80 dark:bg-white/3 border-b border-gray-100 dark:border-white/8">
                  {["TXN ID","Date","Area","Type","Sub-Type","Size","Amount (AED)","AED/sqft","Area Median","Deviation","Score","Reason","Status"].map(h=>(
                    <th key={h} className="text-left py-3 px-3.5 text-[11px] font-semibold text-gray-400 dark:text-gray-500 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(tx=>(
                  <tr key={tx.id} onClick={()=>setDetailTxn(tx)} onMouseEnter={()=>setHovered(tx.id)} onMouseLeave={()=>setHovered(null)}
                    className={`border-t border-gray-50 dark:border-white/5 cursor-pointer transition-colors ${rowBg(tx.level)}`} style={{height:78}}>
                    <td className="py-3 px-3.5 font-mono text-[11px] text-gray-400 dark:text-gray-500">{tx.id}</td>
                    <td className="py-3 px-3.5 font-mono text-[11px] text-gray-500 dark:text-gray-400 whitespace-nowrap">{tx.date}</td>
                    <td className="py-3 px-3.5"><p className="text-sm font-semibold text-gray-800 dark:text-gray-200 whitespace-nowrap">{tx.area}</p><p className="text-[10px] text-gray-400 dark:text-gray-500">{tx.regType}</p></td>
                    <td className="py-3 px-3.5 text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">{tx.type}</td>
                    <td className="py-3 px-3.5 text-xs text-gray-500 dark:text-gray-500">{tx.subType}</td>
                    <td className="py-3 px-3.5 font-mono text-[11px] text-gray-500 dark:text-gray-400 whitespace-nowrap">{tx.size.toLocaleString()}</td>
                    <td className="py-3 px-3.5 font-mono text-[11px] font-semibold text-gray-800 dark:text-gray-200 whitespace-nowrap">{tx.amount.toLocaleString()}</td>
                    <td className="py-3 px-3.5"><span className={`font-mono text-sm font-bold ${tx.level==="high"?"text-red-600 dark:text-red-400":tx.level==="medium"?"text-amber-600 dark:text-amber-400":"text-gray-800 dark:text-gray-200"}`}>{tx.psf.toLocaleString()}</span></td>
                    <td className="py-3 px-3.5 font-mono text-[11px] text-gray-500 dark:text-gray-400">{tx.areaMedian.toLocaleString()}</td>
                    <td className="py-3 px-3.5"><span className={`text-sm font-bold tabular-nums ${tx.deviation>30?"text-red-600 dark:text-red-400":tx.deviation>10?"text-amber-600 dark:text-amber-400":"text-emerald-600 dark:text-emerald-400"}`}>{tx.deviation>=0?"+":""}{tx.deviation.toFixed(1)}%</span></td>
                    <td className="py-3 px-3.5"><div className="flex items-center gap-1.5"><div className="w-10 h-1.5 bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden"><div className={`h-full rounded-full ${tx.score>=80?"bg-red-500":tx.score>=50?"bg-amber-400":"bg-emerald-400"}`} style={{width:`${tx.score}%`}} /></div><span className="text-[11px] font-bold text-gray-600 dark:text-gray-400">{tx.score}</span></div></td>
                    <td className="py-3 px-3.5" style={{maxWidth:190}}><p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed line-clamp-2">{tx.reason}</p></td>
                    <td className="py-3 px-3.5">
                      <div className="flex items-center gap-1.5">
                        {tx.level==="high"?<span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-[11px] font-bold rounded-lg whitespace-nowrap">⬤ High</span>:tx.level==="medium"?<span className="px-2 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-[11px] font-bold rounded-lg whitespace-nowrap">◐ Medium</span>:<span className="px-2 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold rounded-lg">✓</span>}
                        {hovered===tx.id&&tx.level!=="none"&&<button className="px-2 py-1 bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-[11px] font-semibold rounded-lg whitespace-nowrap hover:bg-gray-700 transition-colors">Investigate</button>}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length===0&&<tr><td colSpan={13} className="py-12 text-center text-sm text-gray-400">No transactions match current filters.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-gray-50 dark:border-white/5 flex items-center justify-between">
            <span className="text-xs text-gray-400 dark:text-gray-500">Showing {filtered.length} of {outlierData.length} · Click any row to investigate</span>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">{counts.flagged} require review</span>
          </div>
        </div>
      </div>
      {detailTxn && <OutlierDetailDrawer tx={detailTxn} onClose={()=>setDetailTxn(null)} showToast={showToast} />}
    </div>
  );
}

// ─── Model Performance Page ───────────────────────────────────────────────────
function ModelPerformancePage({ setShowRetrain, showToast }: { setShowRetrain: (v: boolean) => void; showToast: (m: string) => void }) {
  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Model Performance</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">LightGBM Gradient Booster · v2.3.1 · Last trained Dec 12, 2024</p>
        </div>
        <button onClick={() => setShowRetrain(true)} className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors">
          <RefreshCw className="w-4 h-4" /> Retrain Model
        </button>
      </div>

      {/* Metadata */}
      <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8 shadow-sm">
        <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-4">Training Summary</h4>
        <div className="grid grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: "Model",           value: "LightGBM v3.3.5" },
            { label: "Version",         value: "v2.3.1"           },
            { label: "Target Variable", value: "AED / sqft"        },
            { label: "Training Records",value: "47,284"           },
            { label: "Train / Test",    value: "80% / 20%"        },
            { label: "Features",        value: "23 variables"     },
          ].map(m => (
            <div key={m.label}>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-wide mb-0.5">{m.label}</p>
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{m.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "R² Score",        value: "0.923", sub: "↑ from 0.891 (prev.)", color: "text-emerald-600 dark:text-emerald-400" },
          { label: "MAE (AED/sqft)",  value: "87.4",  sub: "Mean Absolute Error",   color: "text-emerald-600 dark:text-emerald-400" },
          { label: "RMSE",            value: "124.8", sub: "Root Mean Sq. Error",   color: "text-emerald-600 dark:text-emerald-400" },
          { label: "MAPE",            value: "5.8%",  sub: "Mean Abs. % Error",     color: "text-emerald-600 dark:text-emerald-400" },
        ].map(m => (
          <div key={m.label} className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-gray-100 dark:border-white/8 shadow-sm">
            <p className="text-xs text-gray-400 dark:text-gray-500 font-medium mb-1">{m.label}</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{m.value}</p>
            <p className={`text-xs font-medium mt-0.5 ${m.color}`}>{m.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-5">
        {/* Scatter */}
        <div className="col-span-6 bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8">
          <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-1">Predicted vs. Actual</h4>
          <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">AED/sqft · dashed = perfect prediction line</p>
          <ResponsiveContainer width="100%" height={220}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
              <XAxis dataKey="actual"    name="Actual"    type="number" tick={{fontSize:10,fill:"#9CA3AF"}} label={{value:"Actual (AED/sqft)",position:"insideBottom",offset:-5,fontSize:10,fill:"#9CA3AF"}} />
              <YAxis dataKey="predicted" name="Predicted" type="number" tick={{fontSize:10,fill:"#9CA3AF"}} label={{value:"Predicted",angle:-90,position:"insideLeft",fontSize:10,fill:"#9CA3AF"}} />
              <ReferenceLine segment={[{x:700,y:700},{x:4300,y:4300}]} stroke="#D1FAE5" strokeDasharray="5 3" strokeWidth={1.5} label={{value:"Perfect",position:"insideTopRight",fontSize:9,fill:"#6EE7B7"}} />
              <Tooltip content={<ChartTooltip />} />
              <Scatter key="model-scatter" name="Predictions" data={predVsActual} fill="#059669" opacity={0.75} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        {/* Error dist */}
        <div className="col-span-6 bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8">
          <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-1">Error Distribution</h4>
          <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">Percentage error across validation set</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={errorDist}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
              <XAxis dataKey="range" tick={{fontSize:10,fill:"#9CA3AF"}} axisLine={false} tickLine={false} />
              <YAxis tick={{fontSize:10,fill:"#9CA3AF"}} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Bar key="err-dist-bar" dataKey="count" name="Count" fill="#059669" radius={[5,5,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Feature importance */}
      <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-5 border border-gray-100 dark:border-white/8">
        <h4 className="font-semibold text-gray-900 dark:text-white mb-4 text-sm">Feature Importance</h4>
        <div className="space-y-3.5">
          {featureImportance.map(f => (
            <div key={f.feature} className="flex items-center gap-4">
              <span className="text-sm text-gray-600 dark:text-gray-400 w-44 shrink-0">{f.feature}</span>
              <div className="flex-1 h-2.5 bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{width:`${f.importance}%`}} />
              </div>
              <span className="text-sm font-bold text-gray-800 dark:text-gray-200 w-12 text-right">{f.importance}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Disclaimer */}
      <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/30 rounded-2xl p-4 flex gap-3">
        <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
          <span className="font-semibold">Disclaimer:</span> Model predictions are statistical estimates for market analysis purposes and are not official property valuations. Predictions should not be used as the sole basis for investment or legal decisions. Always verify with certified appraisers and DLD records.
        </p>
      </div>
    </div>
  );
}

// ─── Reports Library Page ─────────────────────────────────────────────────────
function ReportsLibraryPage({ showToast }: { showToast: (m: string) => void }) {
  const [renaming, setRenaming] = useState<string|null>(null);
  const [deleted, setDeleted] = useState<string[]>([]);
  const visible = libDocuments.filter(d => !deleted.includes(d.id));
  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div><h2 className="text-xl font-bold text-gray-900 dark:text-white">Reports Library</h2><p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Exported reports and data files</p></div>
        <button onClick={()=>showToast("File upload dialog opened")} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-colors"><Upload className="w-4 h-4" />Upload File</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {visible.map(doc=>(
          <div key={doc.id} className="bg-white dark:bg-gray-800/60 rounded-2xl p-4 border border-gray-100 dark:border-white/8 shadow-sm hover:shadow-md transition-shadow flex items-center gap-4">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${doc.type==="PDF"?"bg-red-50 dark:bg-red-900/20":"bg-blue-50 dark:bg-blue-900/20"}`}>
              <FileText className={`w-5 h-5 ${doc.type==="PDF"?"text-red-500 dark:text-red-400":"text-blue-500 dark:text-blue-400"}`} />
            </div>
            <div className="flex-1 min-w-0">
              {renaming===doc.id
                ? <input autoFocus defaultValue={doc.name} onBlur={()=>setRenaming(null)} onKeyDown={e=>e.key==="Enter"&&setRenaming(null)} className="w-full text-sm font-medium bg-gray-50 dark:bg-white/10 border border-emerald-400 rounded-lg px-2 py-0.5 outline-none text-gray-800 dark:text-gray-200" />
                : <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{doc.name}</p>}
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{doc.type} · {doc.size} · {doc.date}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={()=>showToast(`${doc.name} downloaded`)} className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-gray-600 transition-colors"><Download className="w-3.5 h-3.5" /></button>
              <button onClick={()=>showToast("Preview opened")} className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-gray-600 transition-colors"><Eye className="w-3.5 h-3.5" /></button>
              <button onClick={()=>setRenaming(doc.id)} className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-gray-600 transition-colors"><Edit2 className="w-3.5 h-3.5" /></button>
              <button onClick={()=>{setDeleted([...deleted,doc.id]);showToast("File deleted");}} className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        ))}
        {visible.length===0&&<div className="col-span-2 bg-white dark:bg-gray-800/60 rounded-2xl p-12 border border-gray-100 dark:border-white/8 text-center"><FileText className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" /><p className="text-gray-400 dark:text-gray-500">No files. Upload or generate a report.</p></div>}
      </div>
    </div>
  );
}

// ─── History Page ─────────────────────────────────────────────────────────────
function HistoryPage({ setPage }: { setPage: (p: Page) => void }) {
  const icons: Record<string,React.ElementType> = { refresh:RefreshCw, prediction:Sparkles, upload:Upload, report:FileText, model:Cpu, analysis:BarChart2 };
  const colors: Record<string,string> = {
    refresh:"bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400",
    prediction:"bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
    upload:"bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400",
    report:"bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400",
    model:"bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400",
    analysis:"bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400",
  };
  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-5">
      <div><h2 className="text-xl font-bold text-gray-900 dark:text-white">Activity History</h2><p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Past analyses, predictions, and system events</p></div>
      <div className="space-y-2.5">
        {historyItems.map(item=>{
          const Icon = icons[item.type]||Clock;
          const colorCls = colors[item.type]||"bg-gray-50 dark:bg-white/5 text-gray-500";
          return (
            <button key={item.id} onClick={()=>setPage(item.page)} className="w-full flex items-center gap-4 p-4 bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-white/8 hover:border-emerald-200 dark:hover:border-emerald-800 hover:shadow-sm transition-all text-left">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${colorCls}`}><Icon className="w-4.5 h-4.5" style={{width:18,height:18}} /></div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-gray-800 dark:text-gray-200">{item.title}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{item.detail}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-gray-400 dark:text-gray-500">{item.time}</span>
                <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Upload Modal ─────────────────────────────────────────────────────────────
function UploadModal({ onClose, setPage, showToast }: { onClose: () => void; setPage: (p: Page) => void; showToast: (m: string) => void }) {
  const [step, setStep] = useState<"idle"|"selected"|"preview"|"importing"|"success">("idle");
  const [fileName, setFileName] = useState("");

  const handleFilePick = () => { setFileName("transactions_dec_2024.csv"); setStep("selected"); };
  const handleValidate = () => { setStep("preview"); };
  const handleImport  = () => { setStep("importing"); setTimeout(()=>setStep("success"),2000); };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{background:"rgba(0,0,0,0.5)"}}>
      <div className="bg-white dark:bg-gray-900 rounded-3xl p-7 w-full max-w-xl mx-4 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-5 right-5 w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"><X className="w-4 h-4" /></button>

        {step==="success" ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-900/30 rounded-3xl flex items-center justify-center mx-auto mb-4"><CheckCircle className="w-8 h-8 text-emerald-600 dark:text-emerald-400" /></div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Import Successful!</h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-1">{fileName}</p>
            <p className="text-emerald-600 dark:text-emerald-400 font-semibold text-sm mb-6">5,847 records imported · 4 outliers detected</p>
            <div className="flex gap-3">
              <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 rounded-xl text-sm hover:bg-gray-50 transition-colors">Close</button>
              <button onClick={()=>{onClose();showToast("Dashboard refreshed with new data");setPage("dashboard");}} className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors">Go to Dashboard →</button>
            </div>
          </div>
        ) : step==="importing" ? (
          <div className="text-center py-8">
            <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/30 rounded-3xl flex items-center justify-center mx-auto mb-4 animate-pulse"><Database className="w-7 h-7 text-emerald-600" /></div>
            <p className="font-bold text-gray-900 dark:text-white mb-2">Importing data…</p>
            <div className="space-y-2 text-left bg-gray-50 dark:bg-white/5 rounded-2xl p-3 mt-4">
              {["Parsing 5,847 rows","Validating field types","Running outlier detection","Updating model training set"].map((s,i)=>(
                <div key={s} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-500 animate-spin shrink-0" />{s}
                </div>
              ))}
            </div>
          </div>
        ) : step==="preview" ? (
          <>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Column Mapping</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Review detected columns before importing</p>
            <div className="bg-gray-50 dark:bg-white/5 rounded-2xl overflow-hidden border border-gray-100 dark:border-white/8 mb-4">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-white/8 bg-gray-100 dark:bg-white/8">
                    {["CSV Column","Maps To","Status"].map(h=><th key={h} className="text-left py-2.5 px-4 text-[11px] font-semibold text-gray-500 dark:text-gray-400">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {csvColumns.map(c=>(
                    <tr key={c.col} className="border-t border-gray-100 dark:border-white/5">
                      <td className="py-2.5 px-4 font-mono text-gray-600 dark:text-gray-400">{c.col}</td>
                      <td className="py-2.5 px-4 font-semibold text-gray-800 dark:text-gray-200">{c.mapped}</td>
                      <td className="py-2.5 px-4">
                        {c.status==="ok"?<span className="text-emerald-600 dark:text-emerald-400 font-semibold">✓ Mapped</span>
                        :c.status==="optional"?<span className="text-amber-600 dark:text-amber-400">Optional</span>
                        :<span className="text-gray-400 dark:text-gray-500">Ignored</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30 rounded-xl p-3 mb-5 flex gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-xs text-emerald-700 dark:text-emerald-300">8 of 10 columns mapped · Ready to import 5,847 records</p>
            </div>
            <div className="flex gap-3">
              <button onClick={()=>setStep("selected")} className="flex-1 py-2.5 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 rounded-xl text-sm hover:bg-gray-50 transition-colors">Back</button>
              <button onClick={handleImport} className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors">Import 5,847 Records</button>
            </div>
          </>
        ) : (
          <>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Upload Transaction Data</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">Upload a CSV file exported from DLD or any property system</p>
            {step==="idle" && (
              <div onClick={handleFilePick} className="border-2 border-dashed border-gray-200 dark:border-white/15 rounded-2xl p-10 text-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10 transition-all group mb-5">
                <div className="w-12 h-12 bg-gray-50 dark:bg-white/5 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-900/30 rounded-2xl flex items-center justify-center mx-auto mb-3 transition-colors">
                  <Upload className="w-6 h-6 text-gray-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
                </div>
                <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1">Drop CSV file here or click to browse</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">Supports .csv · Max 50 MB · Required columns: area, type, size, amount</p>
              </div>
            )}
            {step==="selected" && (
              <div className="border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-900/10 rounded-2xl p-4 mb-5 flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center shrink-0"><Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /></div>
                <div className="flex-1"><p className="font-semibold text-sm text-gray-800 dark:text-gray-200">{fileName}</p><p className="text-xs text-gray-400 dark:text-gray-500">5,847 rows detected · 1.8 MB</p></div>
                <button onClick={()=>setStep("idle")} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
              </div>
            )}
            <div className="flex gap-3">
              <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">Cancel</button>
              {step==="selected"
                ? <button onClick={handleValidate} className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors">Preview Columns →</button>
                : <button onClick={handleFilePick} className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors">Browse Files</button>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Notifications Drawer ─────────────────────────────────────────────────────
function NotificationsDrawer({ onClose }: { onClose: () => void }) {
  const icons: Record<string,React.ElementType> = { warning:AlertTriangle, success:CheckCircle, info:Info };
  const colors: Record<string,string> = {
    warning:"bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400",
    success:"bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
    info:"bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400",
  };
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1" onClick={onClose} />
      <div className="w-96 bg-white dark:bg-gray-900 h-full shadow-2xl flex flex-col border-l border-gray-100 dark:border-white/8">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/8">
          <h3 className="font-bold text-gray-900 dark:text-white">Notifications</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {notifications.map(n=>{
            const Icon = icons[n.type]||Info;
            return (
              <div key={n.id} className={`flex gap-3 p-3 rounded-2xl ${n.unread?"bg-gray-50 dark:bg-white/5":""}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${colors[n.type]}`}><Icon className="w-4.5 h-4.5" style={{width:18,height:18}} /></div>
                <div className="flex-1">
                  <p className={`text-sm font-medium ${n.unread?"text-gray-900 dark:text-white":"text-gray-700 dark:text-gray-300"}`}>{n.title}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 leading-relaxed">{n.detail}</p>
                  <p className="text-xs text-gray-300 dark:text-gray-600 mt-1">{n.time}</p>
                </div>
                {n.unread && <div className="w-2 h-2 bg-emerald-500 rounded-full shrink-0 mt-1.5" />}
              </div>
            );
          })}
        </div>
        <div className="p-4 border-t border-gray-100 dark:border-white/8">
          <button className="w-full py-2.5 text-sm text-emerald-600 dark:text-emerald-400 font-medium hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-xl transition-colors">Mark all as read</button>
        </div>
      </div>
    </div>
  );
}

// ─── Search Overlay ───────────────────────────────────────────────────────────
function SearchOverlay({ onClose, setPage }: { onClose: () => void; setPage: (p: Page) => void }) {
  const [q, setQ] = useState("");
  const results = [
    { label: "Dubai Marina",            sub: "Area · 892 transactions",      page: "area-insights"     as Page },
    { label: "Monthly Market Summary",  sub: "Report · Dec 2024",            page: "reports"           as Page },
    { label: "Price Prediction",        sub: "Tool · LightGBM model",        page: "price-predictor"   as Page },
    { label: "TXN-009 — Marina Penthouse Outlier", sub: "Outlier · +147%",   page: "transactions"      as Page },
    { label: "Model Performance",       sub: "Dashboard · R² 0.923",         page: "model-performance" as Page },
    { label: "Outlier Detection",       sub: "4 flagged transactions",        page: "transactions"      as Page },
  ].filter(r => !q || r.label.toLowerCase().includes(q.toLowerCase()) || r.sub.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh]" style={{background:"rgba(0,0,0,0.5)"}} onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-3xl w-full max-w-xl mx-4 shadow-2xl overflow-hidden" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 dark:border-white/8">
          <Search className="w-5 h-5 text-gray-400 shrink-0" />
          <input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Search areas, reports, predictions…" className="flex-1 text-base text-gray-800 dark:text-gray-200 bg-transparent outline-none placeholder-gray-400" />
          <button onClick={onClose} className="text-gray-400 text-xs">ESC</button>
        </div>
        <div className="p-2">
          {results.length>0 ? results.map((r,i)=>(
            <button key={i} onClick={()=>{setPage(r.page);onClose();}} className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl hover:bg-gray-50 dark:hover:bg-white/5 transition-colors text-left">
              <Search className="w-4 h-4 text-gray-300 dark:text-gray-600 shrink-0" />
              <div><p className="text-sm font-medium text-gray-800 dark:text-gray-200">{r.label}</p><p className="text-xs text-gray-400 dark:text-gray-500">{r.sub}</p></div>
            </button>
          )) : <div className="py-10 text-center text-sm text-gray-400">No results for "{q}"</div>}
        </div>
      </div>
    </div>
  );
}

// ─── Profile Dropdown ─────────────────────────────────────────────────────────
function ProfileDropdown({ onClose, showToast }: { onClose: () => void; showToast: (m: string) => void }) {
  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute top-[58px] right-6 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-white/10 w-56 py-1 overflow-hidden" onClick={e=>e.stopPropagation()}>
        <div className="px-4 py-3 border-b border-gray-100 dark:border-white/8">
          <p className="font-semibold text-sm text-gray-900 dark:text-white">Ahmed Hassan</p>
          <p className="text-xs text-gray-400 dark:text-gray-500">ahmed@dubaiiq.ae · BI Analyst</p>
        </div>
        {[{l:"Account Settings",cb:()=>showToast("Settings opened")},{l:"Preferences",cb:()=>showToast("Preferences opened")},{l:"Help & Support",cb:()=>showToast("Support page opened")}].map(({l,cb})=>(
          <button key={l} onClick={cb} className="w-full flex items-center px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">{l}</button>
        ))}
        <div className="border-t border-gray-100 dark:border-white/8 mt-1 pt-1">
          <button onClick={()=>showToast("Signing out…")} className="w-full flex items-center px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">Sign Out</button>
        </div>
      </div>
    </div>
  );
}

// ─── Retrain Modal ────────────────────────────────────────────────────────────
function RetrainModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<"confirm"|"training"|"done">("confirm");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{background:"rgba(0,0,0,0.5)"}}>
      <div className="bg-white dark:bg-gray-900 rounded-3xl p-7 w-full max-w-md mx-4 shadow-2xl">
        {step==="confirm" && <>
          <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/30 rounded-3xl flex items-center justify-center mb-4"><RefreshCw className="w-7 h-7 text-emerald-600 dark:text-emerald-400" /></div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Retrain LightGBM Model</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">This will retrain on all 47,284 transaction records. ~2-3 minutes.</p>
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-3 mb-5 flex gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 dark:text-amber-400">Current model (R² 0.923) will be replaced and predictions will update immediately.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 rounded-xl text-sm hover:bg-gray-50 transition-colors">Cancel</button>
            <button onClick={()=>{setStep("training");setTimeout(()=>setStep("done"),3000);}} className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors">Start Retraining</button>
          </div>
        </>}
        {step==="training" && (
          <div className="text-center py-4">
            <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/30 rounded-3xl flex items-center justify-center mx-auto mb-4 animate-spin"><RefreshCw className="w-7 h-7 text-emerald-600" /></div>
            <p className="font-bold text-gray-900 dark:text-white mb-1">Retraining in progress…</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Processing 47,284 records</p>
            <div className="space-y-2 text-left bg-gray-50 dark:bg-white/5 rounded-2xl p-3">
              {["Feature engineering","Cross-validation (5-fold)","Hyperparameter tuning"].map(s=>(
                <div key={s} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400"><RefreshCw className="w-3.5 h-3.5 text-emerald-500 animate-spin shrink-0" />{s}</div>
              ))}
            </div>
          </div>
        )}
        {step==="done" && (
          <div className="text-center py-4">
            <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/30 rounded-3xl flex items-center justify-center mx-auto mb-4"><CheckCircle className="w-7 h-7 text-emerald-600" /></div>
            <p className="font-bold text-gray-900 dark:text-white text-xl mb-1">Retraining Complete!</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">LightGBM v2.3.2 deployed</p>
            <div className="grid grid-cols-2 gap-3 mb-5">
              {[["Old R²","0.923"],["New R²","0.934"],["Old MAE","87.4"],["New MAE","81.2"]].map(([k,v])=>(
                <div key={k} className="bg-gray-50 dark:bg-white/5 rounded-2xl p-3"><p className="text-xs text-gray-400">{k}</p><p className="text-lg font-bold text-gray-900 dark:text-white">{v}</p></div>
              ))}
            </div>
            <button onClick={onClose} className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors">Done</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [activePage, setActivePage] = useState<Page>("dashboard");
  const [isDark, setIsDark] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showRetrain, setShowRetrain] = useState(false);
  const [selectedArea, setSelectedArea] = useState<string|null>(null);
  const [activeReport, setActiveReport] = useState<string|null>(null);
  const [filters, setFilters] = useState<Filters>({ dateRange:"All time", area:"All Areas", propertyType:"All Types" });
  const { toasts, show: showToast } = useToast();

  const setPage = (p: Page) => { setActivePage(p); setSelectedArea(null); setActiveReport(null); };

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":         return <DashboardPage setPage={setPage} filters={filters} showToast={showToast} />;
      case "reports":           return <ReportsPage activeReport={activeReport} setActiveReport={setActiveReport} showToast={showToast} />;
      case "area-insights":     return <AreaInsightsPage selectedArea={selectedArea} setSelectedArea={setSelectedArea} showToast={showToast} />;
      case "price-predictor":   return <PricePredictorPage showToast={showToast} />;
      case "transactions":      return <OutlierDetectionPage filters={filters} showToast={showToast} />;
      case "model-performance": return <ModelPerformancePage setShowRetrain={setShowRetrain} showToast={showToast} />;
      case "reports-library":   return <ReportsLibraryPage showToast={showToast} />;
      case "history":           return <HistoryPage setPage={setPage} />;
      default: return null;
    }
  };

  return (
    <div className={isDark ? "dark" : ""} style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <div className="min-h-screen bg-[#E8EDF5] dark:bg-[#080C18] p-5 lg:p-8 transition-colors duration-300">
        <div className="bg-white dark:bg-[#111827] rounded-[28px] shadow-[0_8px_40px_rgba(0,0,0,0.07)] dark:shadow-[0_8px_40px_rgba(0,0,0,0.5)] overflow-hidden flex"
          style={{ minHeight:"calc(100vh - 64px)", maxWidth:1440, margin:"0 auto" }}>
          <Sidebar activePage={activePage} setPage={setPage} />
          <div className="flex-1 flex flex-col min-w-0">
            <TopNav
              activePage={activePage} isDark={isDark} setIsDark={setIsDark}
              filters={filters} setFilters={setFilters}
              onFilterApply={label => showToast(`Filter applied: ${label}`)}
              setShowNotif={setShowNotif} setShowSearch={setShowSearch}
              setShowProfile={setShowProfile} setShowUpload={setShowUpload}
            />
            <div className="flex-1 overflow-hidden flex flex-col">{renderPage()}</div>
          </div>
        </div>
      </div>

      {showUpload  && <UploadModal onClose={()=>setShowUpload(false)} setPage={setPage} showToast={showToast} />}
      {showNotif   && <NotificationsDrawer onClose={()=>setShowNotif(false)} />}
      {showSearch  && <SearchOverlay onClose={()=>setShowSearch(false)} setPage={setPage} />}
      {showProfile && <ProfileDropdown onClose={()=>setShowProfile(false)} showToast={showToast} />}
      {showRetrain && <RetrainModal onClose={()=>setShowRetrain(false)} />}

      <ToastContainer toasts={toasts} />
    </div>
  );
}
