import { useState, useMemo } from "react";

/* ─── Currency Formatter (Indian) ─── */
const fmt = (n, decimals = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR",
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(n);

const fmtShort = (n) => {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return fmt(n);
};

/* ─── Core Math ─── */
function calcEMI(p, annualRate, months) {
  const r = annualRate / 100 / 12;
  if (r === 0) return { emi: p / months, total: p, interest: 0 };
  const emi = (p * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  const total = emi * months;
  return { emi, total, interest: total - p };
}

function buildSchedule(p, annualRate, months, extraEMI = 0) {
  const r = annualRate / 100 / 12;
  const { emi } = calcEMI(p, annualRate, months);
  const payment = emi + extraEMI;
  let balance = p;
  const rows = [];
  for (let i = 1; i <= months * 2; i++) {
    const interestAmt = balance * r;
    const principalAmt = Math.min(payment - interestAmt, balance);
    balance = Math.max(0, balance - principalAmt);
    rows.push({ month: i, principal: principalAmt, interest: interestAmt, balance });
    if (balance <= 0) break;
  }
  return rows;
}

/* ─── Loan type configs ─── */
const LOAN_TYPES = [
  { id: "personal",  label: "Personal",  icon: "👤", color: "#FF6B6B", apps: ["KreditBee","Slice","MoneyView","Pocketly","True Balance","Branch"], rateHint: "12–36%", termOptions: ["1","2","3","5"] },
  { id: "home",      label: "Home",      icon: "🏠", color: "#4ECDC4", apps: ["SBI","HDFC","LIC HFL","PNB Housing"], rateHint: "8.5–11%", termOptions: ["10","15","20","30"] },
  { id: "education", label: "Education", icon: "🎓", color: "#FFD700", apps: ["SBI Scholar","Vidya Lakshmi","Axis Bank"], rateHint: "8–15%", termOptions: ["5","7","10","15"] },
  { id: "vehicle",   label: "Vehicle",   icon: "🚗", color: "#A78BFA", apps: ["HDFC Auto","Bajaj Finserv","ICICI"], rateHint: "7–15%", termOptions: ["3","5","7"] },
  { id: "business",  label: "Business",  icon: "💼", color: "#FB923C", apps: ["Lendingkart","FlexiLoans","NeoGrowth"], rateHint: "14–26%", termOptions: ["1","2","3","5"] },
  { id: "gold",      label: "Gold",      icon: "🪙", color: "#FBBF24", apps: ["Muthoot","Manappuram","SBI Gold"], rateHint: "7–12%", termOptions: ["1","2","3"] },
];

/* ─── Repayment strategies ─── */
const STRATEGIES = [
  { id: "standard",   icon: "📋", label: "Standard EMI",      color: "#4ECDC4", desc: "Pay fixed EMI every month till loan closes. Simple and predictable.", tip: "Best for salaried people with stable monthly income." },
  { id: "avalanche",  icon: "🏔️", label: "Avalanche",         color: "#FF6B6B", desc: "If you have multiple loans, attack the highest interest rate loan first — saves the most money.", tip: "Mathematically the cheapest way to clear multiple debts." },
  { id: "snowball",   icon: "⛄", label: "Snowball",          color: "#A78BFA", desc: "Pay off smallest loan balance first for quick wins, then roll that payment to the next.", tip: "Builds momentum & motivation. Great for multiple small loans." },
  { id: "extra",      icon: "⚡", label: "Extra EMI",         color: "#FFD700", desc: "Pay ₹500–₹5,000 extra every month. Even ₹500 extra can save lakhs over years.", tip: "Use salary hike or bonus money as extra EMI automatically." },
  { id: "lumpsum",    icon: "💰", label: "Lump Sum Prepay",   color: "#FB923C", desc: "Pay a big amount once (bonus/gift/savings). Instantly cuts principal and saves years of interest.", tip: "Request 'principal reduction' when prepaying, not EMI reduction." },
  { id: "biweekly",  icon: "📅", label: "Bi-Monthly Pay",    color: "#34D399", desc: "Pay half-EMI every 2 weeks (26 payments/year = 13 full EMIs). One free extra EMI per year.", tip: "Works perfectly if your salary is credited bi-monthly." },
];

/* ─── Tiny components ─── */
const G = ({ id, c1, c2, x1="0%", y1="0%", x2="100%", y2="100%" }) => (
  <defs>
    <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
      <stop offset="0%" stopColor={c1}/><stop offset="100%" stopColor={c2}/>
    </linearGradient>
  </defs>
);

function Logo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 400 400">
      <defs>
        <radialGradient id="lb" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0f1829"/><stop offset="100%" stopColor="#070c16"/>
        </radialGradient>
        <linearGradient id="lg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFD700"/><stop offset="100%" stopColor="#FF6B00"/>
        </linearGradient>
        <linearGradient id="lt" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00F5C4"/><stop offset="100%" stopColor="#0095A8"/>
        </linearGradient>
      </defs>
      <rect x="20" y="20" width="360" height="360" rx="80" ry="80" fill="url(#lb)"/>
      <rect x="80" y="245" width="28" height="55" rx="5" fill="url(#lt)" opacity="0.5"/>
      <rect x="118" y="220" width="28" height="80" rx="5" fill="url(#lt)" opacity="0.65"/>
      <rect x="156" y="190" width="28" height="110" rx="5" fill="url(#lg)" opacity="0.7"/>
      <rect x="194" y="155" width="28" height="145" rx="5" fill="url(#lg)" opacity="0.95"/>
      <polygon points="208,130 220,158 196,158" fill="#FFD700"/>
      <polyline points="94,248 132,222 170,193 208,157" fill="none" stroke="#00F5C4" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="208" cy="157" r="5.5" fill="#FFD700"/>
      <line x1="258" y1="148" x2="318" y2="148" stroke="#FFD700" strokeWidth="9" strokeLinecap="round"/>
      <line x1="258" y1="170" x2="318" y2="170" stroke="#FFD700" strokeWidth="9" strokeLinecap="round"/>
      <line x1="265" y1="148" x2="265" y2="260" stroke="#FFD700" strokeWidth="9" strokeLinecap="round"/>
      <line x1="282" y1="175" x2="312" y2="258" stroke="#FFD700" strokeWidth="8" strokeLinecap="round"/>
      <text x="200" y="308" textAnchor="middle" fontFamily="Georgia,serif" fontSize="36" fontWeight="700" letterSpacing="3" fill="#FFD700">RaFi</text>
      <text x="200" y="334" textAnchor="middle" fontFamily="'Courier New',monospace" fontSize="16" letterSpacing="10" fill="#00F5C4">MONY</text>
    </svg>
  );
}

