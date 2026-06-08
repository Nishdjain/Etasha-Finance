import { useState, useMemo, useEffect } from "react";

// ── constants ──────────────────────────────────────────────────────────────
const INCOME_CATS = ["Sales - Retail", "Sales - Wholesale", "Sales - Custom Orders", "Advance Received", "Other Income"];
const EXPENSE_CATS = ["Raw Materials", "Labour / Tailoring", "Packaging", "Shipping & Logistics", "Marketing", "Studio / Rent", "Utilities", "Salaries", "Miscellaneous"];
const CATS = { income: INCOME_CATS, expense: EXPENSE_CATS };

const PENDING_STATUS = { pending: "Pending", partial: "Partial", received: "Received", overdue: "Overdue" };
const STATUS_COLORS = { pending: "#c26a1a", partial: "#b8860b", received: "#3d7a5c", overdue: "#9c3a2e" };
const STATUS_BG = { pending: "#fdf3e7", partial: "#fdf8ed", received: "#e8f5ef", overdue: "#fdecea" };

const fmt = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);
const today = () => new Date().toISOString().split("T")[0];
const uid = () => Math.random().toString(36).substr(2, 9);
const dateLabel = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const monthLabel = (m) => { const [y, mo] = m.split("-"); return new Date(y, mo - 1).toLocaleString("en-IN", { month: "long", year: "numeric" }); };

const SAMPLE_ENTRIES = [
  { id: "s1", date: "2026-05-10", type: "income", category: "Sales - Retail", amount: 18500, person: "Walk-in Customer", note: "Summer collection" },
  { id: "s2", date: "2026-05-12", type: "expense", category: "Raw Materials", amount: 6200, person: "Sharma Fabrics", note: "Georgette rolls" },
  { id: "s3", date: "2026-05-15", type: "income", category: "Sales - Custom Orders", amount: 32000, person: "Priya Mehta", note: "Wedding lehenga" },
  { id: "s4", date: "2026-05-18", type: "expense", category: "Labour / Tailoring", amount: 8500, person: "Raju Tailor", note: "Stitching x5 pieces" },
  { id: "s5", date: "2026-05-22", type: "income", category: "Sales - Wholesale", amount: 54000, person: "Lotus Boutique", note: "Bulk order" },
  { id: "s6", date: "2026-06-01", type: "expense", category: "Salaries", amount: 15000, person: "Raju Tailor", note: "June salary" },
  { id: "s7", date: "2026-06-03", type: "income", category: "Sales - Retail", amount: 9200, person: "Walk-in Customer", note: "" },
];

const SAMPLE_PENDING = [
  { id: "p1", date: "2026-05-15", dueDate: "2026-06-15", type: "receivable", person: "Priya Mehta", description: "Balance for wedding lehenga", totalAmount: 32000, paidAmount: 16000, status: "partial", notes: "Remaining to collect on delivery" },
  { id: "p2", date: "2026-05-22", dueDate: "2026-06-10", type: "receivable", person: "Lotus Boutique", description: "Wholesale order payment", totalAmount: 54000, paidAmount: 0, status: "overdue", notes: "Follow up needed" },
  { id: "p3", date: "2026-06-01", dueDate: "2026-06-20", type: "payable", person: "Sharma Fabrics", description: "Fabric order balance", totalAmount: 12000, paidAmount: 0, status: "pending", notes: "Net 30 terms" },
];

// ── reusable sub-components ────────────────────────────────────────────────
const Label = ({ children }) => (
  <span className="sans" style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: "var(--muted)", display: "block", marginBottom: 6 }}>{children}</span>
);

const Input = ({ style, ...props }) => (
  <input style={{ width: "100%", border: "1px solid var(--border)", background: "var(--warm)", padding: "10px 14px", fontSize: 14, borderRadius: 2, color: "var(--brown)", transition: "border-color 0.2s, background 0.2s", fontFamily: "'Jost', sans-serif", ...style }}
    onFocus={e => { e.target.style.borderColor = "var(--gold)"; e.target.style.background = "white"; }}
    onBlur={e => { e.target.style.borderColor = "var(--border)"; e.target.style.background = "var(--warm)"; }}
    {...props} />
);

const Select = ({ style, children, ...props }) => (
  <select style={{ width: "100%", border: "1px solid var(--border)", background: "var(--warm)", padding: "10px 14px", fontSize: 14, borderRadius: 2, color: "var(--brown)", fontFamily: "'Jost', sans-serif", ...style }} {...props}>{children}</select>
);

const Badge = ({ type }) => (
  <span className="sans" style={{ display: "inline-block", padding: "3px 10px", borderRadius: 20, fontSize: 11, background: type === "income" ? "#e8f5ef" : "#fdecea", color: type === "income" ? "var(--green)" : "var(--red)" }}>{type}</span>
);

const StatusBadge = ({ status }) => (
  <span className="sans" style={{ display: "inline-block", padding: "3px 10px", borderRadius: 20, fontSize: 11, background: STATUS_BG[status], color: STATUS_COLORS[status] }}>{PENDING_STATUS[status]}</span>
);

