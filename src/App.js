import React from 'react'
import { useState, useEffect, useCallback } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const ADMIN_USER = { username: "admin", password: "admin123", role: "admin", name: "Administrator" };

const ACTIVITY_LEVELS = [
  { label: "Sangat jarang olahraga", multiplier: 1.2 },
  { label: "Olahraga ringan 1-3x/minggu", multiplier: 1.375 },
  { label: "Olahraga sedang 3-5x/minggu", multiplier: 1.55 },
  { label: "Olahraga berat 6-7x/minggu", multiplier: 1.725 },
  { label: "Atlet / kerja fisik berat", multiplier: 1.9 },
];

const COMMON_FOODS = [
  { name: "Nasi putih (1 porsi)", cal: 204 },
  { name: "Nasi goreng", cal: 350 },
  { name: "Ayam goreng (1 potong)", cal: 320 },
  { name: "Tempe goreng", cal: 190 },
  { name: "Tahu goreng", cal: 120 },
  { name: "Mie goreng", cal: 400 },
  { name: "Gado-gado", cal: 280 },
  { name: "Soto ayam", cal: 220 },
  { name: "Bakso (1 mangkok)", cal: 250 },
  { name: "Telur goreng", cal: 180 },
  { name: "Pisang (1 buah)", cal: 90 },
  { name: "Roti tawar (2 lembar)", cal: 140 },
  { name: "Susu (1 gelas)", cal: 150 },
];

const EXERCISE_LIST = [
  { name: "Jalan kaki 30 menit", cal: 150 },
  { name: "Lari 30 menit", cal: 300 },
  { name: "Bersepeda 30 menit", cal: 250 },
  { name: "Renang 30 menit", cal: 280 },
  { name: "Gym 1 jam", cal: 350 },
  { name: "Yoga 1 jam", cal: 180 },
  { name: "HIIT 30 menit", cal: 400 },
];

const TIPS = [
  "💧 Minum air putih 30 menit sebelum makan — bikin kenyang lebih cepat",
  "🥦 Isi ½ piring sayuran, ¼ protein, ¼ karbohidrat",
  "🚶 Jalan kaki 10 menit setelah makan bantu bakar kalori",
  "😴 Tidur cukup 7-8 jam — kurang tidur bikin lapar lebih cepat",
  "🍽️ Makan pelan-pelan, kunyah 20-30 kali per suapan",
  "🚫 Hindari minuman manis — 1 botol teh manis = 200+ kalori sia-sia",
];

const WATER_GOAL = 8;
const today = () => new Date().toISOString().split("T")[0];
const weekAgo = () => { const d = new Date(); d.setDate(d.getDate() - 6); return d.toISOString().split("T")[0]; };