function Tab({ active, onClick, children, color }) {
  return (
    <button onClick={onClick} style={{
      flex: 1, padding: "11px 4px", border: "none", borderRadius: 10, cursor: "pointer",
      background: active ? color + "22" : "transparent",
      borderBottom: active ? `2.5px solid ${color}` : "2.5px solid transparent",
      color: active ? color : "rgba(255,255,255,0.35)",
      fontSize: 11, fontFamily: "'Space Mono',monospace", letterSpacing: 0.5,
      transition: "all 0.2s", fontWeight: active ? 700 : 400,
    }}>{children}</button>
  );
}

function Chip({ label, color }) {
  return (
    <span style={{
      display: "inline-block", padding: "2px 10px", borderRadius: 99,
      background: color + "18", color, border: `1px solid ${color}44`,
      fontSize: 10, fontFamily: "'Space Mono',monospace", letterSpacing: 0.5,
    }}>{label}</span>
  );
}

function StatBox({ label, value, color = "#FFD700", sub }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 14, padding: "16px 18px",
    }}>
      <div style={{ fontSize: 10, color: "rgba(255,255,255,0.38)", fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color, fontFamily: "'Space Mono',monospace", lineHeight: 1.1 }}>{value}</div>
      {sub && <div style={{ fontSize: 10, color: "rgba(255,255,255,0.28)", marginTop: 3, fontFamily: "'Space Mono',monospace" }}>{sub}</div>}
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div>
      <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", fontFamily: "'Space Mono',monospace", letterSpacing: 2, textTransform: "uppercase", marginBottom: 7 }}>{label}</div>
      {children}
      {error && <div style={{ color: "#FF6B6B", fontSize: 10, marginTop: 4, fontFamily: "'Space Mono',monospace" }}>{error}</div>}
    </div>
  );
}

const inputCss = (err) => ({
  width: "100%", background: "rgba(255,255,255,0.05)",
  border: `1.5px solid ${err ? "#FF6B6B" : "rgba(255,255,255,0.1)"}`,
  borderRadius: 10, padding: "13px 14px", color: "#fff", fontSize: 15,
  fontFamily: "'Space Mono',monospace", outline: "none", boxSizing: "border-box",
});