const Overlay = ({ onClose, children }) => (
  <div onClick={e => e.target === e.currentTarget && onClose()} style={{ position: "fixed", inset: 0, background: "rgba(44,36,22,0.55)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
    <div style={{ background: "white", borderRadius: 2, width: "100%", maxWidth: 540, maxHeight: "90vh", overflowY: "auto", padding: "36px 36px 32px", border: "1px solid var(--border)", boxShadow: "0 8px 40px rgba(44,36,22,0.15)" }}>
      {children}
    </div>
  </div>
);

// ── main app ───────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("dashboard");

  // persistent state
  const [entries, setEntries] = useState(() => {
    try { const s = localStorage.getItem("etasha_entries"); return s ? JSON.parse(s) : SAMPLE_ENTRIES; } catch { return SAMPLE_ENTRIES; }
  });
  const [pending, setPending] = useState(() => {
    try { const s = localStorage.getItem("etasha_pending"); return s ? JSON.parse(s) : SAMPLE_PENDING; } catch { return SAMPLE_PENDING; }
  });

  useEffect(() => { try { localStorage.setItem("etasha_entries", JSON.stringify(entries)); } catch {} }, [entries]);
  useEffect(() => { try { localStorage.setItem("etasha_pending", JSON.stringify(pending)); } catch {} }, [pending]);

  // entry form state
  const blankEntry = { date: today(), type: "income", category: INCOME_CATS[0], amount: "", person: "", note: "" };
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [entryForm, setEntryForm] = useState(blankEntry);
  const [editEntryId, setEditEntryId] = useState(null);
  const [deleteEntryId, setDeleteEntryId] = useState(null);

  // pending form state
  const blankPending = { date: today(), dueDate: "", type: "receivable", person: "", description: "", totalAmount: "", paidAmount: "", status: "pending", notes: "" };
  const [showPendingForm, setShowPendingForm] = useState(false);
  const [pendingForm, setPendingForm] = useState(blankPending);
  const [editPendingId, setEditPendingId] = useState(null);
  const [deletePendingId, setDeletePendingId] = useState(null);

  // ledger filters
  const [fType, setFType] = useState("all");
  const [fMonth, setFMonth] = useState("");
  const [fPerson, setFPerson] = useState("");

  // person tab
  const [personSearch, setPersonSearch] = useState("");

  // ── derived data ──
  const totalIncome = entries.filter(e => e.type === "income").reduce((s, e) => s + +e.amount, 0);
  const totalExpense = entries.filter(e => e.type === "expense").reduce((s, e) => s + +e.amount, 0);
  const net = totalIncome - totalExpense;

  const totalReceivable = pending.filter(p => p.type === "receivable" && p.status !== "received").reduce((s, p) => s + (+p.totalAmount - +p.paidAmount), 0);
  const totalPayable = pending.filter(p => p.type === "payable" && p.status !== "received").reduce((s, p) => s + (+p.totalAmount - +p.paidAmount), 0);
  const overdueCount = pending.filter(p => p.status === "overdue").length;

  const allPersons = useMemo(() => [...new Set(entries.map(e => e.person).filter(Boolean))].sort(), [entries]);

  const filteredEntries = useMemo(() => entries
    .filter(e => fType === "all" || e.type === fType)
    .filter(e => !fMonth || e.date.startsWith(fMonth))
    .filter(e => !fPerson || e.person.toLowerCase().includes(fPerson.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date)), [entries, fType, fMonth, fPerson]);

  const personLedger = useMemo(() => !personSearch ? [] : entries.filter(e => e.person.toLowerCase().includes(personSearch.toLowerCase())).sort((a, b) => b.date.localeCompare(a.date)), [entries, personSearch]);
  const personPending = useMemo(() => !personSearch ? [] : pending.filter(p => p.person.toLowerCase().includes(personSearch.toLowerCase())), [pending, personSearch]);
  const personIncome = personLedger.filter(e => e.type === "income").reduce((s, e) => s + +e.amount, 0);
  const personExpense = personLedger.filter(e => e.type === "expense").reduce((s, e) => s + +e.amount, 0);

  const monthlyData = useMemo(() => {
    const map = {};
    entries.forEach(e => { const m = e.date.substr(0, 7); if (!map[m]) map[m] = { income: 0, expense: 0 }; map[m][e.type] += +e.amount; });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0])).map(([month, d]) => ({ month, ...d }));
  }, [entries]);

  const categoryData = useMemo(() => {
    const map = {};
    entries.forEach(e => { if (!map[e.category]) map[e.category] = { total: 0, type: e.type }; map[e.category].total += +e.amount; });
    return Object.entries(map).sort((a, b) => b[1].total - a[1].total);
  }, [entries]);

  const expensesByDate = useMemo(() => {
    const map = {};
    entries.filter(e => e.type === "expense").forEach(e => { if (!map[e.date]) map[e.date] = []; map[e.date].push(e); });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [entries]);

  const maxBar = Math.max(...monthlyData.map(m => Math.max(m.income, m.expense)), 1);

  // ── entry handlers ──
  const handleEntryChange = (k, v) => {
    const u = { ...entryForm, [k]: v };
    if (k === "type") u.category = CATS[v][0];
    setEntryForm(u);
  };
  const submitEntry = () => {
    if (!entryForm.amount || !entryForm.date) return;
    const record = { ...entryForm, amount: +entryForm.amount };
    if (editEntryId) { setEntries(entries.map(e => e.id === editEntryId ? { ...record, id: editEntryId } : e)); setEditEntryId(null); }
    else { setEntries([...entries, { ...record, id: uid() }]); }
    setEntryForm(blankEntry); setShowEntryForm(false);
  };
  const openEditEntry = (e) => { setEntryForm({ ...e }); setEditEntryId(e.id); setShowEntryForm(true); };
  const confirmDeleteEntry = () => { setEntries(entries.filter(e => e.id !== deleteEntryId)); setDeleteEntryId(null); };

  // ── pending handlers ──
  const handlePendingChange = (k, v) => setPendingForm(f => ({ ...f, [k]: v }));
  const submitPending = () => {
    if (!pendingForm.person || !pendingForm.totalAmount) return;
    const record = { ...pendingForm, totalAmount: +pendingForm.totalAmount, paidAmount: +pendingForm.paidAmount || 0 };
    if (editPendingId) { setPending(pending.map(p => p.id === editPendingId ? { ...record, id: editPendingId } : p)); setEditPendingId(null); }
    else { setPending([...pending, { ...record, id: uid() }]); }
    setPendingForm(blankPending); setShowPendingForm(false);
  };
  const openEditPending = (p) => { setPendingForm({ ...p, totalAmount: String(p.totalAmount), paidAmount: String(p.paidAmount) }); setEditPendingId(p.id); setShowPendingForm(true); };
  const confirmDeletePending = () => { setPending(pending.filter(p => p.id !== deletePendingId)); setDeletePendingId(null); };
  const markReceived = (id) => setPending(pending.map(p => p.id === id ? { ...p, status: "received", paidAmount: p.totalAmount } : p));

  // ── styles ──
  const S = {
    page: { maxWidth: 1100, margin: "0 auto", padding: "32px 24px" },
    card: { background: "white", border: "1px solid var(--border)", borderRadius: 2, padding: 24 },
    statCard: { background: "white", border: "1px solid var(--border)", borderRadius: 2, padding: "20px 24px" },
    tabBtn: (active) => ({ background: "none", border: "none", padding: "10px 20px", fontSize: 13, letterSpacing: "1.5px", textTransform: "uppercase", color: active ? "var(--gold)" : "var(--muted)", borderBottom: active ? "2px solid var(--gold)" : "2px solid transparent", cursor: "pointer", transition: "all 0.2s", fontFamily: "'Jost', sans-serif" }),
    btnPrimary: { background: "var(--gold)", color: "white", border: "none", padding: "11px 24px", fontSize: 12, letterSpacing: "1.5px", textTransform: "uppercase", borderRadius: 2, cursor: "pointer" },
    btnOutline: { background: "none", border: "1px solid var(--border)", color: "var(--muted)", padding: "9px 18px", fontSize: 11, letterSpacing: "1px", textTransform: "uppercase", borderRadius: 2, cursor: "pointer" },
    btnDanger: { background: "var(--red)", color: "white", border: "none", padding: "11px 24px", fontSize: 12, letterSpacing: "1.5px", textTransform: "uppercase", borderRadius: 2, cursor: "pointer" },
    th: { padding: "11px 16px", textAlign: "left", fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: "var(--muted)", fontWeight: 400, fontFamily: "'Jost', sans-serif", background: "var(--warm)", borderBottom: "1px solid var(--border)" },
    td: { padding: "12px 16px", borderBottom: "1px solid var(--border)", fontSize: 13, fontFamily: "'Jost', sans-serif" },
    iconBtn: (hoverColor) => ({ background: "none", border: "none", color: "#ccc", fontSize: 13, padding: "4px 6px", cursor: "pointer", transition: "color 0.2s" }),
  };

  const TABS = [
    { key: "dashboard", label: "Overview" },
    { key: "ledger", label: "All Entries" },
    { key: "pending", label: "Pending" + (overdueCount > 0 ? ` (${overdueCount})` : "") },
    { key: "persons", label: "By Person" },
    { key: "expenses", label: "By Date" },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ background: "white", borderBottom: "1px solid var(--border)", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 24px" }}>
          <div style={{ padding: "18px 0 10px", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <p className="sans" style={{ fontSize: 10, letterSpacing: 3, textTransform: "uppercase", color: "var(--gold)", marginBottom: 2 }}>Finance Ledger</p>
              <h1 style={{ fontSize: 24, fontWeight: 400, letterSpacing: 1 }}>Etasha <em style={{ fontWeight: 300 }}>by</em> Asha Jain</h1>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button style={{ ...S.btnOutline, fontSize: 11 }} onClick={() => { setPendingForm(blankPending); setEditPendingId(null); setShowPendingForm(true); }}>+ Pending</button>
              <button style={S.btnPrimary} onClick={() => { setEntryForm(blankEntry); setEditEntryId(null); setShowEntryForm(true); }}>+ Add Entry</button>
            </div>
          </div>
          <div style={{ display: "flex", borderTop: "1px solid var(--border)", overflowX: "auto" }}>
            {TABS.map(t => <button key={t.key} style={S.tabBtn(tab === t.key)} onClick={() => setTab(t.key)}>{t.label}</button>)}
          </div>
        </div>
      </div>

      <div style={S.page}>

        {/* ── DASHBOARD ── */}
        {tab === "dashboard" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 28 }}>
              {[
                { label: "Total Income", value: fmt(totalIncome), color: "var(--green)" },
                { label: "Total Expenses", value: fmt(totalExpense), color: "var(--red)" },
                { label: "Net Balance", value: fmt(net), color: net >= 0 ? "var(--green)" : "var(--red)", accent: true },
                { label: "To Receive", value: fmt(totalReceivable), color: "var(--orange)" },
                { label: "To Pay", value: fmt(totalPayable), color: "var(--red)" },
              ].map(s => (
                <div key={s.label} style={{ ...S.statCard, borderLeft: s.accent ? `3px solid ${s.color}` : undefined }}>
                  <p className="sans" style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>{s.label}</p>
                  <p style={{ fontSize: 26, fontWeight: 500, color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 22 }}>
              {/* Monthly chart */}
              <div style={S.card}>
                <p style={{ fontSize: 17, marginBottom: 4 }}>Monthly Overview</p>
                <p className="sans" style={{ fontSize: 12, color: "var(--muted)", marginBottom: 22 }}>Income vs Expenses</p>
                {monthlyData.length === 0 ? <p className="sans" style={{ color: "var(--muted)", fontSize: 13 }}>No data yet</p> : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                    {monthlyData.map(({ month, income, expense }) => (
                      <div key={month}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                          <span className="sans" style={{ fontSize: 12, color: "var(--muted)" }}>{monthLabel(month)}</span>
                          <span className="sans" style={{ fontSize: 12, color: income - expense >= 0 ? "var(--green)" : "var(--red)" }}>{fmt(income - expense)}</span>
                        </div>
                        {[["IN", income, "var(--green)"], ["OUT", expense, "var(--red)"]].map(([lbl, val, col]) => (
                          <div key={lbl} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                            <span className="sans" style={{ fontSize: 10, width: 26, color: col, textAlign: "right" }}>{lbl}</span>
                            <div style={{ flex: 1, background: "#f0f0ec", borderRadius: 2, height: 7 }}>
                              <div style={{ width: `${(val / maxBar) * 100}%`, background: col, height: "100%", borderRadius: 2, transition: "width 0.6s" }} />
                            </div>
                            <span className="sans" style={{ fontSize: 10, width: 68, color: col }}>{fmt(val)}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Category breakdown */}
              <div style={S.card}>
                <p style={{ fontSize: 17, marginBottom: 4 }}>By Category</p>
                <p className="sans" style={{ fontSize: 12, color: "var(--muted)", marginBottom: 22 }}>All-time totals</p>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {categoryData.map(([cat, { total, type }]) => {
                    const base = type === "income" ? totalIncome : totalExpense;
                    const pct = base ? Math.round((total / base) * 100) : 0;
                    const col = type === "income" ? "var(--green)" : "var(--red)";
                    return (
                      <div key={cat}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                          <span className="sans" style={{ fontSize: 11 }}>{cat}</span>
                          <span className="sans" style={{ fontSize: 11, color: "var(--muted)" }}>{fmt(total)}</span>
                        </div>
                        <div style={{ background: "#f0f0ec", borderRadius: 2, height: 5 }}>
                          <div style={{ width: `${pct}%`, background: col, height: "100%", borderRadius: 2 }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Overdue alerts */}
            {overdueCount > 0 && (
              <div style={{ marginTop: 22, background: "#fdecea", border: "1px solid #f5c6c3", borderRadius: 2, padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <span className="sans" style={{ fontSize: 12, color: "var(--red)", fontWeight: 500 }}>⚠ {overdueCount} overdue payment{overdueCount > 1 ? "s" : ""}</span>
                  <span className="sans" style={{ fontSize: 12, color: "var(--red)", marginLeft: 8 }}>— check the Pending tab</span>
                </div>
                <button style={{ ...S.btnOutline, borderColor: "var(--red)", color: "var(--red)", fontSize: 10 }} onClick={() => setTab("pending")}>View</button>
              </div>
            )}
          </div>
        )}

        {/* ── LEDGER ── */}
        {tab === "ledger" && (
          <div>
            <div style={{ display: "flex", gap: 10, marginBottom: 22, flexWrap: "wrap" }}>
              <Select style={{ width: "auto", minWidth: 130 }} value={fType} onChange={e => setFType(e.target.value)}>
                <option value="all">All Types</option>
                <option value="income">Income</option>
                <option value="expense">Expenses</option>
              </Select>
              <Input type="month" style={{ width: "auto" }} value={fMonth} onChange={e => setFMonth(e.target.value)} />
              <Input style={{ width: 200 }} value={fPerson} onChange={e => setFPerson(e.target.value)} placeholder="Search by person…" />
              {(fType !== "all" || fMonth || fPerson) && <button style={S.btnOutline} onClick={() => { setFType("all"); setFMonth(""); setFPerson(""); }}>Clear</button>}
            </div>
            <div style={{ ...S.card, padding: 0, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr>{["Date", "Type", "Category", "Person / Vendor", "Note", "Amount", ""].map(h => <th key={h} style={S.th}>{h}</th>)}</tr></thead>
                <tbody>
                  {filteredEntries.length === 0
                    ? <tr><td colSpan={7} style={{ ...S.td, textAlign: "center", padding: 40, color: "var(--muted)" }}>No entries found</td></tr>
                    : filteredEntries.map(e => (
                      <tr key={e.id} style={{ cursor: "default" }} onMouseEnter={ev => ev.currentTarget.style.background = "var(--warm)"} onMouseLeave={ev => ev.currentTarget.style.background = ""}>
                        <td style={{ ...S.td, color: "var(--muted)" }}>{dateLabel(e.date)}</td>
                        <td style={S.td}><Badge type={e.type} /></td>
                        <td style={S.td}>{e.category}</td>
                        <td style={S.td}>{e.person || "—"}</td>
                        <td style={{ ...S.td, color: "var(--muted)", fontSize: 12 }}>{e.note || "—"}</td>
                        <td style={{ ...S.td, fontWeight: 500, color: e.type === "income" ? "var(--green)" : "var(--red)" }}>{e.type === "expense" ? "−" : "+"}{fmt(e.amount)}</td>
                        <td style={{ ...S.td, padding: "12px 8px" }}>
                          <button style={S.iconBtn()} onMouseEnter={e => e.target.style.color = "var(--gold)"} onMouseLeave={e => e.target.style.color = "#ccc"} onClick={() => openEditEntry(e)} title="Edit">✎</button>
                          <button style={S.iconBtn()} onMouseEnter={e => e.target.style.color = "var(--red)"} onMouseLeave={e => e.target.style.color = "#ccc"} onClick={() => setDeleteEntryId(e.id)} title="Delete">✕</button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <p className="sans" style={{ marginTop: 10, textAlign: "right", fontSize: 12, color: "var(--muted)" }}>{filteredEntries.length} entries</p>
          </div>
        )}

        {/* ── PENDING ── */}
        {tab === "pending" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14, marginBottom: 28 }}>
              {[
                { label: "To Receive", value: fmt(totalReceivable), color: "var(--green)" },
                { label: "To Pay Out", value: fmt(totalPayable), color: "var(--red)" },
                { label: "Overdue", value: overdueCount + " item" + (overdueCount !== 1 ? "s" : ""), color: "var(--red)" },
                { label: "Total Tracked", value: pending.length + " item" + (pending.length !== 1 ? "s" : ""), color: "var(--brown)" },
              ].map(s => (
                <div key={s.label} style={S.statCard}>
                  <p className="sans" style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>{s.label}</p>
                  <p style={{ fontSize: 22, fontWeight: 500, color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>

            {/* Receivables */}
            {["receivable", "payable"].map(ptype => {
              const items = pending.filter(p => p.type === ptype).sort((a, b) => {
                const order = { overdue: 0, partial: 1, pending: 2, received: 3 };
                return order[a.status] - order[b.status];
              });
              return (
                <div key={ptype} style={{ marginBottom: 28 }}>
                  <p style={{ fontSize: 19, marginBottom: 14, fontWeight: 400 }}>{ptype === "receivable" ? "Money to Receive" : "Money to Pay"}</p>
                  {items.length === 0
                    ? <div style={{ ...S.card, textAlign: "center", padding: 30 }}><p className="sans" style={{ color: "var(--muted)", fontSize: 13 }}>No {ptype === "receivable" ? "receivables" : "payables"} added</p></div>
                    : (
                      <div style={{ ...S.card, padding: 0, overflow: "hidden" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                          <thead><tr>{["Person", "Description", "Due Date", "Total", "Paid", "Balance", "Status", ""].map(h => <th key={h} style={S.th}>{h}</th>)}</tr></thead>
                          <tbody>
                            {items.map(p => {
                              const balance = +p.totalAmount - +p.paidAmount;
                              return (
                                <tr key={p.id} style={{ opacity: p.status === "received" ? 0.55 : 1 }} onMouseEnter={ev => ev.currentTarget.style.background = "var(--warm)"} onMouseLeave={ev => ev.currentTarget.style.background = ""}>
                                  <td style={{ ...S.td, fontWeight: 500 }}>{p.person}</td>
                                  <td style={{ ...S.td, color: "var(--muted)", fontSize: 12 }}>{p.description || "—"}</td>
                                  <td style={{ ...S.td, color: p.status === "overdue" ? "var(--red)" : "var(--muted)" }}>{p.dueDate ? dateLabel(p.dueDate) : "—"}</td>
                                  <td style={S.td}>{fmt(p.totalAmount)}</td>
                                  <td style={{ ...S.td, color: "var(--green)" }}>{fmt(p.paidAmount)}</td>
                                  <td style={{ ...S.td, fontWeight: 500, color: balance > 0 ? (ptype === "receivable" ? "var(--orange)" : "var(--red)") : "var(--green)" }}>{balance > 0 ? fmt(balance) : "✓ Clear"}</td>
                                  <td style={S.td}><StatusBadge status={p.status} /></td>
                                  <td style={{ ...S.td, padding: "12px 8px" }}>
                                    {p.status !== "received" && <button style={{ ...S.iconBtn(), fontSize: 11, marginRight: 2 }} onMouseEnter={e => e.target.style.color = "var(--green)"} onMouseLeave={e => e.target.style.color = "#ccc"} onClick={() => markReceived(p.id)} title="Mark received">✓</button>}
                                    <button style={S.iconBtn()} onMouseEnter={e => e.target.style.color = "var(--gold)"} onMouseLeave={e => e.target.style.color = "#ccc"} onClick={() => openEditPending(p)} title="Edit">✎</button>
                                    <button style={S.iconBtn()} onMouseEnter={e => e.target.style.color = "var(--red)"} onMouseLeave={e => e.target.style.color = "#ccc"} onClick={() => setDeletePendingId(p.id)} title="Delete">✕</button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── BY PERSON ── */}
        {tab === "persons" && (
          <div>
            <p style={{ fontSize: 22, fontWeight: 400, marginBottom: 4 }}>Payments by Person</p>
            <p className="sans" style={{ fontSize: 13, color: "var(--muted)", marginBottom: 22 }}>All transactions & pending amounts linked to a person or vendor</p>
            <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
              <Input style={{ maxWidth: 300 }} value={personSearch} onChange={e => setPersonSearch(e.target.value)} placeholder="Type a name…" />
              {allPersons.filter(p => !personSearch || p.toLowerCase().includes(personSearch.toLowerCase())).slice(0, 8).map(p => (
                <button key={p} style={{ ...S.btnOutline, padding: "6px 12px", fontSize: 11 }} onClick={() => setPersonSearch(p)}>{p}</button>
              ))}
            </div>

            {personSearch && personLedger.length === 0 && personPending.length === 0 && (
              <div style={{ ...S.card, textAlign: "center", padding: 40 }}><p className="sans" style={{ color: "var(--muted)", fontSize: 13 }}>No entries for "{personSearch}"</p></div>
            )}

            {(personLedger.length > 0 || personPending.length > 0) && (
              <div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 14, marginBottom: 22 }}>
                  {[
                    { label: "Income from", value: fmt(personIncome), color: "var(--green)" },
                    { label: "Paid to", value: fmt(personExpense), color: "var(--red)" },
                    { label: "Transactions", value: personLedger.length, color: "var(--brown)" },
                    { label: "Pending items", value: personPending.length, color: "var(--orange)" },
                  ].map(s => (
                    <div key={s.label} style={S.statCard}>
                      <p className="sans" style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>{s.label}</p>
                      <p style={{ fontSize: 22, fontWeight: 500, color: s.color }}>{s.value}</p>
                    </div>
                  ))}
                </div>

                {personLedger.length > 0 && (
                  <div style={{ ...S.card, padding: 0, overflow: "hidden", marginBottom: 18 }}>
                    <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)" }}><p style={{ fontSize: 16 }}>Transaction Ledger — <em>{personSearch}</em></p></div>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead><tr>{["Date", "Type", "Category", "Note", "Amount"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr></thead>
                      <tbody>
                        {personLedger.map(e => (
                          <tr key={e.id}>
                            <td style={{ ...S.td, color: "var(--muted)" }}>{dateLabel(e.date)}</td>
                            <td style={S.td}><Badge type={e.type} /></td>
                            <td style={S.td}>{e.category}</td>
                            <td style={{ ...S.td, color: "var(--muted)", fontSize: 12 }}>{e.note || "—"}</td>
                            <td style={{ ...S.td, fontWeight: 500, color: e.type === "income" ? "var(--green)" : "var(--red)" }}>{e.type === "expense" ? "−" : "+"}{fmt(e.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {personPending.length > 0 && (
                  <div style={{ ...S.card, padding: 0, overflow: "hidden" }}>
                    <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)" }}><p style={{ fontSize: 16 }}>Pending Items — <em>{personSearch}</em></p></div>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead><tr>{["Description", "Type", "Due Date", "Balance", "Status"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr></thead>
                      <tbody>
                        {personPending.map(p => (
                          <tr key={p.id}>
                            <td style={S.td}>{p.description || "—"}</td>
                            <td style={S.td}><span className="sans" style={{ fontSize: 11, color: p.type === "receivable" ? "var(--green)" : "var(--red)" }}>{p.type}</span></td>
                            <td style={{ ...S.td, color: "var(--muted)" }}>{p.dueDate ? dateLabel(p.dueDate) : "—"}</td>
                            <td style={{ ...S.td, fontWeight: 500 }}>{fmt(+p.totalAmount - +p.paidAmount)}</td>
                            <td style={S.td}><StatusBadge status={p.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── BY DATE ── */}
        {tab === "expenses" && (
          <div>
            <p style={{ fontSize: 22, fontWeight: 400, marginBottom: 4 }}>Date-wise Expenses</p>
            <p className="sans" style={{ fontSize: 13, color: "var(--muted)", marginBottom: 22 }}>All outgoing payments grouped by date</p>
            {expensesByDate.length === 0
              ? <div style={{ ...S.card, textAlign: "center", padding: 40 }}><p className="sans" style={{ color: "var(--muted)", fontSize: 13 }}>No expenses yet</p></div>
              : expensesByDate.map(([date, items]) => {
                const dayTotal = items.reduce((s, e) => s + +e.amount, 0);
                return (
                  <div key={date} style={{ marginBottom: 18 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="sans" style={{ background: "var(--gold)", color: "white", padding: "4px 12px", borderRadius: 2, fontSize: 11, letterSpacing: 1 }}>{dateLabel(date)}</span>
                        <span className="sans" style={{ fontSize: 12, color: "var(--muted)" }}>{items.length} entr{items.length === 1 ? "y" : "ies"}</span>
                      </div>
                      <span className="sans" style={{ fontSize: 14, fontWeight: 500, color: "var(--red)" }}>−{fmt(dayTotal)}</span>
                    </div>
                    <div style={{ ...S.card, padding: 0, overflow: "hidden" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <tbody>
                          {items.map((e, i) => (
                            <tr key={e.id} style={{ borderBottom: i < items.length - 1 ? "1px solid var(--border)" : "none" }} onMouseEnter={ev => ev.currentTarget.style.background = "var(--warm)"} onMouseLeave={ev => ev.currentTarget.style.background = ""}>
                              <td style={{ ...S.td, borderBottom: "none" }}>{e.category}</td>
                              <td style={{ ...S.td, borderBottom: "none", color: "var(--muted)" }}>{e.person || "—"}</td>
                              <td style={{ ...S.td, borderBottom: "none", color: "var(--muted)", fontSize: 12 }}>{e.note || "—"}</td>
                              <td style={{ ...S.td, borderBottom: "none", fontWeight: 500, color: "var(--red)", textAlign: "right" }}>−{fmt(e.amount)}</td>
                              <td style={{ ...S.td, borderBottom: "none", padding: "12px 8px" }}>
                                <button style={S.iconBtn()} onMouseEnter={ev => ev.target.style.color = "var(--gold)"} onMouseLeave={ev => ev.target.style.color = "#ccc"} onClick={() => openEditEntry(e)}>✎</button>
                                <button style={S.iconBtn()} onMouseEnter={ev => ev.target.style.color = "var(--red)"} onMouseLeave={ev => ev.target.style.color = "#ccc"} onClick={() => setDeleteEntryId(e.id)}>✕</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* ── ENTRY MODAL ── */}
      {showEntryForm && (
        <Overlay onClose={() => { setShowEntryForm(false); setEditEntryId(null); }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 26 }}>
            <div>
              <p style={{ color: "var(--gold-light)", letterSpacing: 4, fontSize: 16 }}>✦ ✦ ✦</p>
              <p style={{ fontSize: 22, fontWeight: 400, marginTop: 4 }}>{editEntryId ? "Edit Entry" : "New Entry"}</p>
            </div>
            <button onClick={() => { setShowEntryForm(false); setEditEntryId(null); }} style={{ background: "none", border: "none", fontSize: 22, color: "var(--muted)", cursor: "pointer", lineHeight: 1 }}>×</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div><Label>Date *</Label><Input type="date" value={entryForm.date} onChange={e => handleEntryChange("date", e.target.value)} /></div>
            <div><Label>Type *</Label><Select value={entryForm.type} onChange={e => handleEntryChange("type", e.target.value)}><option value="income">Income</option><option value="expense">Expense</option></Select></div>
            <div style={{ gridColumn: "1/-1" }}><Label>Category *</Label><Select value={entryForm.category} onChange={e => handleEntryChange("category", e.target.value)}>{CATS[entryForm.type].map(c => <option key={c}>{c}</option>)}</Select></div>
            <div style={{ gridColumn: "1/-1" }}><Label>Amount (₹) *</Label><Input type="number" placeholder="0" value={entryForm.amount} onChange={e => handleEntryChange("amount", e.target.value)} /></div>
            <div style={{ gridColumn: "1/-1" }}><Label>Person / Vendor</Label><Input type="text" placeholder="Name of client or vendor" value={entryForm.person} onChange={e => handleEntryChange("person", e.target.value)} list="pl" /><datalist id="pl">{allPersons.map(p => <option key={p} value={p} />)}</datalist></div>
            <div style={{ gridColumn: "1/-1" }}><Label>Note</Label><Input type="text" placeholder="Brief description…" value={entryForm.note} onChange={e => handleEntryChange("note", e.target.value)} /></div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 26, justifyContent: "flex-end" }}>
            <button style={S.btnOutline} onClick={() => { setShowEntryForm(false); setEditEntryId(null); }}>Cancel</button>
            <button style={{ ...S.btnPrimary, opacity: (!entryForm.amount || !entryForm.date) ? 0.5 : 1 }} onClick={submitEntry} disabled={!entryForm.amount || !entryForm.date}>{editEntryId ? "Save Changes" : "Add Entry"}</button>
          </div>
        </Overlay>
      )}

      {/* ── PENDING MODAL ── */}
      {showPendingForm && (
        <Overlay onClose={() => { setShowPendingForm(false); setEditPendingId(null); }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 26 }}>
            <div>
              <p style={{ color: "var(--gold-light)", letterSpacing: 4, fontSize: 16 }}>✦ ✦ ✦</p>
              <p style={{ fontSize: 22, fontWeight: 400, marginTop: 4 }}>{editPendingId ? "Edit Pending" : "New Pending Payment"}</p>
            </div>
            <button onClick={() => { setShowPendingForm(false); setEditPendingId(null); }} style={{ background: "none", border: "none", fontSize: 22, color: "var(--muted)", cursor: "pointer", lineHeight: 1 }}>×</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div><Label>Type *</Label><Select value={pendingForm.type} onChange={e => handlePendingChange("type", e.target.value)}><option value="receivable">To Receive (Receivable)</option><option value="payable">To Pay (Payable)</option></Select></div>
            <div><Label>Status</Label><Select value={pendingForm.status} onChange={e => handlePendingChange("status", e.target.value)}>{Object.entries(PENDING_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></div>
            <div style={{ gridColumn: "1/-1" }}><Label>Person / Vendor *</Label><Input type="text" placeholder="Who owes / who you owe" value={pendingForm.person} onChange={e => handlePendingChange("person", e.target.value)} list="pl2" /><datalist id="pl2">{allPersons.map(p => <option key={p} value={p} />)}</datalist></div>
            <div style={{ gridColumn: "1/-1" }}><Label>Description</Label><Input type="text" placeholder="What is this payment for?" value={pendingForm.description} onChange={e => handlePendingChange("description", e.target.value)} /></div>
            <div><Label>Total Amount (₹) *</Label><Input type="number" placeholder="0" value={pendingForm.totalAmount} onChange={e => handlePendingChange("totalAmount", e.target.value)} /></div>
            <div><Label>Already Paid (₹)</Label><Input type="number" placeholder="0" value={pendingForm.paidAmount} onChange={e => handlePendingChange("paidAmount", e.target.value)} /></div>
            <div><Label>Created Date</Label><Input type="date" value={pendingForm.date} onChange={e => handlePendingChange("date", e.target.value)} /></div>
            <div><Label>Due Date</Label><Input type="date" value={pendingForm.dueDate} onChange={e => handlePendingChange("dueDate", e.target.value)} /></div>
            <div style={{ gridColumn: "1/-1" }}><Label>Notes</Label><Input type="text" placeholder="Any additional notes…" value={pendingForm.notes} onChange={e => handlePendingChange("notes", e.target.value)} /></div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 26, justifyContent: "flex-end" }}>
            <button style={S.btnOutline} onClick={() => { setShowPendingForm(false); setEditPendingId(null); }}>Cancel</button>
            <button style={{ ...S.btnPrimary, opacity: (!pendingForm.person || !pendingForm.totalAmount) ? 0.5 : 1 }} onClick={submitPending} disabled={!pendingForm.person || !pendingForm.totalAmount}>{editPendingId ? "Save Changes" : "Add Pending"}</button>
          </div>
        </Overlay>
      )}

      {/* ── DELETE CONFIRMS ── */}
      {(deleteEntryId || deletePendingId) && (
        <Overlay onClose={() => { setDeleteEntryId(null); setDeletePendingId(null); }}>
          <div style={{ textAlign: "center" }}>
            <p style={{ fontSize: 22, marginBottom: 10 }}>Delete this entry?</p>
            <p className="sans" style={{ fontSize: 13, color: "var(--muted)", marginBottom: 28 }}>This action cannot be undone.</p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <button style={S.btnOutline} onClick={() => { setDeleteEntryId(null); setDeletePendingId(null); }}>Cancel</button>
              <button style={S.btnDanger} onClick={deleteEntryId ? confirmDeleteEntry : confirmDeletePending}>Delete</button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  );
}
