"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase-browser";
import { KeyRound, ShieldCheck, Smartphone, Clock3, Plus, Search, Copy, LogOut, Ban, CheckCircle2, Trash2, Sparkles } from "lucide-react";

type License = {
  id: string; label: string | null; key_prefix: string; key_last4: string;
  status: "active" | "revoked"; duration_days: number; expires_at: string | null;
  activated_at: string | null; device_hash: string | null; created_at: string;
};

const fmt = (v: string | null) => v ? new Date(v).toLocaleString("vi-VN") : "Chưa kích hoạt";
const remaining = (k: License) => {
  if (!k.activated_at) return k.duration_days === 0 ? "Vĩnh viễn sau kích hoạt" : "Chưa kích hoạt";
  if (!k.expires_at) return "Vĩnh viễn";
  return new Date(k.expires_at).getTime() < Date.now() ? "Đã hết hạn" : fmt(k.expires_at);
};

export default function Dashboard() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keys, setKeys] = useState<License[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [duration, setDuration] = useState("30");
  const [label, setLabel] = useState("");
  const [search, setSearch] = useState("");
  const [newKey, setNewKey] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function api(path: string, method = "GET", body?: unknown) {
    const token = session?.access_token;
    const res = await fetch(path, {
      method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra.");
    return data;
  }

  async function load() {
    if (!session) return;
    setLoading(true); setError("");
    try { const data = await api("/api/admin/keys"); setKeys(data.keys || []); }
    catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { if (session) load(); }, [session]);

  async function login(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    setBusy(false);
  }

  async function createKey(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNotice(""); setNewKey("");
    try {
      const data = await api("/api/admin/keys", "POST", { duration_days: Number(duration), label });
      setNewKey(data.key); setNotice(data.message); setLabel(""); await load();
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function changeStatus(k: License) {
    setBusy(true); setError("");
    try { await api("/api/admin/keys", "PATCH", { id: k.id, status: k.status === "active" ? "revoked" : "active" }); await load(); }
    catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function remove(k: License) {
    if (!confirm("Xóa KEY này vĩnh viễn?")) return;
    setBusy(true);
    try { await api(`/api/admin/keys?id=${encodeURIComponent(k.id)}`, "DELETE"); await load(); }
    catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  }

  const filtered = useMemo(() => keys.filter(k => `${k.label || ""} ${k.key_last4} ${k.status}`.toLowerCase().includes(search.toLowerCase())), [keys, search]);
  const active = keys.filter(k => k.status === "active").length;
  const bound = keys.filter(k => !!k.device_hash).length;

  if (!session) return <main className="login-wrap"><div className="login-card">
    <div className="brand-mark"><KeyRound size={25}/></div><div className="eyebrow">NOVA SECURITY SYSTEM</div>
    <h1>KEY <span>MANAGER</span></h1><p className="muted">Đăng nhập vào bảng điều khiển quản trị.</p>
    <form onSubmit={login} className="stack">
      <label>Email quản trị<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@example.com" required /></label>
      <label>Mật khẩu<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mật khẩu Supabase Auth" required /></label>
      {error && <div className="alert error">{error}</div>}
      <button className="primary full" disabled={busy}>{busy ? "Đang đăng nhập..." : "Đăng nhập quản trị"}</button>
    </form>
    <div className="login-foot"><ShieldCheck size={14}/> Bảo vệ bởi Supabase Authentication</div>
  </div></main>;

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark small"><KeyRound size={19}/></div><div><b>NOVA<span>KEY</span></b><small>CONTROL CENTER</small></div></div>
      <div className="side-label">WORKSPACE</div><div className="nav-active"><ShieldCheck size={17}/> Tổng quan</div>
      <div className="side-bottom"><div className="online-dot"/> Hệ thống trực tuyến</div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div><div className="eyebrow">LICENSE CONTROL / OVERVIEW</div><h2>Bảng điều khiển</h2></div>
        <div className="profile"><div className="avatar">{(session.user.email || "A")[0].toUpperCase()}</div><div className="profile-email">{session.user.email}</div><button className="icon-btn" title="Đăng xuất" onClick={()=>supabase.auth.signOut()}><LogOut size={17}/></button></div>
      </header>
      <div className="content">
        {error && <div className="alert error">{error}</div>}
        <div className="welcome"><div><div className="eyebrow purple">SYSTEM STATUS: OPERATIONAL</div><h1>Quản lý giấy phép <span>iOS</span></h1><p>Tạo, theo dõi và kiểm soát mã kích hoạt ứng dụng.</p></div><div className="welcome-icon"><Sparkles size={34}/></div></div>
        <div className="stats">
          <div className="stat-card"><div className="stat-icon violet"><KeyRound/></div><div><small>TỔNG SỐ KEY</small><strong>{keys.length}</strong></div></div>
          <div className="stat-card"><div className="stat-icon green"><CheckCircle2/></div><div><small>KEY ĐANG MỞ</small><strong>{active}</strong></div></div>
          <div className="stat-card"><div className="stat-icon blue"><Smartphone/></div><div><small>ĐÃ GẮN THIẾT BỊ</small><strong>{bound}</strong></div></div>
          <div className="stat-card"><div className="stat-icon amber"><Clock3/></div><div><small>CHƯA KÍCH HOẠT</small><strong>{keys.length-bound}</strong></div></div>
        </div>
        <div className="two-col">
          <section className="panel create-panel"><div className="panel-heading"><div><div className="eyebrow purple">GENERATE LICENSE</div><h3>Tạo KEY mới</h3></div><div className="heading-icon"><Plus/></div></div>
            <form onSubmit={createKey} className="stack">
              <label>Tên / ghi chú (không bắt buộc)<input value={label} onChange={e=>setLabel(e.target.value)} placeholder="Ví dụ: Khách hàng A" maxLength={80}/></label>
              <label>Thời hạn sử dụng<select value={duration} onChange={e=>setDuration(e.target.value)}><option value="1">1 ngày</option><option value="7">7 ngày</option><option value="30">30 ngày</option><option value="90">90 ngày</option><option value="365">365 ngày</option><option value="0">Vĩnh viễn</option></select></label>
              <div className="hint"><ShieldCheck size={15}/> KEY chỉ liên kết với một thiết bị khi kích hoạt lần đầu.</div>
              <button className="primary full" disabled={busy}><Plus size={17}/>{busy ? "Đang tạo..." : "Tạo mã KEY"}</button>
            </form>
            {newKey && <div className="new-key"><small>KEY VỪA TẠO — HÃY SAO CHÉP NGAY</small><code>{newKey}</code><button className="copy-btn" onClick={()=>navigator.clipboard.writeText(newKey)}><Copy size={15}/> Sao chép</button></div>}
            {notice && <div className="alert success">{notice}</div>}
          </section>
          <section className="panel info-panel"><div className="eyebrow purple">SECURITY NOTES</div><h3>Bảo mật hệ thống</h3>
            <div className="security-row"><ShieldCheck/><div><b>Xác thực phía máy chủ</b><small>Khóa bí mật không được gửi xuống trình duyệt.</small></div></div>
            <div className="security-row"><Smartphone/><div><b>Khóa theo thiết bị</b><small>Thiết bị đầu tiên kích hoạt sẽ được gắn với KEY.</small></div></div>
            <div className="security-row"><Clock3/><div><b>Thời hạn bắt đầu khi kích hoạt</b><small>Đếm hạn từ lần kích hoạt thành công đầu tiên.</small></div></div>
          </section>
        </div>
        <section className="panel table-panel"><div className="table-head"><div><div className="eyebrow purple">LICENSE DATABASE</div><h3>Danh sách KEY</h3></div><div className="table-actions"><div className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Tìm KEY..."/></div><button className="ghost-btn" onClick={load}>{loading ? "Đang tải..." : "Làm mới"}</button></div></div>
          <div className="table-scroll"><table><thead><tr><th>KEY / GHI CHÚ</th><th>THỜI HẠN</th><th>THIẾT BỊ</th><th>TRẠNG THÁI</th><th>THAO TÁC</th></tr></thead><tbody>
            {filtered.map(k=><tr key={k.id}><td><b className="key-code">{k.key_prefix}-••••-••••-{k.key_last4}</b><small className="sub-cell">{k.label || "Không có ghi chú"} · Tạo {fmt(k.created_at)}</small></td><td>{k.duration_days===0?"Vĩnh viễn":`${k.duration_days} ngày`}<small className="sub-cell">{remaining(k)}</small></td><td>{k.device_hash?<span className="device-tag"><Smartphone size={13}/> Đã liên kết</span>:"Chưa kích hoạt"}</td><td><span className={`status ${k.status}`}>{k.status==="active"?"Hoạt động":"Đã thu hồi"}</span></td><td><div className="row-actions"><button title={k.status==="active"?"Thu hồi":"Mở lại"} className="action-btn" onClick={()=>changeStatus(k)}><Ban size={15}/></button><button title="Xóa" className="action-btn danger" onClick={()=>remove(k)}><Trash2 size={15}/></button></div></td></tr>)}
            {!filtered.length && <tr><td colSpan={5} className="empty">{loading?"Đang tải dữ liệu...":"Chưa có KEY phù hợp."}</td></tr>}
          </tbody></table></div>
          <div className="table-foot">Hiển thị {filtered.length} / {keys.length} KEY · KEY đầy đủ chỉ hiển thị một lần khi vừa tạo.</div>
        </section>
        <footer>© {new Date().getFullYear()} NOVA KEY MANAGER <span>SECURE LICENSE INFRASTRUCTURE</span></footer>
      </div>
    </section>
  </main>;
}