/* ─── Bar chart component ─── */
function BarChart({ data }) {
  const maxVal = Math.max(...data.map(d => d.total));
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 90, padding: "0 4px" }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
          <div style={{ width: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", height: 70 }}>
            <div style={{ borderRadius: "3px 3px 0 0", overflow: "hidden" }}>
              <div style={{ height: `${(d.interest / maxVal) * 70}px`, background: "#FF6B6B88", minHeight: 1 }}/>
              <div style={{ height: `${(d.principal / maxVal) * 70}px`, background: "#FFD700", minHeight: 2 }}/>
            </div>
          </div>
          <div style={{ fontSize: 8, color: "rgba(255,255,255,0.3)", fontFamily: "'Space Mono',monospace" }}>Y{d.year}</div>
        </div>
      ))}
    </div>
  );
}

/* ─── MAIN APP ─── */
export default function RaFiMony() {
  const [screen, setScreen]         = useState("home");      // home | calc | guide | about
  const [loanType, setLoanType]     = useState(LOAN_TYPES[0]);
  const [principal, setPrincipal]   = useState("");
  const [rate, setRate]             = useState("");
  const [term, setTerm]             = useState("3");
  const [extra, setExtra]           = useState("0");
  const [errors, setErrors]         = useState({});
  const [resultTab, setResultTab]   = useState("overview");
  const [showResult, setShowResult] = useState(false);

  const validate = () => {
    const e = {};
    if (!principal || isNaN(principal) || +principal <= 0) e.principal = "Enter valid loan amount";
    if (!rate || isNaN(rate) || +rate <= 0 || +rate > 60) e.rate = "Enter valid rate (0–60%)";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const result = useMemo(() => {
    const p = parseFloat(principal), r = parseFloat(rate), m = parseInt(term) * 12, ex = parseFloat(extra) || 0;
    if (!p || !r || !m) return null;
    const std = calcEMI(p, r, m);
    const sch = buildSchedule(p, r, m);
    const schEx = ex > 0 ? buildSchedule(p, r, m, ex) : null;
    const savedMonths = schEx ? m - schEx.length : 0;
    const savedInterest = schEx ? std.interest - (schEx.reduce((s, row) => s + row.interest, 0)) : 0;

    const yearlyData = [];
    for (let y = 1; y <= parseInt(term); y++) {
      const slice = sch.filter(row => row.month > (y - 1) * 12 && row.month <= y * 12);
      yearlyData.push({
        year: y,
        principal: slice.reduce((s, r) => s + r.principal, 0),
        interest: slice.reduce((s, r) => s + r.interest, 0),
        total: slice.reduce((s, r) => s + r.principal + r.interest, 0),
        balance: slice.at(-1)?.balance ?? 0,
      });
    }

    return { p, r, m, std, sch, schEx, savedMonths, savedInterest, ex, yearlyData };
  }, [principal, rate, term, extra]);

  const accentColor = loanType.color;

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,700;1,400&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #070c16; }
    input:focus { border-color: ${accentColor} !important; outline: none; }
    input::placeholder { color: rgba(255,255,255,0.18); }
    input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; }
    select option { background: #111827; color: #fff; }
    @keyframes fadeUp { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:none; } }
    .fu { animation: fadeUp 0.45s ease both; }
    @keyframes shimmer { 0%,100% { opacity:1; } 50% { opacity:0.6; } }
    .shimmer { animation: shimmer 2.5s ease-in-out infinite; }
    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 99px; }
  `;

  /* ── NAV BAR ── */
  const NavBar = () => (
    <div style={{
      position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 100,
      background: "rgba(7,12,22,0.97)", borderTop: "1px solid rgba(255,255,255,0.07)",
      display: "flex", justifyContent: "space-around", padding: "10px 0 14px",
      backdropFilter: "blur(20px)",
    }}>
      {[
        { id: "home",  icon: "⊞", label: "Loans" },
        { id: "calc",  icon: "◎", label: "Calculate" },
        { id: "guide", icon: "◈", label: "Strategies" },
        { id: "about", icon: "◉", label: "About" },
      ].map(n => (
        <button key={n.id} onClick={() => { setScreen(n.id); setShowResult(false); }} style={{
          background: "none", border: "none", cursor: "pointer", display: "flex",
          flexDirection: "column", alignItems: "center", gap: 4, padding: "4px 16px",
          color: screen === n.id ? accentColor : "rgba(255,255,255,0.3)",
          transition: "color 0.2s",
        }}>
          <span style={{ fontSize: 20 }}>{n.icon}</span>
          <span style={{ fontSize: 9, fontFamily: "'Space Mono',monospace", letterSpacing: 1 }}>{n.label}</span>
        </button>
      ))}
    </div>
  );

  /* ── HEADER ── */
  const Header = ({ title, sub }) => (
    <div style={{
      padding: "20px 20px 16px",
      background: `linear-gradient(180deg, ${accentColor}12 0%, transparent 100%)`,
      borderBottom: "1px solid rgba(255,255,255,0.05)",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
        <Logo size={36} />
        <div>
          <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 18, fontWeight: 700,
            background: `linear-gradient(135deg, #fff, ${accentColor})`,
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            RaFiMONY
          </div>
          <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", fontFamily: "'Space Mono',monospace", letterSpacing: 2 }}>
            by Rafi Shaik
          </div>
        </div>
      </div>
      {title && <div style={{ fontSize: 14, color: "rgba(255,255,255,0.55)", marginTop: 8, fontFamily: "'DM Sans',sans-serif" }}>{title}</div>}
    </div>
  );

  /* ══════════════════════════════
     SCREEN: HOME — Loan Type Grid
  ══════════════════════════════ */
  if (screen === "home") return (
    <div style={{ minHeight: "100vh", background: "#070c16", color: "#fff", paddingBottom: 80 }}>
      <style>{css}</style>
      <Header title="Select your loan type to get started" />

      <div style={{ padding: "20px 16px" }}>
        <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 14 }}>
          LOAN CATEGORIES
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {LOAN_TYPES.map(lt => (
            <button key={lt.id} onClick={() => { setLoanType(lt); setScreen("calc"); setShowResult(false); setPrincipal(""); setRate(""); setErrors({}); }} style={{
              background: loanType.id === lt.id ? `${lt.color}14` : "rgba(255,255,255,0.03)",
              border: `1.5px solid ${loanType.id === lt.id ? lt.color : "rgba(255,255,255,0.07)"}`,
              borderRadius: 16, padding: "18px 14px", cursor: "pointer",
              textAlign: "left", transition: "all 0.2s",
            }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>{lt.icon}</div>
              <div style={{ color: lt.color, fontFamily: "'Space Mono',monospace", fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{lt.label} Loan</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", fontFamily: "'Space Mono',monospace" }}>Rate: {lt.rateHint}</div>
              <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 4 }}>
                {lt.apps.slice(0, 2).map(a => (
                  <span key={a} style={{ fontSize: 9, background: `${lt.color}18`, color: lt.color, padding: "2px 7px", borderRadius: 99, fontFamily: "'Space Mono',monospace" }}>{a}</span>
                ))}
              </div>
            </button>
          ))}
        </div>

        {/* Info banner */}
        <div style={{
          marginTop: 20, padding: "16px", borderRadius: 14,
          background: "rgba(255,215,0,0.06)", border: "1px solid rgba(255,215,0,0.15)",
        }}>
          <div style={{ fontSize: 12, color: "#FFD700", fontFamily: "'Space Mono',monospace", fontWeight: 700, marginBottom: 6 }}>
            💡 Did you know?
          </div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.55)", lineHeight: 1.6, fontFamily: "'DM Sans',sans-serif" }}>
            On a ₹3 lakh personal loan at 24% for 3 years, you pay back over <strong style={{ color: "#FF6B6B" }}>₹4.14 lakhs</strong> — that's ₹1.14L in interest alone. RaFiMONY shows you exactly how to reduce that.
          </div>
        </div>
      </div>
      <NavBar />
    </div>
  );

  /* ══════════════════════════════
     SCREEN: CALCULATOR
  ══════════════════════════════ */
  if (screen === "calc") return (
    <div style={{ minHeight: "100vh", background: "#070c16", color: "#fff", paddingBottom: 80, fontFamily: "'DM Sans',sans-serif" }}>
      <style>{css}</style>
      <Header />

      {/* Loan type pill row */}
      <div style={{ display: "flex", gap: 8, padding: "14px 16px 0", overflowX: "auto" }}>
        {LOAN_TYPES.map(lt => (
          <button key={lt.id} onClick={() => { setLoanType(lt); setShowResult(false); setTerm(lt.termOptions[1]); }} style={{
            flexShrink: 0, padding: "7px 14px", borderRadius: 99, border: `1.5px solid ${loanType.id === lt.id ? lt.color : "rgba(255,255,255,0.08)"}`,
            background: loanType.id === lt.id ? `${lt.color}18` : "transparent",
            color: loanType.id === lt.id ? lt.color : "rgba(255,255,255,0.35)",
            fontSize: 11, fontFamily: "'Space Mono',monospace", cursor: "pointer", transition: "all 0.2s",
          }}>{lt.icon} {lt.label}</button>
        ))}
      </div>

      {!showResult ? (
        <div className="fu" style={{ padding: "18px 16px" }}>
          <div style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 18, padding: "20px 16px", marginBottom: 14 }}>
            <div style={{ fontSize: 10, color: accentColor, fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 16 }}>
              {loanType.icon} {loanType.label.toUpperCase()} LOAN DETAILS
            </div>

            {/* Apps used for this type */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 18 }}>
              {loanType.apps.map(a => <Chip key={a} label={a} color={accentColor} />)}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Field label="Loan Amount (₹)" error={errors.principal}>
                <input type="number" placeholder="e.g. 300000" value={principal}
                  onChange={e => setPrincipal(e.target.value)} style={inputCss(errors.principal)} />
              </Field>

              <Field label={`Interest Rate (%) — Typical: ${loanType.rateHint}`} error={errors.rate}>
                <input type="number" step="0.1" placeholder="e.g. 18" value={rate}
                  onChange={e => setRate(e.target.value)} style={inputCss(errors.rate)} />
              </Field>

              <Field label="Repayment Term">
                <div style={{ display: "flex", gap: 8 }}>
                  {loanType.termOptions.map(y => (
                    <button key={y} onClick={() => setTerm(y)} style={{
                      flex: 1, padding: "11px 0", borderRadius: 10, cursor: "pointer",
                      background: term === y ? `${accentColor}18` : "rgba(255,255,255,0.04)",
                      border: `1.5px solid ${term === y ? accentColor : "rgba(255,255,255,0.08)"}`,
                      color: term === y ? accentColor : "rgba(255,255,255,0.35)",
                      fontSize: 12, fontFamily: "'Space Mono',monospace", transition: "all 0.2s",
                    }}>{y}yr</button>
                  ))}
                </div>
              </Field>

              <Field label="Extra EMI (₹/month) — Optional">
                <input type="number" placeholder="e.g. 500" value={extra === "0" ? "" : extra}
                  onChange={e => setExtra(e.target.value || "0")} style={inputCss(false)} />
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.25)", marginTop: 5, fontFamily: "'Space Mono',monospace" }}>
                  Even ₹500/month extra saves lakhs over years
                </div>
              </Field>
            </div>
          </div>

          <button onClick={() => { if (validate()) setShowResult(true); }} style={{
            width: "100%", padding: "16px", borderRadius: 13, border: "none",
            background: `linear-gradient(135deg, ${accentColor}, ${accentColor}99)`,
            color: "#070c16", fontSize: 14, fontWeight: 700, cursor: "pointer",
            fontFamily: "'Space Mono',monospace", letterSpacing: 1,
            boxShadow: `0 0 30px ${accentColor}44`,
          }}>
            CALCULATE MY EMI →
          </button>
        </div>
      ) : (
        /* ── RESULTS ── */
        result && (
          <div className="fu" style={{ padding: "16px" }}>
            <button onClick={() => setShowResult(false)} style={{
              background: "none", border: "none", color: "rgba(255,255,255,0.4)",
              fontSize: 12, fontFamily: "'Space Mono',monospace", cursor: "pointer", marginBottom: 14, letterSpacing: 1,
            }}>← Edit Details</button>

            {/* Hero EMI card */}
            <div style={{
              background: `linear-gradient(135deg, ${accentColor}20, ${accentColor}08)`,
              border: `1px solid ${accentColor}40`, borderRadius: 18, padding: "22px 18px", marginBottom: 14, textAlign: "center",
            }}>
              <div style={{ fontSize: 10, color: accentColor, fontFamily: "'Space Mono',monospace", letterSpacing: 3, marginBottom: 8 }}>
                YOUR MONTHLY EMI
              </div>
              <div style={{ fontSize: 42, fontWeight: 700, color: "#fff", fontFamily: "'Space Mono',monospace", lineHeight: 1 }}>
                {fmt(result.std.emi, 0)}
              </div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 6, fontFamily: "'DM Sans',sans-serif" }}>
                for {term} year{term > 1 ? "s" : ""} at {rate}% interest
              </div>
            </div>

            {/* Stats grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
              <StatBox label="TOTAL PAYABLE" value={fmtShort(result.std.total)} color={accentColor} sub="principal + interest" />
              <StatBox label="TOTAL INTEREST" value={fmtShort(result.std.interest)} color="#FF6B6B" sub={`${((result.std.interest/result.p)*100).toFixed(0)}% of loan`} />
            </div>

            {/* Extra EMI savings */}
            {result.ex > 0 && (
              <div style={{
                background: "rgba(52,211,153,0.08)", border: "1px solid rgba(52,211,153,0.25)",
                borderRadius: 14, padding: "16px", marginBottom: 14,
              }}>
                <div style={{ fontSize: 10, color: "#34D399", fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 10 }}>
                  ⚡ EXTRA ₹{extra}/MONTH IMPACT
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", fontFamily: "'Space Mono',monospace" }}>CLOSE IN</div>
                    <div style={{ fontSize: 20, color: "#34D399", fontFamily: "'Space Mono',monospace", fontWeight: 700 }}>
                      {Math.ceil(result.schEx.length / 12)}yr {result.schEx.length % 12}mo
                    </div>
                    <div style={{ fontSize: 9, color: "rgba(255,255,255,0.25)", fontFamily: "'Space Mono',monospace" }}>vs {term}yr standard</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", fontFamily: "'Space Mono',monospace" }}>INTEREST SAVED</div>
                    <div style={{ fontSize: 20, color: "#34D399", fontFamily: "'Space Mono',monospace", fontWeight: 700 }}>
                      {fmtShort(Math.max(0, result.savedInterest))}
                    </div>
                    <div style={{ fontSize: 9, color: "rgba(255,255,255,0.25)", fontFamily: "'Space Mono',monospace" }}>by paying extra</div>
                  </div>
                </div>
              </div>
            )}

            {/* Tabs */}
            <div style={{ display: "flex", gap: 0, marginBottom: 14, background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 4 }}>
              {[["overview","Overview"],["schedule","Year-by-Year"],["split","Breakdown"]].map(([id, label]) => (
                <Tab key={id} active={resultTab === id} onClick={() => setResultTab(id)} color={accentColor}>{label}</Tab>
              ))}
            </div>

            {resultTab === "overview" && (
              <div className="fu" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {/* Interest vs Principal bar */}
                <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "16px" }}>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 12 }}>
                    WHERE YOUR MONEY GOES
                  </div>
                  <div style={{ display: "flex", borderRadius: 8, overflow: "hidden", height: 22, marginBottom: 10 }}>
                    <div style={{ width: `${(result.p / result.std.total) * 100}%`, background: accentColor, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#070c16", fontFamily: "'Space Mono',monospace", fontWeight: 700 }}>
                      {((result.p / result.std.total) * 100).toFixed(0)}%
                    </div>
                    <div style={{ flex: 1, background: "#FF6B6B", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#fff", fontFamily: "'Space Mono',monospace", fontWeight: 700 }}>
                      {((result.std.interest / result.std.total) * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontFamily: "'Space Mono',monospace" }}>
                    <span style={{ color: accentColor }}>● Principal: {fmtShort(result.p)}</span>
                    <span style={{ color: "#FF6B6B" }}>● Interest: {fmtShort(result.std.interest)}</span>
                  </div>
                </div>

                {/* Quick tips */}
                <div style={{ background: "rgba(255,215,0,0.05)", border: "1px solid rgba(255,215,0,0.13)", borderRadius: 14, padding: "14px" }}>
                  <div style={{ fontSize: 10, color: "#FFD700", fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 10 }}>
                    🎯 SMART ACTIONS FOR YOUR LOAN
                  </div>
                  {[
                    `Add just ₹${Math.round(result.std.emi * 0.1 / 100) * 100}/month extra to save months of EMI`,
                    `Request bank to reduce principal (not EMI) on prepayments`,
                    `Check for prepayment penalty — most RBI-regulated loans have none`,
                    `Compare refinancing if your credit score improved since taking loan`,
                  ].map((tip, i) => (
                    <div key={i} style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", fontFamily: "'DM Sans',sans-serif", padding: "5px 0", borderBottom: i < 3 ? "1px solid rgba(255,255,255,0.05)" : "none", lineHeight: 1.5 }}>
                      {i + 1}. {tip}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {resultTab === "schedule" && (
              <div className="fu" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "16px" }}>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 14 }}>
                  ANNUAL REPAYMENT CHART
                </div>
                <BarChart data={result.yearlyData} />
                <div style={{ display: "flex", gap: 16, marginTop: 10, justifyContent: "center" }}>
                  <span style={{ fontSize: 10, color: "#FFD700", fontFamily: "'Space Mono',monospace" }}>■ Principal</span>
                  <span style={{ fontSize: 10, color: "#FF6B6B88", fontFamily: "'Space Mono',monospace" }}>■ Interest</span>
                </div>
                <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
                  {result.yearlyData.map((row, i) => (
                    <div key={i}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", fontFamily: "'Space Mono',monospace" }}>Year {row.year}</span>
                        <span style={{ fontSize: 11, color: accentColor, fontFamily: "'Space Mono',monospace" }}>{fmtShort(row.balance)} remaining</span>
                      </div>
                      <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 99, height: 6, overflow: "hidden" }}>
                        <div style={{ width: `${((result.p - row.balance) / result.p) * 100}%`, height: "100%", background: accentColor, borderRadius: 99, transition: "width 0.8s ease" }}/>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {resultTab === "split" && (
              <div className="fu" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[
                  { label: "Loan Amount", value: fmt(result.p), color: accentColor },
                  { label: "Monthly EMI", value: fmt(result.std.emi, 2), color: "#fff" },
                  { label: "Total Months", value: `${result.m} months`, color: "rgba(255,255,255,0.7)" },
                  { label: "Total Interest", value: fmt(result.std.interest), color: "#FF6B6B" },
                  { label: "Total Amount Payable", value: fmt(result.std.total), color: "#FFD700" },
                  { label: "Interest % of Loan", value: `${((result.std.interest / result.p) * 100).toFixed(1)}%`, color: "#FF6B6B" },
                ].map((row, i) => (
                  <div key={i} style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
                    borderRadius: 12, padding: "13px 15px",
                  }}>
                    <span style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", fontFamily: "'Space Mono',monospace" }}>{row.label}</span>
                    <span style={{ fontSize: 14, color: row.color, fontFamily: "'Space Mono',monospace", fontWeight: 700 }}>{row.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      )}
      <NavBar />
    </div>
  );

  /* ══════════════════════════════
     SCREEN: STRATEGIES / GUIDE
  ══════════════════════════════ */
  if (screen === "guide") return (
    <div style={{ minHeight: "100vh", background: "#070c16", color: "#fff", paddingBottom: 80 }}>
      <style>{css}</style>
      <Header title="How to repay your loan smartly" />
      <div style={{ padding: "16px" }}>

        {/* Banner */}
        <div style={{
          background: "linear-gradient(135deg, rgba(255,107,107,0.12), rgba(255,107,107,0.04))",
          border: "1px solid rgba(255,107,107,0.2)", borderRadius: 16, padding: "16px", marginBottom: 18,
        }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#FF6B6B", fontFamily: "'Space Mono',monospace", marginBottom: 6 }}>
            📢 The Truth About Loans
          </div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.55)", lineHeight: 1.65, fontFamily: "'DM Sans',sans-serif" }}>
            Apps like KreditBee, Slice, MoneyView & Pocketly give loans in minutes — but most people never calculate how much they're really paying back. One small loan at 24% APR for 2 years costs you <strong style={{ color: "#FF6B6B" }}>27% more</strong> than you borrowed.
          </div>
        </div>

        <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 12 }}>
          6 PROVEN REPAYMENT STRATEGIES
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {STRATEGIES.map((s, i) => (
            <div key={s.id} className="fu" style={{
              background: "rgba(255,255,255,0.03)", border: `1px solid ${s.color}22`,
              borderRadius: 15, padding: "16px", animationDelay: `${i * 0.07}s`,
            }}>
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{ fontSize: 26, flexShrink: 0 }}>{s.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 5 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", fontFamily: "'Space Mono',monospace" }}>{s.label}</div>
                    <Chip label={s.id === "avalanche" ? "MAX SAVINGS" : s.id === "snowball" ? "MOTIVATION" : s.id === "extra" ? "FLEXIBLE" : s.id === "lumpsum" ? "ONE-TIME" : s.id === "biweekly" ? "FREE WIN" : "STABLE"} color={s.color} />
                  </div>
                  <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", fontFamily: "'DM Sans',sans-serif", lineHeight: 1.55, marginBottom: 7 }}>{s.desc}</div>
                  <div style={{ fontSize: 12, color: s.color, fontFamily: "'DM Sans',sans-serif", fontStyle: "italic" }}>💡 {s.tip}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Glossary */}
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 12 }}>
            KEY TERMS EXPLAINED SIMPLY
          </div>
          {[
            ["EMI", "Equated Monthly Instalment — fixed amount you pay every month."],
            ["Principal", "The actual loan amount you borrowed (not including interest)."],
            ["Interest Rate", "The % fee the lender charges yearly for lending you money."],
            ["Tenure", "The number of months/years you take to repay the loan."],
            ["Prepayment", "Paying extra money before due date to reduce your principal."],
            ["Foreclosure", "Closing your loan fully before the end of tenure."],
            ["APR", "Annual Percentage Rate — total yearly cost including hidden fees."],
            ["CIBIL Score", "Your credit score (300–900). Higher = lower interest rate offered."],
          ].map(([term, def]) => (
            <div key={term} style={{
              display: "flex", gap: 12, padding: "11px 14px",
              background: "rgba(255,255,255,0.02)", borderRadius: 10, marginBottom: 6,
              borderLeft: `2.5px solid ${accentColor}66`,
            }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: accentColor, fontFamily: "'Space Mono',monospace", minWidth: 72, flexShrink: 0 }}>{term}</div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", fontFamily: "'DM Sans',sans-serif", lineHeight: 1.5 }}>{def}</div>
            </div>
          ))}
        </div>
      </div>
      <NavBar />
    </div>
  );

  /* ══════════════════════════════
     SCREEN: ABOUT
  ══════════════════════════════ */
  return (
    <div style={{ minHeight: "100vh", background: "#070c16", color: "#fff", paddingBottom: 80 }}>
      <style>{css}</style>
      <Header />
      <div style={{ padding: "24px 16px" }}>
        {/* Logo showcase */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <Logo size={90} />
          <div style={{ marginTop: 14, fontFamily: "'Space Mono',monospace", fontSize: 28, fontWeight: 700,
            background: "linear-gradient(135deg, #FFD700, #FF6B00)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            RaFiMONY
          </div>
          <div style={{ fontSize: 13, color: "#00F5C4", fontFamily: "'Space Mono',monospace", letterSpacing: 4, marginTop: 2 }}>
            LOAN CLARITY APP
          </div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", marginTop: 6, fontFamily: "'DM Sans',sans-serif" }}>
            by <strong style={{ color: "rgba(255,255,255,0.6)" }}>Rafi Shaik</strong>
          </div>
        </div>

        {/* App name origin */}
        <div style={{ background: "rgba(255,215,0,0.06)", border: "1px solid rgba(255,215,0,0.18)", borderRadius: 16, padding: "18px", marginBottom: 14 }}>
          <div style={{ fontSize: 10, color: "#FFD700", fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 10 }}>APP NAME ORIGIN</div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.65)", fontFamily: "'DM Sans',sans-serif", lineHeight: 1.7 }}>
            <strong style={{ color: "#FFD700" }}>Ra</strong>Fi = derived from <strong style={{ color: "#FFD700" }}>Rafi Shaik</strong> — the creator.<br/>
            <strong style={{ color: "#00F5C4" }}>MONY</strong> = Money + Harmony — because managing loans should feel harmonious, not stressful.<br/><br/>
            <strong style={{ color: "#fff" }}>RaFiMONY™</strong> — A name as unique as its creator.
          </div>
        </div>

        {/* Mission */}
        <div style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, padding: "18px", marginBottom: 14 }}>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 10 }}>OUR MISSION</div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", fontFamily: "'DM Sans',sans-serif", lineHeight: 1.7 }}>
            Millions of Indians take loans from apps like KreditBee, Slice, MoneyView, Pocketly, True Balance & Branch — but very few understand exactly how much they'll pay back. <strong style={{ color: "#fff" }}>RaFiMONY</strong> makes loan repayment 100% transparent and easy to understand for every Indian.
          </div>
        </div>

        {/* Features list */}
        <div style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, padding: "18px", marginBottom: 14 }}>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", fontFamily: "'Space Mono',monospace", letterSpacing: 2, marginBottom: 12 }}>WHAT RAFIMONYTM OFFERS</div>
          {[
            ["🏠 6 Loan Types", "Personal, Home, Education, Vehicle, Business, Gold"],
            ["📊 EMI Calculator", "Exact monthly payment with full breakdown"],
            ["📅 Year-by-Year Plan", "Visual repayment timeline so you always know where you stand"],
            ["⚡ Extra EMI Impact", "See how ₹500/month extra saves you lakhs"],
            ["💡 6 Smart Strategies", "Avalanche, Snowball, Bi-weekly & more"],
            ["📖 Loan Glossary", "EMI, APR, CIBIL — all explained simply"],
          ].map(([title, desc]) => (
            <div key={title} style={{ padding: "9px 0", borderBottom: "1px solid rgba(255,255,255,0.05)", display: "flex", gap: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: accentColor, fontFamily: "'Space Mono',monospace", minWidth: 130, flexShrink: 0 }}>{title}</div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", fontFamily: "'DM Sans',sans-serif" }}>{desc}</div>
            </div>
          ))}
        </div>

        <div style={{ textAlign: "center", fontSize: 11, color: "rgba(255,255,255,0.2)", fontFamily: "'Space Mono',monospace", letterSpacing: 1 }}>
          RaFiMONY™ v1.0 · © 2025 Rafi Shaik · All Rights Reserved
        </div>
      </div>
      <NavBar />
    </div>
  );
}
