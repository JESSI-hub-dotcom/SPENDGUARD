import { useState, useRef, useEffect } from "react";

const CATEGORIES = {
  "junk food": { emoji: "🍟", color: "#FF4444", limit: 300 },
  "clothes": { emoji: "👗", color: "#FF8C00", limit: 500 },
  "entertainment": { emoji: "🎮", color: "#9B59B6", limit: 400 },
  "groceries": { emoji: "🛒", color: "#27AE60", limit: 2000 },
  "transport": { emoji: "🚌", color: "#2980B9", limit: 800 },
  "education": { emoji: "📚", color: "#16A085", limit: 5000 },
  "health": { emoji: "💊", color: "#E74C3C", limit: 1000 },
  "other": { emoji: "💸", color: "#7F8C8D", limit: 1000 },
};

const MERCHANTS = [
  "Swiggy", "Zomato", "McDonald's", "KFC", "Domino's",
  "Amazon", "Flipkart", "Myntra", "Ajio",
  "BMTC", "Ola", "Uber", "Metro Rail",
  "BookMyShow", "Steam", "Netflix",
  "Apollo Pharmacy", "MedPlus",
  "D-Mart", "Big Bazaar", "Reliance Smart",
];

export default function SpendGuard() {
  const [transactions, setTransactions] = useState([]);

  const [merchant, setMerchant] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
const [pendingMerchant, setPendingMerchant] = useState("");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [terminalLines, setTerminalLines] = useState([
    "$ SpendGuard terminal v1.0 initialized...",
    "$ Gemini AI engine loaded ✓",
    "$ Awaiting transaction input...",
  ]);
  const terminalRef = useRef(null);

  const monthlySpend = {
    "junk food": 0,
    "clothes": 0,
    "entertainment": 0,
    "groceries": 0,
    "transport": 0,
    "education": 0,
    "health": 0,
    "other": 0,
    ...transactions
    .filter(t => t.status !== "blocked")
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {})
  };

  const addTerminalLine = (line) => {
    setTerminalLines(prev => [...prev, line]);
    setTimeout(() => {
      if (terminalRef.current) {
        terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
      }
    }, 50);
  };

  const analyzeTransaction = async () => {
    if (!merchant || !amount) return;
    setLoading(true);
    addTerminalLine(`$ Intercepting UPI → ${merchant} ₹${amount}`);
    addTerminalLine("$ Sending to Gemini AI for analysis...");

    const spendSummary = Object.entries(monthlySpend)
      .map(([cat, spent]) => `${cat}: ₹${spent} spent (limit ₹${CATEGORIES[cat]?.limit})`)
      .join(", ");

    const prompt = `You are SpendGuard, an AI financial guardian for Indian college students.
Analyze this UPI transaction and decide: ALLOW, WARN, or BLOCK.
Transaction: ₹${amount} to "${merchant}"
User's monthly spend so far: ${spendSummary}
Rules:
- Merchant category guide: Swiggy/Zomato/McDonald's/KFC/Domino's = junk food, Myntra/Ajio/Amazon fashion = clothes, Netflix/BookMyShow/Steam = entertainment, DMart/BigBazaar = groceries, Ola/Uber/Metro = transport, books/courses = education, pharmacy/hospital = health
- BLOCK if it's junk food/impulse buy AND they've already spent more than 70% of that category limit
- WARN if it's a non-essential purchase but within limits
- ALLOW if it's essential (groceries, transport, health, education)
- Be sassy and fun for a college student!
- Swiggy and Zomato are ALWAYS junk food, never other
- Myntra and Ajio are ALWAYS clothes
- Ola and Uber are ALWAYS transport
Respond ONLY in this JSON format (no markdown, no backticks):
{
  "decision": "ALLOW or WARN or BLOCK",
  "category":"must be exactly one of these words: junk food, clothes, entertainment, groceries, transport, education, health, other"
  "reason": "short fun reason under 20 words",
  "savingsTip": "one quick money tip under 15 words"
}`;

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=YOUR_GEMINI_API_KEY_HERE`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        }),
      });

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      console.log("Gemini response:", text);
      const clean = text.replace(/```json|```/g, "").trim();
      const result = JSON.parse(clean);

      const newTx = {
        id: Date.now(),
        merchant,
        amount: parseInt(amount),
        category: (() => {
  const m = merchant.toLowerCase();
  if (["swiggy","zomato","mcdonald","kfc","domino","burger king","pizza"].some(x => m.includes(x))) return "junk food";
  if (["myntra","ajio","fashion","clothes","dress"].some(x => m.includes(x))) return "clothes";
  if (["netflix","bookmyshow","steam","hotstar"].some(x => m.includes(x))) return "entertainment";
  if (["dmart","bigbazaar","reliance","grocery"].some(x => m.includes(x))) return "groceries";
  if (["ola","uber","metro","bus","bmtc"].some(x => m.includes(x))) return "transport";
  if (["pharmacy","apollo","medplus","hospital"].some(x => m.includes(x))) return "health";
  if (["course","udemy","book","college"].some(x => m.includes(x))) return "education";
  return result.category || "other";
})(),
        status: result.decision?.toLowerCase() || "allowed",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        reason: result.reason || "Transaction processed.",
        savingsTip: result.savingsTip,
      };

      setTransactions(prev => [newTx, ...prev]);
      addTerminalLine(`$ Category: ${result.category?.toUpperCase()}`);
      addTerminalLine(`$ Decision: ${result.decision} → ${result.reason}`);
      if (result.savingsTip) addTerminalLine(`$ 💡 Tip: ${result.savingsTip}`);
      addTerminalLine("$ Done. Awaiting next transaction...");
      setMerchant("");
      setAmount("");
    } catch (err) {
      addTerminalLine("$ Error: Could not analyze. Check API key.");
    }
    setLoading(false);
  };

  const statusConfig = {
    allowed: { bg: "#0D2818", border: "#27AE60", text: "#2ECC71", label: "ALLOWED ✓" },
    warned: { bg: "#2D1B00", border: "#E67E22", text: "#F39C12", label: "WARNED ⚠" },
    blocked: { bg: "#2D0000", border: "#E74C3C", text: "#FF4444", label: "BLOCKED ✗" },
  };

  const totalSpent = Object.values(monthlySpend).reduce((a, b) => a + b, 0);
  const savedAmount = transactions.filter(t => t.status === "blocked").reduce((sum, t) => sum + t.amount, 0);

  return (
    <div style={{ minHeight: "100vh", background: "#0A0A0F", color: "#E8E8F0", fontFamily: "'Courier New', monospace" }}>
      <div style={{ background: "linear-gradient(135deg, #0D0D1A 0%, #1A0D2E 100%)", borderBottom: "1px solid #2A1F4A", padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ width: 36, height: 36, background: "linear-gradient(135deg, #7B2FBE, #E040FB)", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🛡️</div>
          <div>
            <div style={{ fontWeight: "bold", fontSize: 16, letterSpacing: 2, color: "#E040FB" }}>SPENDGUARD</div>
            <div style={{ fontSize: 10, color: "#7B6A9E", letterSpacing: 1 }}>AI-POWERED UPI GUARDIAN</div>
          </div>
        </div>
        <div style={{ background: "#0D2818", border: "1px solid #27AE60", borderRadius: 20, padding: "4px 12px", fontSize: 11, color: "#2ECC71" }}>● ACTIVE</div>
      </div>

      <div style={{ display: "flex", borderBottom: "1px solid #1A1A2E", background: "#0D0D1A" }}>
        {["dashboard", "terminal", "history"].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{ flex: 1, padding: "12px", background: activeTab === tab ? "#1A0D2E" : "transparent", border: "none", borderBottom: activeTab === tab ? "2px solid #E040FB" : "2px solid transparent", color: activeTab === tab ? "#E040FB" : "#7B6A9E", cursor: "pointer", fontSize: 11, letterSpacing: 1, textTransform: "uppercase", fontFamily: "'Courier New', monospace" }}>
            {tab === "dashboard" ? "📊 Dashboard" : tab === "terminal" ? "⌨️ Terminal" : "📋 History"}
          </button>
        ))}
      </div>

      <div style={{ padding: "16px" }}>
        {activeTab === "dashboard" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
              {[
                { label: "SPENT", value: `₹${totalSpent.toLocaleString()}`, color: "#E040FB" },
                { label: "SAVED", value: `₹${savedAmount}`, color: "#2ECC71" },
                { label: "BLOCKED", value: transactions.filter(t => t.status === "blocked").length, color: "#FF4444" },
              ].map(s => (
                <div key={s.label} style={{ background: "#0D0D1A", border: "1px solid #1A1A2E", borderRadius: 10, padding: "12px 8px", textAlign: "center" }}>
                  <div style={{ fontSize: 18, fontWeight: "bold", color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 9, color: "#7B6A9E", marginTop: 2 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <div style={{ background: "#0D0D1A", border: "1px solid #2A1F4A", borderRadius: 12, padding: 16, marginBottom: 16 }}>
              <div style={{ fontSize: 11, color: "#E040FB", letterSpacing: 1, marginBottom: 12 }}>⚡ ANALYZE TRANSACTION</div>
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10, color: "#7B6A9E", marginBottom: 4 }}>MERCHANT / APP NAME</div>
                <input list="merchants" value={merchant} onChange={e => setMerchant(e.target.value)} placeholder="e.g. Swiggy, Zomato, Myntra..." style={{ width: "100%", padding: "10px 12px", background: "#12121F", border: "1px solid #2A1F4A", borderRadius: 8, color: "#E8E8F0", fontSize: 13, fontFamily: "'Courier New', monospace", boxSizing: "border-box" }} />
                <datalist id="merchants">{MERCHANTS.map(m => <option key={m} value={m} />)}</datalist>
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 10, color: "#7B6A9E", marginBottom: 4 }}>AMOUNT (₹)</div>
                <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0" style={{ width: "100%", padding: "10px 12px", background: "#12121F", border: "1px solid #2A1F4A", borderRadius: 8, color: "#E8E8F0", fontSize: 20, fontFamily: "'Courier New', monospace", boxSizing: "border-box" }} />
              </div>
              <button onClick={analyzeTransaction} disabled={loading || !merchant || !amount} style={{ width: "100%", padding: "12px", background: loading ? "#1A0D2E" : "linear-gradient(135deg, #7B2FBE, #E040FB)", border: "none", borderRadius: 8, color: "white", fontSize: 13, fontWeight: "bold", cursor: loading ? "not-allowed" : "pointer", letterSpacing: 2, fontFamily: "'Courier New', monospace", opacity: (!merchant || !amount) ? 0.5 : 1 }}>
                {loading ? "🔍 ANALYZING..." : "⚡ ANALYZE WITH AI"}
              </button>
            </div>

            <div style={{ background: "#0D0D1A", border: "1px solid #1A1A2E", borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 11, color: "#E040FB", letterSpacing: 1, marginBottom: 12 }}>📊 MONTHLY BUDGET</div>
              {Object.entries(monthlySpend).map(([cat, spent]) => {
                const limit = CATEGORIES[cat]?.limit || 1000;
                const pct = Math.min((spent / limit) * 100, 100);
                const over = pct >= 90;
                return (
                  <div key={cat} style={{ marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                      <span style={{ fontSize: 11, color: over ? "#FF4444" : "#A8A0C0" }}>{CATEGORIES[cat]?.emoji} {cat}</span>
                      <span style={{ fontSize: 10, color: over ? "#FF4444" : "#7B6A9E" }}>₹{spent} / ₹{limit}</span>
                    </div>
                    <div style={{ height: 5, background: "#1A1A2E", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: over ? "linear-gradient(90deg, #FF4444, #FF6B6B)" : pct > 60 ? "linear-gradient(90deg, #E67E22, #F39C12)" : "linear-gradient(90deg, #7B2FBE, #E040FB)", borderRadius: 3 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "terminal" && (
          <div>
            <div ref={terminalRef} style={{ background: "#050510", border: "1px solid #1A2E1A", borderRadius: 10, padding: 16, height: 320, overflowY: "auto", marginBottom: 16 }}>
              {terminalLines.map((line, i) => (
                <div key={i} style={{ fontSize: 12, color: line.includes("BLOCK") ? "#FF4444" : line.includes("WARN") ? "#F39C12" : line.includes("ALLOW") ? "#2ECC71" : line.includes("💡") ? "#E040FB" : "#3ECF3E", marginBottom: 4, lineHeight: 1.5 }}>{line}</div>
              ))}
              <div style={{ color: "#3ECF3E", fontSize: 12 }}>█</div>
            </div>
          </div>
        )}

        {activeTab === "history" && (
          <div>
            {transactions.map(tx => {
              const cfg = statusConfig[tx.status] || statusConfig.allowed;
              const cat = CATEGORIES[tx.category];
              return (
                <div key={tx.id} style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 10, padding: 14, marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <div style={{ fontSize: 22, width: 38, height: 38, background: "#0A0A0F", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>{cat?.emoji || "💸"}</div>
                      <div>
                        <div style={{ fontWeight: "bold", fontSize: 14, color: "#E8E8F0" }}>{tx.merchant}</div>
                        <div style={{ fontSize: 10, color: "#7B6A9E" }}>{tx.category} · {tx.time}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: "bold", fontSize: 16, color: cfg.text }}>₹{tx.amount}</div>
                      <div style={{ fontSize: 9, color: cfg.text, border: `1px solid ${cfg.border}`, borderRadius: 4, padding: "1px 6px", marginTop: 2, letterSpacing: 1 }}>{cfg.label}</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 10, padding: "8px 10px", background: "#0A0A0F", borderRadius: 6, fontSize: 11, color: "#A8A0C0" }}>{tx.reason}</div>
                  {tx.savingsTip && <div style={{ marginTop: 6, fontSize: 10, color: "#E040FB" }}>💡 {tx.savingsTip}</div>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}