function getBMI(h, w) { return h && w ? +(w / ((h / 100) ** 2)).toFixed(1) : null; }
function getBMIStatus(bmi) {
  if (!bmi) return null;
  if (bmi < 18.5) return { label: "Kurang Berat", color: "#60a5fa", emoji: "📉" };
  if (bmi < 25) return { label: "Ideal ✓", color: "#34d399", emoji: "🎯" };
  if (bmi < 30) return { label: "Kelebihan", color: "#fbbf24", emoji: "⚠️" };
  return { label: "Obesitas", color: "#f87171", emoji: "🚨" };
}
function getTDEE(profile) {
  const { height: h, weight: w, age: a, gender, activity } = profile;
  if (!h || !w || !a) return null;
  const bmr = gender === "male" ? 88.36 + 13.4 * w + 4.8 * h - 5.7 * a : 447.6 + 9.2 * w + 3.1 * h - 4.3 * a;
  return Math.round(bmr * ACTIVITY_LEVELS[activity || 1].multiplier);
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const S = {
  page: { minHeight: "100vh", background: "#080d14", color: "#e2e8f0", fontFamily: "'Sora', 'DM Sans', sans-serif", paddingBottom: 80 },
  card: { background: "#111827", borderRadius: 18, padding: 20, marginBottom: 14, border: "1px solid #1f2937" },
  label: { fontSize: 11, color: "#6b7280", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: 600 },
  input: { width: "100%", padding: "11px 14px", background: "#0d1117", border: "1px solid #374151", borderRadius: 10, color: "#f1f5f9", fontSize: 14, boxSizing: "border-box", outline: "none" },
  btn: (bg = "#3b82f6", full = true) => ({ width: full ? "100%" : "auto", padding: "12px 20px", background: bg, border: "none", borderRadius: 11, color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: "-0.2px" }),
  sectionTitle: { fontSize: 11, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 14 },
  tab: (active) => ({ flex: 1, padding: "8px 4px", fontSize: 11, fontWeight: 700, border: "none", borderRadius: 9, cursor: "pointer", background: active ? "#3b82f6" : "transparent", color: active ? "#fff" : "#6b7280", letterSpacing: "0.3px" }),
  badge: (color) => ({ display: "inline-block", padding: "2px 8px", borderRadius: 20, fontSize: 10, fontWeight: 700, background: color + "22", color, border: `1px solid ${color}44` }),
};

// ─── STORAGE HELPERS ─────────────────────────────────────────────────────────
async function loadUsers() {
  try { const r = await window.storage.get("kk_users", true); return r ? JSON.parse(r.value) : {}; } catch { return {}; }
}
async function saveUsers(users) {
  try { await window.storage.set("kk_users", JSON.stringify(users), true); } catch {}
}
async function loadUserData(uid) {
  try { const r = await window.storage.get(`kk_data_${uid}`, true); return r ? JSON.parse(r.value) : { profile: { gender: "male", activity: 1 }, logs: {}, exerciseLogs: {}, waterLogs: {} }; } catch { return { profile: { gender: "male", activity: 1 }, logs: {}, exerciseLogs: {}, waterLogs: {} }; }
}
async function saveUserData(uid, data) {
  try { await window.storage.set(`kk_data_${uid}`, JSON.stringify(data), true); } catch {}
}
async function loadBroadcast() {
  try { const r = await window.storage.get("kk_broadcast", true); return r ? JSON.parse(r.value) : []; } catch { return []; }
}
async function saveBroadcast(msgs) {
  try { await window.storage.set("kk_broadcast", JSON.stringify(msgs), true); } catch {}
}

// ═══════════════════════════════════════════════════════════════════════════════
// LOGIN PAGE
// ═══════════════════════════════════════════════════════════════════════════════
function LoginPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", password: "", name: "", confirmPw: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setError(""); setLoading(true);
    if (form.username === ADMIN_USER.username && form.password === ADMIN_USER.password) {
      onLogin({ ...ADMIN_USER }); setLoading(false); return;
    }
    const users = await loadUsers();
    const user = users[form.username];
    if (!user) { setError("Username tidak ditemukan"); setLoading(false); return; }
    if (user.password !== form.password) { setError("Password salah"); setLoading(false); return; }
    if (!user.active) { setError("Akun dinonaktifkan oleh admin"); setLoading(false); return; }
    user.lastLogin = new Date().toISOString();
    users[form.username] = user;
    await saveUsers(users);
    onLogin({ ...user, username: form.username });
    setLoading(false);
  }

  async function handleRegister() {
    setError("");
    if (!form.username || !form.password || !form.name) { setError("Semua field wajib diisi"); return; }
    if (form.password !== form.confirmPw) { setError("Password tidak cocok"); return; }
    if (form.username === "admin") { setError("Username tidak boleh 'admin'"); return; }
    if (form.username.length < 3) { setError("Username minimal 3 karakter"); return; }
    setLoading(true);
    const users = await loadUsers();
    if (users[form.username]) { setError("Username sudah dipakai"); setLoading(false); return; }
    users[form.username] = { name: form.name, password: form.password, role: "user", active: true, joinDate: new Date().toISOString(), lastLogin: new Date().toISOString() };
    await saveUsers(users);
    onLogin({ username: form.username, ...users[form.username] });
    setLoading(false);
  }

  return (
    <div style={{ ...S.page, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 380 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>🔥</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#f8fafc", letterSpacing: "-1px" }}>KaloriKu</div>
          <div style={{ fontSize: 13, color: "#4b5563", marginTop: 4 }}>Tracking kalori bareng teman-teman</div>
        </div>

        {/* Toggle */}
        <div style={{ display: "flex", background: "#111827", borderRadius: 12, padding: 4, marginBottom: 24, border: "1px solid #1f2937" }}>
          {["login", "register"].map(m => (
            <button key={m} onClick={() => { setMode(m); setError(""); }} style={{ ...S.tab(mode === m), flex: 1, padding: "10px" }}>
              {m === "login" ? "Masuk" : "Daftar"}
            </button>
          ))}
        </div>

        <div style={S.card}>
          {mode === "register" && (
            <div style={{ marginBottom: 14 }}>
              <label style={S.label}>Nama Lengkap</label>
              <input style={S.input} placeholder="Nama kamu" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
            </div>
          )}
          <div style={{ marginBottom: 14 }}>
            <label style={S.label}>Username</label>
            <input style={S.input} placeholder="username" value={form.username} onChange={e => setForm(p => ({ ...p, username: e.target.value.toLowerCase() }))} />
          </div>
          <div style={{ marginBottom: mode === "register" ? 14 : 20 }}>
            <label style={S.label}>Password</label>
            <input style={S.input} type="password" placeholder="••••••••" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
          </div>
          {mode === "register" && (
            <div style={{ marginBottom: 20 }}>
              <label style={S.label}>Konfirmasi Password</label>
              <input style={S.input} type="password" placeholder="••••••••" value={form.confirmPw} onChange={e => setForm(p => ({ ...p, confirmPw: e.target.value }))} />
            </div>
          )}
          {error && <div style={{ background: "#7f1d1d33", border: "1px solid #f8717144", borderRadius: 8, padding: "10px 12px", color: "#fca5a5", fontSize: 13, marginBottom: 14 }}>{error}</div>}
          <button style={S.btn(loading ? "#374151" : "linear-gradient(135deg,#3b82f6,#2563eb)")} onClick={mode === "login" ? handleLogin : handleRegister} disabled={loading}>
            {loading ? "Loading..." : mode === "login" ? "🚀 Masuk" : "✨ Buat Akun"}
          </button>
        </div>

        
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════
function AdminDashboard({ currentUser, onLogout }) {
  const [tab, setTab] = useState("overview");
  const [users, setUsers] = useState({});
  const [allData, setAllData] = useState({});
  const [loading, setLoading] = useState(true);
  const [broadcast, setBroadcast] = useState([]);
  const [bcMsg, setBcMsg] = useState("");
  const [editUser, setEditUser] = useState(null);
  const [newUser, setNewUser] = useState({ username: "", name: "", password: "" });
  const [addMode, setAddMode] = useState(false);
  const [msg, setMsg] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    const u = await loadUsers();
    setUsers(u);
    const data = {};
    for (const uid of Object.keys(u)) { data[uid] = await loadUserData(uid); }
    setAllData(data);
    const bc = await loadBroadcast();
    setBroadcast(bc);
    setLoading(false);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const t = today();
  const userList = Object.entries(users);
  const activeToday = userList.filter(([uid]) => {
    const d = allData[uid];
    return d && ((d.logs[t] && d.logs[t].length > 0) || (d.waterLogs && d.waterLogs[t] > 0));
  }).length;

  const avgBMI = userList.reduce((sum, [uid]) => {
    const d = allData[uid]; const p = d?.profile;
    const bmi = getBMI(p?.height, p?.weight);
    return bmi ? sum + bmi : sum;
  }, 0) / (userList.filter(([uid]) => { const p = allData[uid]?.profile; return getBMI(p?.height, p?.weight); }).length || 1);

  async function toggleUser(uid) {
    const updated = { ...users, [uid]: { ...users[uid], active: !users[uid].active } };
    setUsers(updated); await saveUsers(updated);
  }

  async function deleteUser(uid) {
    if (!confirm(`Hapus user ${uid}?`)) return;
    const updated = { ...users }; delete updated[uid];
    setUsers(updated); await saveUsers(updated);
    const newData = { ...allData }; delete newData[uid];
    setAllData(newData);
  }

  async function resetPassword(uid) {
    const np = prompt(`Password baru untuk ${uid}:`);
    if (!np) return;
    const updated = { ...users, [uid]: { ...users[uid], password: np } };
    setUsers(updated); await saveUsers(updated);
    setMsg("Password berhasil direset!");
    setTimeout(() => setMsg(""), 3000);
  }

  async function sendBroadcast() {
    if (!bcMsg.trim()) return;
    const msgs = [{ text: bcMsg, time: new Date().toLocaleString("id-ID"), from: "Admin" }, ...broadcast].slice(0, 20);
    setBroadcast(msgs); await saveBroadcast(msgs); setBcMsg("");
    setMsg("Pesan terkirim ke semua user!"); setTimeout(() => setMsg(""), 3000);
  }

  async function addNewUser() {
    if (!newUser.username || !newUser.name || !newUser.password) { setMsg("Semua field wajib diisi!"); return; }
    if (users[newUser.username]) { setMsg("Username sudah ada!"); return; }
    const updated = { ...users, [newUser.username]: { name: newUser.name, password: newUser.password, role: "user", active: true, joinDate: new Date().toISOString(), lastLogin: "-" } };
    setUsers(updated); await saveUsers(updated);
    setNewUser({ username: "", name: "", password: "" }); setAddMode(false);
    setMsg("User baru berhasil ditambahkan!"); setTimeout(() => setMsg(""), 3000);
  }

  function exportCSV() {
    const rows = [["Username", "Nama", "Status", "Join", "BMI", "Kalori Hari Ini", "Air Hari Ini"]];
    userList.forEach(([uid, u]) => {
      const d = allData[uid]; const p = d?.profile;
      const bmi = getBMI(p?.height, p?.weight) || "-";
      const calToday = (d?.logs[t] || []).reduce((s, f) => s + f.cal, 0);
      const waterToday = d?.waterLogs?.[t] || 0;
      rows.push([uid, u.name, u.active ? "Aktif" : "Nonaktif", u.joinDate?.split("T")[0] || "-", bmi, calToday, waterToday]);
    });
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" }); const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "kaloriku_users.csv"; a.click();
  }

  // Leaderboard: most active this week (by days logged)
  const leaderboard = userList.map(([uid, u]) => {
    const d = allData[uid] || {};
    const days = Array.from({ length: 7 }, (_, i) => { const dd = new Date(); dd.setDate(dd.getDate() - i); return dd.toISOString().split("T")[0]; });
    const streak = days.filter(day => (d.logs?.[day] || []).length > 0).length;
    const totalCal = days.reduce((s, day) => s + (d.logs?.[day] || []).reduce((ss, f) => ss + f.cal, 0), 0);
    return { uid, name: u.name, streak, totalCal };
  }).sort((a, b) => b.streak - a.streak);

  const TABS = [["overview", "📊 Overview"], ["users", "👥 Users"], ["leaderboard", "🏆 Ranking"], ["broadcast", "📢 Broadcast"]];

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={{ background: "linear-gradient(135deg,#111827,#0d1117)", borderBottom: "1px solid #1f2937", padding: "16px 20px", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: 520, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#f59e0b", letterSpacing: "-0.5px" }}>⚙️ Admin Panel</div>
            <div style={{ fontSize: 11, color: "#4b5563" }}>KaloriKu — {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long" })}</div>
          </div>
          <button onClick={onLogout} style={{ padding: "7px 14px", background: "#1f2937", border: "1px solid #374151", borderRadius: 9, color: "#9ca3af", fontSize: 12, cursor: "pointer" }}>Keluar</button>
        </div>
      </div>

      <div style={{ maxWidth: 520, margin: "0 auto", padding: "0 16px" }}>
        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, margin: "16px 0", background: "#111827", borderRadius: 12, padding: 4, border: "1px solid #1f2937" }}>
          {TABS.map(([id, label]) => <button key={id} onClick={() => setTab(id)} style={S.tab(tab === id)}>{label}</button>)}
        </div>

        {msg && <div style={{ background: "#064e3b44", border: "1px solid #34d39944", borderRadius: 10, padding: "10px 14px", color: "#6ee7b7", fontSize: 13, marginBottom: 12 }}>{msg}</div>}

        {loading ? <div style={{ textAlign: "center", padding: 40, color: "#4b5563" }}>Loading data...</div> : <>

          {/* OVERVIEW */}
          {tab === "overview" && (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
                {[
                  ["Total User", userList.length, "#3b82f6", "👥"],
                  ["Aktif Hari Ini", activeToday, "#34d399", "✅"],
                  ["Avg BMI", avgBMI.toFixed(1), "#f59e0b", "📊"],
                  ["User Aktif", userList.filter(([, u]) => u.active).length, "#a78bfa", "🟢"],
                ].map(([label, val, color, icon]) => (
                  <div key={label} style={{ ...S.card, margin: 0, borderLeft: `3px solid ${color}` }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color }}>{icon} {val}</div>
                    <div style={{ fontSize: 11, color: "#6b7280", marginTop: 4 }}>{label}</div>
                  </div>
                ))}
              </div>

              <div style={S.card}>
                <div style={S.sectionTitle}>Aktivitas Hari Ini</div>
                {userList.length === 0 ? <div style={{ color: "#4b5563", fontSize: 13 }}>Belum ada user terdaftar</div> :
                  userList.map(([uid, u]) => {
                    const d = allData[uid];
                    const calToday = (d?.logs?.[t] || []).reduce((s, f) => s + f.cal, 0);
                    const water = d?.waterLogs?.[t] || 0;
                    const isActive = calToday > 0 || water > 0;
                    return (
                      <div key={uid} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #1f2937" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ width: 34, height: 34, borderRadius: "50%", background: isActive ? "#064e3b" : "#1f2937", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>{isActive ? "✅" : "⭕"}</div>
                          <div>
                            <div style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 600 }}>{u.name}</div>
                            <div style={{ fontSize: 11, color: "#4b5563" }}>@{uid}</div>
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: 13, color: "#f59e0b", fontWeight: 700 }}>{calToday} kkal</div>
                          <div style={{ fontSize: 11, color: "#60a5fa" }}>💧 {water}/{WATER_GOAL}</div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* USERS */}
          {tab === "users" && (
            <div>
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <button onClick={() => setAddMode(!addMode)} style={{ ...S.btn("linear-gradient(135deg,#3b82f6,#2563eb)", false), flex: 1 }}>+ Tambah User</button>
                <button onClick={exportCSV} style={{ ...S.btn("#1f2937", false), flex: 1, border: "1px solid #374151" }}>📥 Export CSV</button>
              </div>

              {addMode && (
                <div style={{ ...S.card, border: "1px solid #3b82f644" }}>
                  <div style={S.sectionTitle}>Tambah User Baru</div>
                  {[["username", "Username"], ["name", "Nama"], ["password", "Password"]].map(([k, l]) => (
                    <div key={k} style={{ marginBottom: 10 }}>
                      <label style={S.label}>{l}</label>
                      <input style={S.input} value={newUser[k]} onChange={e => setNewUser(p => ({ ...p, [k]: e.target.value }))} type={k === "password" ? "password" : "text"} />
                    </div>
                  ))}
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={addNewUser} style={{ ...S.btn(), flex: 1 }}>Simpan</button>
                    <button onClick={() => setAddMode(false)} style={{ ...S.btn("#374151", false), flex: 1 }}>Batal</button>
                  </div>
                </div>
              )}

              {userList.length === 0 ? (
                <div style={{ ...S.card, textAlign: "center", color: "#4b5563" }}>Belum ada user terdaftar</div>
              ) : userList.map(([uid, u]) => {
                const d = allData[uid]; const p = d?.profile;
                const bmi = getBMI(p?.height, p?.weight);
                const bmiS = getBMIStatus(bmi);
                const tdee = getTDEE(p || {});
                return (
                  <div key={uid} style={S.card}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: "#f1f5f9" }}>{u.name}</div>
                        <div style={{ fontSize: 12, color: "#4b5563" }}>@{uid}</div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                        <span style={S.badge(u.active ? "#34d399" : "#f87171")}>{u.active ? "Aktif" : "Nonaktif"}</span>
                        {bmiS && <span style={S.badge(bmiS.color)}>{bmiS.emoji} {bmiS.label}</span>}
                      </div>
                    </div>
                    {bmi && (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginBottom: 10 }}>
                        {[["BMI", bmi, "#f59e0b"], ["TB", p?.height ? `${p.height}cm` : "-", "#60a5fa"], ["BB", p?.weight ? `${p.weight}kg` : "-", "#a78bfa"]].map(([l, v, c]) => (
                          <div key={l} style={{ background: "#0d1117", borderRadius: 8, padding: "8px 10px", textAlign: "center" }}>
                            <div style={{ fontSize: 14, fontWeight: 700, color: c }}>{v}</div>
                            <div style={{ fontSize: 10, color: "#4b5563" }}>{l}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: "#4b5563", marginBottom: 10 }}>
                      Join: {u.joinDate?.split("T")[0] || "-"} · Last login: {u.lastLogin?.split("T")[0] || "-"}
                      {tdee ? ` · Target: ${tdee} kkal` : ""}
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button onClick={() => toggleUser(uid)} style={{ ...S.btn(u.active ? "#7f1d1d" : "#064e3b", false), flex: 1, fontSize: 11 }}>{u.active ? "Nonaktifkan" : "Aktifkan"}</button>
                      <button onClick={() => resetPassword(uid)} style={{ ...S.btn("#1f2937", false), flex: 1, fontSize: 11, border: "1px solid #374151" }}>Reset PW</button>
                      <button onClick={() => deleteUser(uid)} style={{ ...S.btn("#7f1d1d", false), flex: 1, fontSize: 11 }}>Hapus</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* LEADERBOARD */}
          {tab === "leaderboard" && (
            <div style={S.card}>
              <div style={S.sectionTitle}>🏆 Ranking Konsistensi 7 Hari</div>
              {leaderboard.length === 0 ? <div style={{ color: "#4b5563" }}>Belum ada data</div> :
                leaderboard.map((u, i) => (
                  <div key={u.uid} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: "1px solid #1f2937" }}>
                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: i === 0 ? "#78350f" : i === 1 ? "#374151" : i === 2 ? "#422006" : "#111827", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 800, color: i === 0 ? "#fbbf24" : i === 1 ? "#d1d5db" : i === 2 ? "#d97706" : "#4b5563", flexShrink: 0 }}>
                      {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9" }}>{u.name}</div>
                      <div style={{ fontSize: 11, color: "#4b5563" }}>@{u.uid}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#34d399" }}>{u.streak} hari</div>
                      <div style={{ fontSize: 11, color: "#6b7280" }}>{u.totalCal} kkal total</div>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {/* BROADCAST */}
          {tab === "broadcast" && (
            <div>
              <div style={S.card}>
                <div style={S.sectionTitle}>📢 Kirim Pesan ke Semua User</div>
                <textarea value={bcMsg} onChange={e => setBcMsg(e.target.value)} placeholder="Tulis pesan broadcast..." rows={3}
                  style={{ ...S.input, resize: "none", marginBottom: 10, lineHeight: 1.5 }} />
                <button onClick={sendBroadcast} style={S.btn("linear-gradient(135deg,#f59e0b,#d97706)")}>📤 Kirim Broadcast</button>
              </div>
              <div style={S.card}>
                <div style={S.sectionTitle}>Riwayat Broadcast</div>
                {broadcast.length === 0 ? <div style={{ color: "#4b5563", fontSize: 13 }}>Belum ada pesan</div> :
                  broadcast.map((m, i) => (
                    <div key={i} style={{ padding: "10px 0", borderBottom: "1px solid #1f2937" }}>
                      <div style={{ fontSize: 13, color: "#e2e8f0", lineHeight: 1.5 }}>{m.text}</div>
                      <div style={{ fontSize: 11, color: "#4b5563", marginTop: 4 }}>{m.from} · {m.time}</div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </>}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// USER APP (MAIN TRACKER)
// ═══════════════════════════════════════════════════════════════════════════════
function UserApp({ currentUser, onLogout }) {
  const [tab, setTab] = useState("today");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [broadcast, setBroadcast] = useState([]);
  const [showBroadcast, setShowBroadcast] = useState(false);
  const [saved, setSaved] = useState(false);
  const [foodName, setFoodName] = useState("");
  const [foodCal, setFoodCal] = useState("");
  const [showCommon, setShowCommon] = useState(false);
  const [showExercise, setShowExercise] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    loadUserData(currentUser.username).then(d => { setData(d); setLoading(false); });
    loadBroadcast().then(bc => { setBroadcast(bc); if (bc.length > 0) setShowBroadcast(true); });
    const t = setInterval(() => setTipIndex(i => (i + 1) % TIPS.length), 5000);
    return () => clearInterval(t);
  }, [currentUser.username]);

  async function persist(updated) { setData(updated); await saveUserData(currentUser.username, updated); }

  if (loading || !data) return <div style={{ ...S.page, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ color: "#4b5563" }}>Loading...</div></div>;

  const { profile, logs, exerciseLogs, waterLogs } = data;
  const t = today();
  const bmi = getBMI(profile.height, profile.weight);
  const bmiS = getBMIStatus(bmi);
  const tdee = getTDEE(profile);
  const deficit = tdee ? Math.round(tdee * 0.8) : null;
  const todayFoods = logs[t] || [];
  const todayEx = exerciseLogs[t] || [];
  const todayWater = waterLogs[t] || 0;
  const totalIn = todayFoods.reduce((s, f) => s + f.cal, 0);
  const totalBurned = todayEx.reduce((s, e) => s + e.cal, 0);
  const net = totalIn - totalBurned;
  const calPct = tdee ? Math.min((net / tdee) * 100, 100) : 0;
  const calColor = !tdee ? "#6b7280" : net > tdee * 1.1 ? "#f87171" : net > tdee ? "#fbbf24" : "#34d399";

  function addFood(name, cal) {
    const entry = { name: name || "Makanan", cal: parseInt(cal) || 0, time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) };
    const updated = { ...data, logs: { ...data.logs, [t]: [...(data.logs[t] || []), entry] } };
    persist(updated); setFoodName(""); setFoodCal(""); setShowCommon(false);
  }
  function removeFood(i) { const updated = { ...data, logs: { ...data.logs, [t]: data.logs[t].filter((_, idx) => idx !== i) } }; persist(updated); }
  function addEx(name, cal) { const updated = { ...data, exerciseLogs: { ...data.exerciseLogs, [t]: [...(data.exerciseLogs[t] || []), { name, cal }] } }; persist(updated); setShowExercise(false); }
  function removeEx(i) { const updated = { ...data, exerciseLogs: { ...data.exerciseLogs, [t]: data.exerciseLogs[t].filter((_, idx) => idx !== i) } }; persist(updated); }
  function addWater() { const updated = { ...data, waterLogs: { ...data.waterLogs, [t]: Math.min((data.waterLogs[t] || 0) + 1, WATER_GOAL) } }; persist(updated); }

  const weekDays = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d.toISOString().split("T")[0]; });

  const TABS = [["today", "📊 Hari Ini"], ["profile", "👤 Profil"], ["history", "📅 Riwayat"], ["tips", "💡 Tips"]];

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={{ background: "linear-gradient(135deg,#111827,#0d1117)", borderBottom: "1px solid #1f2937", padding: "16px 20px", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: 480, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.5px" }}>🔥 KaloriKu</div>
            <div style={{ fontSize: 11, color: "#4b5563" }}>Halo, {currentUser.name}!</div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {broadcast.length > 0 && <button onClick={() => setShowBroadcast(!showBroadcast)} style={{ padding: "6px 10px", background: "#78350f", border: "none", borderRadius: 8, color: "#fbbf24", fontSize: 12, cursor: "pointer" }}>📢 {broadcast.length}</button>}
            {tdee && <div style={{ textAlign: "right" }}><div style={{ fontSize: 10, color: "#4b5563" }}>Target</div><div style={{ fontSize: 14, fontWeight: 700, color: "#34d399" }}>{tdee} kkal</div></div>}
            <button onClick={onLogout} style={{ padding: "6px 10px", background: "#1f2937", border: "1px solid #374151", borderRadius: 8, color: "#9ca3af", fontSize: 11, cursor: "pointer" }}>Keluar</button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: "0 auto", padding: "0 16px" }}>
        {/* Broadcast banner */}
        {showBroadcast && broadcast.length > 0 && (
          <div style={{ ...S.card, marginTop: 14, border: "1px solid #f59e0b44", background: "#78350f22" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#fbbf24" }}>📢 Pesan dari Admin</div>
              <button onClick={() => setShowBroadcast(false)} style={{ background: "none", border: "none", color: "#4b5563", cursor: "pointer" }}>✕</button>
            </div>
            <div style={{ fontSize: 13, color: "#e2e8f0", lineHeight: 1.5 }}>{broadcast[0].text}</div>
            <div style={{ fontSize: 11, color: "#6b7280", marginTop: 6 }}>{broadcast[0].time}</div>
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, margin: "14px 0", background: "#111827", borderRadius: 12, padding: 4, border: "1px solid #1f2937" }}>
          {TABS.map(([id, label]) => <button key={id} onClick={() => setTab(id)} style={S.tab(tab === id)}>{label}</button>)}
        </div>

        {/* TODAY */}
        {tab === "today" && (
          <div>
            <div style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={S.sectionTitle}>Kalori Hari Ini</div>
                <div style={{ fontSize: 11, color: calColor, fontWeight: 700 }}>Net: {net} kkal</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
                {[["Masuk", totalIn, "#3b82f6"], ["Terbakar", totalBurned, "#34d399"], ["Net", net, calColor]].map(([l, v, c]) => (
                  <div key={l} style={{ background: "#0d1117", borderRadius: 10, padding: "12px 8px", textAlign: "center" }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: c }}>{v}</div>
                    <div style={{ fontSize: 10, color: "#6b7280" }}>{l}</div>
                  </div>
                ))}
              </div>
              {tdee ? <>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#6b7280", marginBottom: 6 }}>
                  <span>{net}/{tdee} kkal</span><span style={{ color: calColor }}>{Math.round(calPct)}%</span>
                </div>
                <div style={{ background: "#0d1117", borderRadius: 8, height: 10, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${calPct}%`, background: calColor, borderRadius: 8, transition: "width 0.5s" }} />
                </div>
              </> : <div style={{ textAlign: "center", color: "#4b5563", fontSize: 12 }}>Lengkapi profil dulu 👆</div>}
            </div>

            {/* Food input */}
            <div style={S.card}>
              <div style={S.sectionTitle}>🍽️ Tambah Makanan</div>
              <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                <input value={foodName} onChange={e => setFoodName(e.target.value)} placeholder="Nama makanan..." style={{ ...S.input, flex: 2 }} />
                <input value={foodCal} onChange={e => setFoodCal(e.target.value)} placeholder="kkal" type="number" style={{ ...S.input, flex: 1 }} />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => addFood(foodName, foodCal)} style={{ ...S.btn(), flex: 1 }}>+ Tambah</button>
                <button onClick={() => setShowCommon(!showCommon)} style={{ ...S.btn("#374151", false), flex: 1 }}>📋 Cepat</button>
              </div>
              {showCommon && (
                <div style={{ marginTop: 10, maxHeight: 180, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
                  {COMMON_FOODS.map(f => (
                    <button key={f.name} onClick={() => addFood(f.name, f.cal)} style={{ padding: "8px 12px", background: "#0d1117", border: "1px solid #374151", borderRadius: 8, color: "#cbd5e1", fontSize: 12, cursor: "pointer", textAlign: "left", display: "flex", justifyContent: "space-between" }}>
                      <span>{f.name}</span><span style={{ color: "#f59e0b" }}>{f.cal} kkal</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Food log */}
            {todayFoods.length > 0 && (
              <div style={S.card}>
                <div style={S.sectionTitle}>Log Makanan</div>
                {todayFoods.map((f, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: "1px solid #1f2937" }}>
                    <div><div style={{ fontSize: 13, color: "#f1f5f9" }}>{f.name}</div><div style={{ fontSize: 11, color: "#4b5563" }}>{f.time}</div></div>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: "#f59e0b" }}>{f.cal}</span>
                      <button onClick={() => removeFood(i)} style={{ background: "none", border: "none", color: "#4b5563", cursor: "pointer" }}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Exercise */}
            <div style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={S.sectionTitle}>🏃 Aktivitas Fisik</div>
                <button onClick={() => setShowExercise(!showExercise)} style={{ padding: "5px 10px", background: "#1f2937", border: "none", borderRadius: 7, color: "#9ca3af", fontSize: 11, cursor: "pointer" }}>+ Tambah</button>
              </div>
              {showExercise && (
                <div style={{ marginBottom: 10, display: "flex", flexDirection: "column", gap: 4 }}>
                  {EXERCISE_LIST.map(e => (
                    <button key={e.name} onClick={() => addEx(e.name, e.cal)} style={{ padding: "8px 12px", background: "#0d1117", border: "1px solid #374151", borderRadius: 8, color: "#cbd5e1", fontSize: 12, cursor: "pointer", textAlign: "left", display: "flex", justifyContent: "space-between" }}>
                      <span>{e.name}</span><span style={{ color: "#34d399" }}>-{e.cal} kkal</span>
                    </button>
                  ))}
                </div>
              )}
              {todayEx.length > 0 ? todayEx.map((e, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #1f2937" }}>
                  <span style={{ fontSize: 13, color: "#f1f5f9" }}>{e.name}</span>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "#34d399" }}>-{e.cal}</span>
                    <button onClick={() => removeEx(i)} style={{ background: "none", border: "none", color: "#4b5563", cursor: "pointer" }}>✕</button>
                  </div>
                </div>
              )) : <div style={{ color: "#4b5563", fontSize: 12, textAlign: "center" }}>Belum ada aktivitas</div>}
            </div>

            {/* Water */}
            <div style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
                <div style={S.sectionTitle}>💧 Hidrasi</div>
                <div style={{ fontSize: 12, color: "#60a5fa" }}>{todayWater}/{WATER_GOAL}</div>
              </div>
              <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
                {Array.from({ length: WATER_GOAL }, (_, i) => (
                  <div key={i} style={{ flex: 1, height: 32, borderRadius: 7, background: i < todayWater ? "#1d4ed8" : "#0d1117", border: `1px solid ${i < todayWater ? "#3b82f6" : "#374151"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, transition: "all 0.3s" }}>{i < todayWater ? "💧" : ""}</div>
                ))}
              </div>
              <button onClick={addWater} disabled={todayWater >= WATER_GOAL} style={{ ...S.btn(todayWater >= WATER_GOAL ? "#1f2937" : "linear-gradient(135deg,#3b82f6,#1d4ed8)"), border: todayWater >= WATER_GOAL ? "1px solid #374151" : "none" }}>
                {todayWater >= WATER_GOAL ? "✓ Target Terpenuhi!" : "+ Tambah Gelas"}
              </button>
            </div>
          </div>
        )}

        {/* PROFILE */}
        {tab === "profile" && (
          <div>
            <div style={S.card}>
              <div style={S.sectionTitle}>Data Diri</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[["height", "Tinggi (cm)", "170"], ["weight", "Berat (kg)", "65"], ["age", "Usia (tahun)", "25"]].map(([key, label, ph]) => (
                  <div key={key} style={{ gridColumn: key === "age" ? "span 2" : undefined }}>
                    <label style={S.label}>{label}</label>
                    <input value={profile[key] || ""} onChange={e => persist({ ...data, profile: { ...profile, [key]: e.target.value } })} placeholder={ph} style={S.input} />
                  </div>
                ))}
                <div>
                  <label style={S.label}>Jenis Kelamin</label>
                  <div style={{ display: "flex", gap: 6 }}>
                    {[["male", "♂️ Pria"], ["female", "♀️ Wanita"]].map(([v, l]) => (
                      <button key={v} onClick={() => persist({ ...data, profile: { ...profile, gender: v } })} style={{ flex: 1, padding: "10px 6px", border: `1px solid ${profile.gender === v ? "#3b82f6" : "#374151"}`, borderRadius: 9, cursor: "pointer", fontSize: 12, fontWeight: 600, background: profile.gender === v ? "#1d3f6e" : "#0d1117", color: profile.gender === v ? "#93c5fd" : "#6b7280" }}>{l}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label style={S.label}>Aktivitas</label>
                  <select value={profile.activity || 1} onChange={e => persist({ ...data, profile: { ...profile, activity: parseInt(e.target.value) } })} style={{ ...S.input, fontSize: 11 }}>
                    {ACTIVITY_LEVELS.map((a, i) => <option key={i} value={i}>{a.label}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {bmi && (
              <div style={S.card}>
                <div style={S.sectionTitle}>Hasil BMI</div>
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 14 }}>
                  <div style={{ width: 76, height: 76, borderRadius: "50%", border: `4px solid ${bmiS.color}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: bmiS.color }}>{bmi}</div>
                    <div style={{ fontSize: 9, color: "#6b7280" }}>BMI</div>
                  </div>
                  <div><div style={{ fontSize: 17, fontWeight: 700, color: bmiS.color }}>{bmiS.emoji} {bmiS.label}</div></div>
                </div>
                <div style={{ background: "#0d1117", borderRadius: 8, height: 8, overflow: "hidden", marginBottom: 4 }}>
                  <div style={{ height: "100%", width: `${Math.min(((bmi - 10) / 30) * 100, 100)}%`, background: bmiS.color, borderRadius: 8, transition: "width 1s" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#4b5563" }}><span>Kurang (&lt;18.5)</span><span>Ideal (18.5-25)</span><span>Lebih (&gt;25)</span></div>
              </div>
            )}

            {tdee && (
              <div style={S.card}>
                <div style={S.sectionTitle}>Kebutuhan Kalori</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {[["🔥 Maintenance", `${tdee.toLocaleString()} kkal`, "#3b82f6"], ["📉 Defisit (-20%)", `${deficit.toLocaleString()} kkal`, "#f59e0b"]].map(([label, val, color]) => (
                    <div key={label} style={{ background: "#0d1117", borderRadius: 12, padding: 14, borderLeft: `3px solid ${color}` }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color }}>{val}</div>
                      <div style={{ fontSize: 10, color: "#6b7280", marginTop: 4 }}>{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* HISTORY */}
        {tab === "history" && (
          <div style={S.card}>
            <div style={S.sectionTitle}>7 Hari Terakhir</div>
            {weekDays.map(day => {
              const foods = logs[day] || []; const ex = exerciseLogs[day] || [];
              const cal = foods.reduce((s, f) => s + f.cal, 0); const burn = ex.reduce((s, e) => s + e.cal, 0);
              const net = cal - burn; const water = waterLogs[day] || 0;
              const isToday = day === t;
              return (
                <div key={day} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid #1f2937" }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: isToday ? 700 : 400, color: isToday ? "#60a5fa" : "#94a3b8" }}>{isToday ? "Hari ini" : new Date(day).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })}</div>
                    <div style={{ fontSize: 11, color: "#4b5563", marginTop: 2 }}>💧 {water}/{WATER_GOAL} · {foods.length} makanan</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: net > 0 ? "#f59e0b" : "#34d399" }}>{net > 0 ? "+" : ""}{net} kkal</div>
                    {burn > 0 && <div style={{ fontSize: 10, color: "#34d399" }}>-{burn} terbakar</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TIPS */}
        {tab === "tips" && (
          <div>
            <div style={{ ...S.card, background: "linear-gradient(135deg,#1e3a5f,#111827)", minHeight: 90, display: "flex", alignItems: "center" }}>
              <div style={{ fontSize: 15, color: "#e2e8f0", lineHeight: 1.7 }}>{TIPS[tipIndex]}</div>
            </div>
            <div style={{ display: "flex", gap: 5, justifyContent: "center", marginBottom: 14 }}>
              {TIPS.map((_, i) => <div key={i} onClick={() => setTipIndex(i)} style={{ width: i === tipIndex ? 18 : 6, height: 6, borderRadius: 3, background: i === tipIndex ? "#3b82f6" : "#374151", cursor: "pointer", transition: "all 0.3s" }} />)}
            </div>
            <div style={S.card}>
              <div style={S.sectionTitle}>Semua Tips</div>
              {TIPS.map((tip, i) => <div key={i} style={{ padding: "11px 0", borderBottom: "1px solid #1f2937", fontSize: 13, color: "#cbd5e1", lineHeight: 1.6 }}>{tip}</div>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ROOT
// ═══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [currentUser, setCurrentUser] = useState(null);

  function handleLogin(user) { setCurrentUser(user); }
  function handleLogout() { setCurrentUser(null); }

  if (!currentUser) return <LoginPage onLogin={handleLogin} />;
  if (currentUser.role === "admin") return <AdminDashboard currentUser={currentUser} onLogout={handleLogout} />;
  return <UserApp currentUser={currentUser} onLogout={handleLogout} />;
}
