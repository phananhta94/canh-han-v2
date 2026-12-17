"use strict";
/* Nền: đo tốc độ, tiện ích, kết nối Supabase, trạng thái và hàng đợi thao tác. Thứ tự nạp: nen.js → giao-dien.js → thao-tac.js → nhap-lieu.js → khoi-dong.js (dùng chung phạm vi toàn cục). */
(globalThis.CH_BAN = globalThis.CH_BAN || []).push("canh-han-v2-7"); // dấu bản: phải trùng data-ban của index.html và VERSION của sw.js
/* ===== Đo tốc độ mở app: chỉ lưu trong máy (ch2_perf, 12 lần gần nhất), không gửi đi đâu.
   Xem: Thiết lập → chạm 5 lần vào dòng chữ nhỏ cuối cùng. Mốc thời gian tính bằng ms từ lúc trang bắt đầu tải. ===== */
function taoPerf(kieu) {
  const p = { kieu, bd: Math.round(performance.now()), m: {}, render: { n: 0, ve: 0, ms: 0 }, load: { n: 0, ms: 0 }, csp: 0 };
  try { const an = Number(localStorage.getItem("ch2_an_luc")) || 0; p.nghi = an ? Math.round((Date.now() - an) / 1000) : null; } catch { p.nghi = null; }
  p.sw = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
  return p;
}
let PERF = taoPerf("mo");
const perfMoc = (k) => { if (!(k in PERF.m)) PERF.m[k] = Math.round(performance.now()); };
function luuPerf(p = PERF) {
  if (p.daLuu) return;
  p.daLuu = true;
  try {
    if (p.kieu === "mo") {
      const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
      if (nav) p.nav = { type: nav.type, ws: Math.round(nav.workerStart), rs: Math.round(nav.responseStart), re: Math.round(nav.responseEnd), di: Math.round(nav.domInteractive) };
    }
    const { daLuu, ...ban } = p;
    p.render.ms = Math.round(p.render.ms); p.load.ms = Math.round(p.load.ms * 10) / 10;
    const ds = JSON.parse(localStorage.getItem("ch2_perf") || "[]");
    ds.unshift({ luc: Date.now(), ...ban });
    localStorage.setItem("ch2_perf", JSON.stringify(ds.slice(0, 12)));
  } catch { /* máy đầy: bỏ qua số đo */ }
}
document.addEventListener("securitypolicyviolation", () => { PERF.csp++; });
/* ================= Tiện ích ================= */
const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, "0");
const DAY = 86400000;
const UNIT = { ngay: "ngày", tuan: "tuần", thang: "tháng", nam: "năm" };
const MONTHS_PER = { ngay: 1 / 30.44, tuan: 7 / 30.44, thang: 1, nam: 12 };
const NHOM = { all: "Tất cả", sub: "Trial / Gói", bd: "Bảo dưỡng", gd: "Gia đình", tc: "Tài chính", cn: "Cá nhân" };
const NHOM_ICON = { sub: "💳", bd: "🔧", gd: "👪", tc: "🏦", cn: "👤" };
const WD = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Ngày không tồn tại (31/02, 00/13…) trả null, không tự trôi sang tháng sau.
const parseD = (s) => { const m = String(s || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null; };
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Hôm nay theo giờ Việt Nam (UTC+7), dù máy đang đặt múi giờ khác; trả về nửa đêm giờ máy của ngày đó.
const today = () => { const v = new Date(Date.now() + 7 * 3600000); return new Date(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const diffDays = (d) => Math.round((d - today()) / DAY);
const dm = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
const dmy = (d) => `${dm(d)}/${d.getFullYear()}`;
/* Ngày trên thẻ: khác năm nay thì ghi đủ DD/MM/YYYY để khỏi nhầm với năm nay. */
const dmNam = (d) => (d.getFullYear() !== today().getFullYear() ? dmy(d) : dm(d));
const dayLabel = (d) => `${WD[d.getDay()]}, ${dmy(d)}`;
/* Ô chọn ngày luôn hiện dd/mm/yyyy (xem CSS .dt). attrs: thuộc tính thêm cho ô date (id, data-f, max…). */
const WD_NGAN = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const dtLabel = (v) => { const d = parseD(v); return d ? `<span><span class="dt-wd">${WD_NGAN[d.getDay()]}, </span>${dmy(d)}</span>` : "<span>Chọn ngày</span>"; };
const dateBox = (attrs, v) => `<span class="dt"><span class="dt-v${v ? "" : " ph"}" aria-hidden="true">${dtLabel(v)}</span><input type="date" ${attrs} value="${esc(v || "")}"></span>`;
function dtSync(el) {
  const s = el && el.parentElement && el.parentElement.classList.contains("dt") ? el.previousElementSibling : null;
  if (!s) return;
  s.innerHTML = dtLabel(el.value); // chỉ chữ do app tạo (thứ + ngày), không có dữ liệu người dùng
  s.classList.toggle("ph", !el.value);
}
const money = (n) => (n ? Math.round(n).toLocaleString("vi-VN") + "đ" : "0đ");
/* Giá của một mục: VNĐ hoặc USD, có "~" nếu chỉ là ước tính. Không có giá thì "". */
const tienMuc = (it) => { const n = Number(it.chi_phi) || 0; if (!n) return ""; const u = it.uoc_tinh ? "~" : "";
  return it.tien_te === "USD" ? `${u}${Math.round(n * 100) / 100} USD` : u + money(n); };
/* Quy ra VNĐ để cộng báo cáo: USD nhân tỷ giá (chưa đặt tỷ giá thì 0). */
const vnd = (it) => { const n = Number(it.chi_phi) || 0; return it.tien_te === "USD" ? (S.tyGia ? Math.round(n * S.tyGia) : 0) : n; };
const KIEU_TRU = { tu_dong: "Tự động trừ", tu_tra: "Tự thanh toán" };
/* Nhãn phụ của gói định kỳ, để báo cáo theo loại gói. Mục chưa gắn nhãn thì đoán theo tên. */
const NHAN_PHU = { ai: "AI", giai_tri: "Giải trí", luu_tru: "Lưu trữ", cong_viec: "Công việc", khac: "Khác" };
const DOAN_NHAN = [
  ["ai", /\b(claude|chatgpt|openai|gemini|cursor|copilot|perplexity|midjourney|grok|ai)\b/],
  ["giai_tri", /\b(netflix|youtube|spotify|disney|fpt play|vieon|k\+|apple (music|tv)|tv360|nhac|phim|game|xbox|playstation)\b/],
  ["luu_tru", /\b(icloud|google one|dropbox|onedrive|drive|luu tru)\b/],
  ["cong_viec", /\b(canva|capcut|adobe|figma|notion|microsoft 365|office|github|zoom|slack|ten mien|domain|hosting|vps)\b/],
];
function nhanCua(x) {
  if (x.nhan_phu) return x.nhan_phu;
  const s = boDau(x.ten || "");
  for (const [k, re] of DOAN_NHAN) if (re.test(s)) return k;
  return "khac";
}
const safeUrl = (u) => (/^https?:\/\//i.test(String(u || "").trim()) ? String(u).trim() : "");
/* Sinh UUID v4 chuẩn RFC 4122 (nhánh dự phòng dùng crypto.getRandomValues khi môi trường thiếu crypto.randomUUID). */
function uuidV4Fallback() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
const newId = () => (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : uuidV4Fallback());
const laUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || "").trim());
const load = (k, def) => {
  const t0 = performance.now();
  try { const v = JSON.parse(localStorage.getItem(k)); return v ?? def; } catch { return def; } finally { PERF.load.n++; PERF.load.ms += performance.now() - t0; }
};
/* Lưu vào máy, không bao giờ ném lỗi. Máy đầy: bỏ bản lưu tải lại được (lịch sử, rồi danh sách) rồi thử lại.
   Không bao giờ tự xóa hàng đợi thao tác (ch2_ops). Trả false nếu vẫn không lưu được. */
const CACHE_BO_DUOC = ["ch2_hist", "ch2_cache"];
let luuLoi = false; // lần lưu gần nhất thất bại (hiện cảnh báo, không báo thành công giả)
function save(k, v) {
  const s = JSON.stringify(v);
  for (let lan = 0; ; lan++) {
    try { localStorage.setItem(k, s); luuLoi = false; return true; } catch (e) {
      const bo = CACHE_BO_DUOC.filter((x) => x !== k && localStorage.getItem(x) !== null)[0];
      if (!bo || lan > CACHE_BO_DUOC.length) { luuLoi = true; return false; }
      try { localStorage.removeItem(bo); } catch { /* bỏ qua */ }
    }
  }
}

/* NGAY-BAT-DAU · Cách tính hạn, giống hệt AmLich.gs (test/test.js so hai bên). Cần addDays, parseD. */
function addPeriod(d, n, unit) {
  if (unit === "ngay") return addDays(d, n);
  if (unit === "tuan") return addDays(d, n * 7);
  const months = unit === "nam" ? n * 12 : n;
  const t = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(d.getDate(), last)); // 31/01 + 1 tháng → 28/02
  return t;
}
/* "1,3,5" → [1, 3, 5] (0 = Chủ nhật … 6 = Thứ Bảy). */
function dsThu(s) {
  const out = [];
  String(s ?? "").replace(/^'/, "").split(/[,.;\s]+/).forEach((x) => { if (/^[0-6]$/.test(x) && !out.includes(+x)) out.push(+x); });
  return out.sort();
}
const dauTuan = (d) => addDays(d, -((d.getDay() + 6) % 7));
/* Lặp mỗi n tuần vào các thứ trong lapThu: ngày gần nhất sau "sau", trong tuần cách tuần của anchor bội số của n. */
function nextThu(lapThu, chuKy, anchor, sau) {
  const thu = dsThu(lapThu), n = Math.max(1, Number(chuKy) || 1), tuan0 = dauTuan(anchor);
  for (let i = 1; i <= 7 * n + 7; i++) {
    const c = addDays(sau, i);
    if (!thu.includes(c.getDay())) continue;
    const cachTuan = Math.round((dauTuan(c) - tuan0) / 86400000 / 7);
    if (((cachTuan % n) + n) % n === 0) return c;
  }
  return null;
}
/* Ngày cuối tháng, mỗi n tháng tính từ tháng của anchor: lần đầu sau "sau". */
function nextCuoiThang(chuKy, anchor, sau) {
  const n = Math.max(1, Number(chuKy) || 1);
  for (let k = 0; k < 2400; k += n) { const c = new Date(anchor.getFullYear(), anchor.getMonth() + k + 1, 0); if (c > sau) return c; }
  return null;
}
/* Lần đến hạn Âm lịch đầu tiên sau ngày "sau" — khớp nextLunar trong logic.mjs. */
function nextLunarApp(ngayAmStr, sau, unit) {
  if (typeof solarToLunar !== "function" || typeof lunarToSolar !== "function") return null;
  const m = String(ngayAmStr || "").trim().match(/^(\d{1,2})\s*\/\s*(\d{1,2})\s*(N?)$/i);
  if (!m) return null;
  const ngay = +m[1], thang = +m[2], nhuan = !!m[3];
  if (ngay < 1 || ngay > 30 || thang < 1 || thang > 12) return null;
  const after = new Date(sau.getFullYear(), sau.getMonth(), sau.getDate());
  const la = solarToLunar(after.getDate(), after.getMonth() + 1, after.getFullYear());
  if (unit === "thang") {
    let probe = addDays(after, -la.ngay + 1);
    for (let i = 0; i < 3; i++) {
      const p = solarToLunar(probe.getDate(), probe.getMonth() + 1, probe.getFullYear());
      const cand = lunarToSolar(ngay, p.thang, p.nam, p.nhuan);
      if (cand && cand > after) return cand;
      probe = addDays(probe, 30);
      const q = solarToLunar(probe.getDate(), probe.getMonth() + 1, probe.getFullYear());
      probe = addDays(probe, -q.ngay + 1);
    }
    return null;
  }
  for (let y = la.nam - 1; y <= la.nam + 2; y++) {
    const c = nhuan ? (lunarToSolar(ngay, thang, y, true) || lunarToSolar(ngay, thang, y, false)) : lunarToSolar(ngay, thang, y, false);
    if (c && c > after) return c;
  }
  return null;
}
/*
 * Hạn kế tiếp nếu làm xong vào ngày doneStr — cùng cách tính với tinhHanKeTiep (logic.mjs), kể cả lịch Âm.
 * Trả góp đang ở kỳ cuối: null (trả xong là đóng mục).
 */
function nextDate(it, doneStr) {
  const n = Number(it.chu_ky) || 0;
  if (n <= 0) return null;
  if (Number(it.tong_ky) > 0 && (Number(it.ky_hien_tai) || 1) >= Number(it.tong_ky)) return null;
  const done = parseD(doneStr), han = parseD(it.han) || done;
  if (!done) return null;
  const moc = done > han ? done : han, anchor = parseD(it.ngay_moc) || han;
  if (it.loai_lich === "am") {
    let d = moc;
    for (let i = 0; i < n && d; i++) d = nextLunarApp(it.ngay_am, d, it.don_vi);
    return d;
  }
  if (it.don_vi === "tuan" && dsThu(it.lap_thu).length) return it.kieu === "xong" ? nextThu(it.lap_thu, n, done, done) : nextThu(it.lap_thu, n, anchor, moc);
  if (it.don_vi === "thang" && it.lap_cuoi_thang === true) return it.kieu === "xong" ? nextCuoiThang(n, done, done) : nextCuoiThang(n, anchor, moc);
  if (it.kieu === "xong") return addPeriod(done, n, it.don_vi);
  for (let k = 1; k < 5000; k++) { const c = addPeriod(anchor, k * n, it.don_vi); if (c > moc) return c; }
  return null;
}
/* NGAY-HET */

/* ================= Kết nối backend (Supabase Auth + App RPC) ================= */
/* BACKEND-V2-BAT-DAU */
const SUPABASE_URL = "https://wrppaljpstqfrbbkfuyz.supabase.co"; // production (PTA)
const SUPABASE_KEY = "sb_publishable_R627tGNDfVn8b9pmHBzJUw_wIYku0Iq"; // khóa công khai

/* buoc: "matkhau" (email + mật khẩu) | "ma" (nhập email để nhận mã) | "nhapma" (nhập mã 6 số). quen: đang lấy lại mật khẩu. */
const AUTH_UI = { email: "", buoc: "", quen: false, busy: false, msg: "", err: false };
const OTP_PHUT = 5; // khớp "Email OTP Expiration" = 300 giây trong Supabase Auth

function docPhien() {
  const p = load("ch2_auth", null);
  return p && p.access_token && p.refresh_token && p.user && p.user.id ? p : null;
}
const daDangNhap = () => !!docPhien();
const userHienTai = () => { const p = docPhien(); return p ? p.user : null; };

function luuPhienTuAuth(data) {
  const rawExp = Number(data.expires_at) || 0;
  const expires_at = rawExp
    ? (rawExp > 1e12 ? rawExp : rawExp * 1000)
    : Date.now() + (Number(data.expires_in) || 3600) * 1000;
  const meta = (data.user && data.user.user_metadata) || {};
  const phien = {
    access_token: String(data.access_token),
    refresh_token: String(data.refresh_token),
    expires_at,
    user: {
      id: String(data.user.id),
      email: String(data.user.email || ""),
      co_mk: meta.co_mat_khau === true, // đã tự đặt mật khẩu (ghi cùng lúc đặt mật khẩu)
    },
  };
  save("ch2_auth", phien);
  return phien;
}

function docLoiAuth(data, status) {
  const m = String((data && (data.msg || data.error_description || data.message || data.error)) || "").trim();
  const code = String((data && data.error_code) || "");
  if (code === "same_password" || /should be different from the old password/i.test(m)) return "Mật khẩu mới phải khác mật khẩu đang dùng.";
  if (code === "weak_password" || /password should (be at least|contain)/i.test(m)) return "Mật khẩu quá yếu: cần ít nhất 8 ký tự, nên có cả chữ và số.";
  if (code === "reauthentication_needed" || /reauthentication/i.test(m)) return "Vì bảo mật, hãy đăng xuất rồi đăng nhập lại bằng mã 6 số, sau đó đổi mật khẩu ngay.";
  if (/invalid login credentials/i.test(m)) return "Email hoặc mật khẩu không đúng.";
  if (/signups not allowed|otp_disabled/i.test(m)) return "Email này chưa được mời vào hệ thống.";
  if (/token has expired or is invalid/i.test(m)) return "Mã 6 số không đúng hoặc đã hết hạn.";
  const giay = m.match(/after (\d+) seconds?/i);
  if (giay) return `Vừa gửi mã xong, đợi ${giay[1]} giây rồi bấm gửi lại.`;
  if (/email rate limit|over_email_send_rate_limit/i.test(m) || status === 429) return "Gửi quá nhiều lần, vui lòng đợi ít phút rồi thử lại.";
  return m || `Lỗi xác thực (HTTP ${status})`;
}

async function goiAuthRest(path, body, bearerToken = "", method = "POST") {
  const headers = { "Content-Type": "application/json", "apikey": SUPABASE_KEY };
  if (bearerToken) headers["Authorization"] = "Bearer " + bearerToken;
  let res;
  try {
    res = await fetch(SUPABASE_URL + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error("Không kết nối được mạng"), { network: true });
  }
  let data = null;
  const txt = await res.text();
  if (txt) { try { data = JSON.parse(txt); } catch { data = null; } }
  return { res, data };
}

async function dangNhapMatKhau(email, password) {
  const { res, data } = await goiAuthRest("/auth/v1/token?grant_type=password", { email, password });
  if (!res.ok || !data || !data.access_token || !data.user) {
    throw new Error(docLoiAuth(data, res.status));
  }
  return danhDauCoMatKhau(luuPhienTuAuth(data));
}

/* Đăng nhập được bằng mật khẩu thì chắc chắn đã có mật khẩu: ghi cờ (tài khoản đặt mật khẩu từ bản cũ chưa có cờ). */
function danhDauCoMatKhau(phien) {
  if (!phien.user.co_mk) {
    phien.user.co_mk = true;
    save("ch2_auth", phien);
    goiAuthRest("/auth/v1/user", { data: { co_mat_khau: true } }, phien.access_token, "PUT").catch(() => {});
  }
  return phien;
}

/* Kiểm mật khẩu hiện tại trước khi đổi: đăng nhập lại bằng mật khẩu cũ (thành công thì phiên được làm mới luôn). */
async function kiemMatKhauCu(email, password) {
  const { res, data } = await goiAuthRest("/auth/v1/token?grant_type=password", { email, password });
  if (res.status === 400 && /invalid login credentials/i.test(String((data && (data.msg || data.error_description || data.message)) || ""))) {
    throw new Error("Mật khẩu hiện tại không đúng.");
  }
  if (!res.ok || !data || !data.access_token || !data.user) throw new Error(docLoiAuth(data, res.status));
  return danhDauCoMatKhau(luuPhienTuAuth(data));
}

/* Đã đăng nhập (bằng mã) nhưng chưa có mật khẩu, hoặc đang lấy lại mật khẩu: bắt buộc đặt mật khẩu trước khi vào app. */
function canDatMatKhau() {
  const p = docPhien();
  return !!p && (!p.user.co_mk || load("ch2_quen_mk", "") === p.user.id);
}

async function guiMaOtp(email) {
  const { res, data } = await goiAuthRest("/auth/v1/otp", { email, create_user: false });
  if (!res.ok) throw new Error(docLoiAuth(data, res.status));
  return true;
}

async function xacMinhOtp(email, token) {
  const { res, data } = await goiAuthRest("/auth/v1/verify", { type: "email", email, token });
  if (!res.ok || !data || !data.access_token || !data.user) {
    throw new Error(docLoiAuth(data, res.status));
  }
  return luuPhienTuAuth(data);
}

/* Thao tác còn đang chờ gửi (bỏ các thao tác máy chủ đã từ chối, đợi người dùng xử lý). */
const opsDangGui = (uid) => opsCuaUid(uid).filter((o) => o.state !== "loi");
function opsCuaUid(uid) {
  return uid ? OPS.filter((o) => !o.uid || o.uid === uid) : [];
}

/* Phiên hết hạn (refresh trả 400/401): xóa ch2_auth, GIỮ NGUYÊN ch2_ops, đưa về màn đăng nhập. */
function hetPhien(thongBao) {
  const cu = docPhien();
  localStorage.removeItem("ch2_auth");
  const uidCu = cu && cu.user && cu.user.id;
  const cho = uidCu ? opsCuaUid(uidCu).length : OPS.length;
  if (cu && cu.user && cu.user.email && !AUTH_UI.email) AUTH_UI.email = cu.user.email;
  AUTH_UI.err = true;
  AUTH_UI.msg = thongBao || (cho > 0
    ? `Phiên đăng nhập đã hết, đăng nhập lại để gửi ${cho} thao tác đang chờ`
    : "Phiên đăng nhập đã hết, vui lòng đăng nhập lại.");
  S.tab = "settings";
  if (typeof closeSheet === "function") closeSheet();
  render();
}

/* Single-flight refresh: nhiều RPC cùng gặp 401 chỉ kích hoạt đúng 1 luồng làm mới token. */
let dangLamMoi = null;
async function layToken(buocLamMoi = false, tokenVuaLoi = "") {
  const cur = docPhien();
  if (!cur) throw Object.assign(new Error("Chưa đăng nhập"), { auth: true });
  const conHan = (Number(cur.expires_at) || 0) - Date.now() > 60000;
  if (conHan && (!buocLamMoi || (tokenVuaLoi && cur.access_token !== tokenVuaLoi))) {
    return cur.access_token;
  }
  if (dangLamMoi) return dangLamMoi;

  const refreshDangDung = cur.refresh_token;
  dangLamMoi = (async () => {
    const latest = docPhien();
    if (!latest) throw Object.assign(new Error("Chưa đăng nhập"), { auth: true });
    if (latest.refresh_token !== refreshDangDung && (Number(latest.expires_at) || 0) - Date.now() > 60000) {
      return latest.access_token;
    }
    perfMoc("token0");
    const { res, data } = await goiAuthRest("/auth/v1/token?grant_type=refresh_token", {
      refresh_token: latest.refresh_token,
    });
    perfMoc("token1");
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      hetPhien();
      throw Object.assign(new Error("Phiên đăng nhập đã hết hạn"), { auth: true });
    }
    if (res.status === 408 || res.status === 429 || res.status >= 500) {
      throw Object.assign(new Error("Máy chủ đăng nhập tạm bận"), { network: true });
    }
    if (!res.ok || !data || !data.access_token || !data.user) {
      throw Object.assign(new Error(docLoiAuth(data, res.status)), { network: true });
    }
    return luuPhienTuAuth(data).access_token;
  })().finally(() => {
    dangLamMoi = null;
  });

  return dangLamMoi;
}

/**
 * Gọi App RPC qua PostgREST: POST ${SUPABASE_URL}/rest/v1/rpc/${ten}.
 * Tuyệt đối KHÔNG đặt SUPABASE_KEY (publishable key) vào header Authorization.
 */
async function rpc(ten, thamSo = {}, timeout = 60000) {
  let token = await layToken(false);

  for (let lan = 0; lan < 2; lan++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeout);
    let res, text = "", data = null;
    try {
      try {
        res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${ten}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_KEY,
            "Authorization": "Bearer " + token,
          },
          body: JSON.stringify(thamSo || {}),
          signal: ctl.signal,
        });
        text = await res.text();
      } catch (e) {
        throw Object.assign(
          new Error(e && e.name === "AbortError" ? "Máy chủ phản hồi quá lâu" : "Không kết nối được mạng"),
          { network: true }
        );
      }
    } finally {
      clearTimeout(timer);
    }

    if (text) {
      try { data = JSON.parse(text); } catch { data = null; }
    }

    if (res.status === 401) {
      if (lan === 0) {
        token = await layToken(true, token);
        continue;
      }
      hetPhien();
      throw Object.assign(new Error("Phiên đăng nhập đã hết hạn"), { auth: true });
    }

    if (res.status === 408 || res.status === 429 || res.status >= 500) {
      const m = (data && (data.message || data.error)) || `Máy chủ tạm bận (HTTP ${res.status})`;
      throw Object.assign(new Error(m), { network: true, status: res.status });
    }

    if (!res.ok) {
      const m = (data && (data.message || data.error || data.details)) || `Lỗi máy chủ (HTTP ${res.status})`;
      throw Object.assign(new Error(m), { server: true, status: res.status, code: (data && data.code) || "" });
    }

    if (data && data.ok === false) {
      throw Object.assign(new Error(data.error || data.message || "Lỗi không rõ"), { server: true });
    }
    return data ?? { ok: true };
  }
}

/* Tính items.gui_luc (timestamptz giờ VN UTC+7) khớp logic.tinhGuiLuc cho các RPC add_item / edit_item / complete_item. */
function tinhGuiLucApp(it) {
  if (!it || it.kieu === "ghi" || it.loai_muc === "ghi") return null;
  if (it.trang_thai && it.trang_thai !== "chay") return null;
  const gio = typeof chuanGio === "function" ? chuanGio(it.gio_nhac) : String(it.gio_nhac || "").trim();
  if (!gio) return null;
  const han = parseD(it.han);
  if (!han) return null;
  const [hh, mm] = gio.split(":").map(Number);
  const truoc = typeof phutTruocApp === "function"
    ? phutTruocApp({ nhac_truoc_phut: it.nhac_truoc_phut, nhac_truoc: it.nhac_truoc, gio_nhac: gio })
    : (Number(it.nhac_truoc_phut) || 0);
  const d = new Date(Date.UTC(han.getFullYear(), han.getMonth(), han.getDate(), hh, mm, 0, 0) - truoc * 60000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:00+07:00`;
}

/* Bảng đổi lệnh từ action cũ trong OPS sang chữ ký App RPC của Supabase. */
function chuyenLenhRpc(action, params = {}, maLenh = null) {
  const p = { ...(params || {}) };
  const ma = maLenh ?? p.ma_lenh ?? null;
  delete p.ma_lenh;

  switch (action) {
    case "tong_quan":
      return ["tong_quan", { p_ver: p.ver ?? "", p_so_ngay: Number(p.so_ngay) || 400 }];
    case "history":
      return ["get_history", {
        p_tu: p.tu || null,
        p_den: p.den || null,
        p_item_id: p.id || p.item_id || null,
        p_limit: Math.min(5000, Math.max(1, Number(p.limit) || 200)),
        p_offset: Math.max(0, Number(p.offset) || 0),
        p_ver: p.ver ?? "",
      }];
    case "add": {
      if (p.kieu !== "ghi") {
        if (!p.han && p.trial) {
          const d0 = parseD(p.ngay_dang_ky) || today();
          p.han = iso(addDays(d0, Number(p.so_ngay_thu) || 7));
        } else if (!p.han && p.loai_lich === "am" && typeof amSangDuongToi === "function") {
          const dAm = amSangDuongToi(p.ngay_am, p.don_vi);
          if (dAm) p.han = iso(dAm);
        }
        if (p.gio_nhac && !("gui_luc" in p)) p.gui_luc = tinhGuiLucApp(p);
      }
      return ["add_item", { p_payload: p, p_ma_lenh: ma }];
    }
    case "mo_lai": {
      // Mục đã đóng không có trong S.items: tính giờ nhắc từ bản gốc lưu kèm lệnh.
      const goc = p.goc || {}, payload = { trang_thai: "chay" };
      if (p.han) payload.han = p.han;
      payload.gui_luc = tinhGuiLucApp({ ...goc, trang_thai: "chay", han: p.han || goc.han });
      return ["edit_item", { p_id: p.id, p_payload: payload, p_ma_lenh: ma }];
    }
    case "edit": {
      const id = p.id;
      delete p.id;
      const base = (S.items || []).find((x) => x.id === id) || {};
      const merged = { ...base, ...p };
      if ((p.loai_lich === "am" || ("ngay_am" in p && merged.loai_lich === "am")) && !("han" in p) && typeof amSangDuongToi === "function") {
        const dAm = amSangDuongToi(merged.ngay_am, merged.don_vi);
        if (dAm) { p.han = iso(dAm); merged.han = p.han; }
      }
      const doiGioHan = ["han", "gio_nhac", "nhac_truoc_phut", "nhac_truoc", "loai_lich", "ngay_am", "trang_thai"].some((k) => k in p);
      if (doiGioHan && !("gui_luc" in p)) {
        p.gui_luc = tinhGuiLucApp(merged);
      }
      return ["edit_item", { p_id: id, p_payload: p, p_ma_lenh: ma }];
    }
    case "complete": {
      const id = p.id;
      delete p.id;
      const base = (S.items || []).find((x) => x.id === id) || null;
      if (base && base.kieu !== "ghi" && !p.ket_thuc) {
        const kyCuoi = Number(base.tong_ky) > 0 && (Number(base.ky_hien_tai) || 1) >= Number(base.tong_ky);
        const conLap = Number(base.chu_ky) > 0 || base.loai_lich === "am" || !!base.trial;
        if (!kyCuoi && conLap && !p.han_ke_tiep) {
          const doneStr = p.ngay_thuc_hien || iso(today());
          const nx = nextDate({ ...base, chu_ky: Number(base.chu_ky) || 1 }, doneStr);
          if (nx) p.han_ke_tiep = iso(nx);
        }
        const gioMoi = "gio_nhac" in p ? (p.gio_nhac || "") : (base.gio_nhac || "");
        if (p.han_ke_tiep && gioMoi && !("gui_luc" in p)) {
          p.gui_luc = tinhGuiLucApp({ ...base, han: p.han_ke_tiep, gio_nhac: gioMoi, trang_thai: "chay" });
        }
      } else if (p.han_ke_tiep && p.gio_nhac && !("gui_luc" in p)) {
        p.gui_luc = tinhGuiLucApp({ han: p.han_ke_tiep, gio_nhac: p.gio_nhac, trang_thai: "chay" });
      }
      return ["complete_item", { p_id: id, p_payload: p, p_ma_lenh: ma }];
    }
    case "cancel":
      return ["cancel_item", { p_id: p.id, p_ghi_chu: p.ghi_chu || "Đã hủy", p_ma_lenh: ma }];
    case "snooze":
      return ["snooze_item", { p_id: p.id, p_so_ngay: Number(p.so_ngay) || 2, p_ma_lenh: ma }];
    case "chi_tieu":
      return ["chi_tieu", { p_payload: p, p_ma_lenh: ma }];
    case "luu_ghim": {
      const g = { ...(p.ghim_moi || p) };
      if (g.id && !laUuid(g.id)) delete g.id;
      return ["luu_ghim", { p_payload: g, p_ma_lenh: ma }];
    }
    case "xoa_ghim":
      return ["xoa_ghim", { p_id: p.id, p_ma_lenh: ma }];
    case "luu_mau": {
      const m = { ...(p.mau_moi || p) };
      delete m.id;
      return ["luu_mau", { p_payload: m, p_ma_lenh: ma }];
    }
    case "xoa_mau":
      return ["xoa_mau", { p_id: p.id, p_ma_lenh: ma }];
    case "sua_lich_su": {
      const pl = { ...p };
      delete pl.log_id;
      return ["sua_lich_su", { p_log_id: p.log_id, p_payload: pl, p_ma_lenh: ma }];
    }
    case "xoa_lich_su":
      return ["xoa_lich_su", { p_log_id: p.log_id, p_ma_lenh: ma }];
    case "dat_ty_gia":
      return ["dat_cai_dat", { p_payload: { ty_gia: p.ty_gia }, p_ma_lenh: ma }];
    case "dat_cai_dat":
      return ["dat_cai_dat", { p_payload: p, p_ma_lenh: ma }];
    case "dang_ky_thiet_bi": {
      const sub = p.subscription || {};
      const keys = sub.keys || {};
      return ["dang_ky_thiet_bi", {
        p_endpoint: p.p_endpoint || p.endpoint || sub.endpoint || "",
        p_p256dh: p.p_p256dh || keys.p256dh || "",
        p_auth: p.p_auth || keys.auth || "",
        p_ten_may: p.p_ten_may ?? p.ten_may ?? "",
      }];
    }
    case "xoa_thiet_bi": {
      const ep = p.p_endpoint || p.endpoint || (Array.isArray(p.endpoints) ? p.endpoints[0] : "") || "";
      return ["xoa_thiet_bi", { p_endpoint: ep }];
    }
    default:
      return [action, ma ? { ...p, p_ma_lenh: ma } : p];
  }
}

async function goiAction(action, params = {}, timeout = 60000, maLenh = null) {
  const [tenRpc, thamSo] = chuyenLenhRpc(action, params, maLenh);
  return rpc(tenRpc, thamSo, timeout);
}
const api = (action, params = {}, timeout = 60000) => goiAction(action, params, timeout);

/* ================= Trạng thái ================= */
const cache = (() => {
  // Bản lưu của tài khoản khác (không khớp phiên hiện tại) thì không hiện, chờ tải từ máy chủ.
  const c = load("ch2_cache", {}), u = userHienTai();
  return c.uid && u && u.id && c.uid !== u.id ? {} : c;
})();
const S = {
  items: cache.items || [], events: cache.events || [], mau: cache.mau || [], gcal: cache.gcal || [], ghim: cache.ghim || [], syncedAt: cache.syncedAt || 0,
  gcalLuc: cache.gcalLuc || "", icalFeeds: cache.icalFeeds || [], coPhimTat: !!cache.coPhimTat, coTelegram: !!cache.coTelegram, nhacSn: cache.nhacSn !== false, serverToday: cache.serverToday || "",
  // Bộ nhớ đệm của bản cũ thiếu trường v11 (loai_muc, khan_cap, tong_ky…): bỏ ver để lần đầu tải lại đủ.
  tyGia: cache.tyGia ?? null, ver: cache.schema === 12 ? cache.ver || "" : "", diemTin: !!cache.diemTin,
  loading: false, err: "", tab: daDangNhap() ? "home" : "settings", filter: "all",
  histAt: 0, histStale: true, histBusy: false, histDu: "", bcLech: 0, // histStale: mở app là tải lại Lịch sử (có thể vừa ghi chi bằng Phím tắt iPhone)
  moNhom: new Set(load("ch2_mo_nhom", [])), // nhóm thu gọn sẵn (Sau này, Đang hoãn, Ghi nhanh) mà bạn đã mở
};
/*
 * Lịch sử để riêng (ch2_hist) và chỉ đọc khi cần (tab Lịch sử, Báo cáo, chi tiết một mục):
 * mở app không phải giải mã hàng nghìn dòng.
 */
let HIST = null;
Object.defineProperty(S, "history", {
  get() {
    if (!HIST) {
      const h = load("ch2_hist", null);
      if (h) { HIST = h.items || []; S.histAt = h.at || 0; S.histDu = h.du || ""; S.histVer = h.schema === 12 ? h.ver || "" : ""; }
      else { HIST = []; S.histAt = 0; }
    }
    return HIST;
  },
  set(v) { HIST = v; },
});
const saveCache = () => save("ch2_cache", {
  uid: (userHienTai() && userHienTai().id) || cache.uid || "",
  items: S.items, events: S.events, mau: S.mau, gcal: S.gcal, gcalLuc: S.gcalLuc || "", ghim: S.ghim,
  icalFeeds: S.icalFeeds || [], coPhimTat: !!S.coPhimTat, coTelegram: !!S.coTelegram, nhacSn: S.nhacSn !== false, serverToday: S.serverToday || "",
  syncedAt: S.syncedAt, tyGia: S.tyGia, diemTin: !!S.diemTin, ver: S.ver || "", schema: 12,
});
const saveHist = () => save("ch2_hist", { items: S.history, at: S.histAt, du: S.histDu || "", ver: S.histVer || "", schema: 12 });

/*
 * Hàng đợi lệnh ghi (lưu trong máy, gửi theo thứ tự). Mỗi lệnh có ma_lenh và uid riêng:
 * - Gửi lại khi mạng chậm thì backend trả kết quả cũ từ op_log, không ghi hai lần.
 * - Chỉ gửi op có op.uid === user.id hiện tại; op của tài khoản khác được giữ nguyên, không gửi nhầm và không xóa.
 */
let OPS = load("ch2_ops", []);
OPS.forEach((o) => { if (o.state === "sending") o.state = "retry"; });
const saveOps = () => save("ch2_ops", OPS);

function enqueue(op, delay) {
  op.ma = newId();
  const u = userHienTai();
  if (u && u.id) op.uid = u.id;
  // Ngày làm xong là ngày bấm, không phải ngày gửi được lên máy chủ (mất mạng qua 0 giờ vẫn ghi đúng ngày).
  if (op.action === "complete" && op.params && !op.params.ngay_thuc_hien) op.params.ngay_thuc_hien = iso(today());
  op.sendAt = Date.now() + delay;
  op.state = "wait";
  OPS.push(op);
  if (!saveOps()) S.err = "Bộ nhớ máy đầy: thao tác chưa lưu vào máy. Đừng đóng app cho tới khi gửi xong.";
  render();
  setTimeout(flush, delay + 50);
  return op;
}
function undoOp(ma) {
  const op = OPS.find((o) => o.ma === ma);
  if (!op || op.state !== "wait") return false;
  OPS = OPS.filter((o) => o !== op);
  saveOps();
  render();
  return true;
}

let flushing = false, retryTimer = null, wrote = false;
async function flush() {
  const u0 = userHienTai();
  if (flushing || !u0 || !u0.id) return;
  flushing = true;
  clearTimeout(retryTimer);
  try {
    // Khử cặp luu_mau + xoa_mau của mẫu tạm tmp_... chưa gửi để không bao giờ gọi xoa_mau với id không phải UUID
    for (const xm of OPS.filter((o) => (!o.uid || o.uid === u0.id) && o.action === "xoa_mau" && String((o.params && o.params.id) || "").startsWith("tmp_"))) {
      const maTam = String(xm.params.id).slice(4);
      const lm = OPS.find((o) => o.action === "luu_mau" && o.ma === maTam);
      if (!lm || lm.state !== "sending") {
        OPS = OPS.filter((o) => o !== xm && o !== lm);
        saveOps();
      }
    }
    while (true) {
      const curUser = userHienTai();
      if (!curUser || !curUser.id) break;
      const op = OPS.find((o) => (!o.uid || o.uid === curUser.id) && o.state !== "loi");
      if (!op) break;
      const wait = (op.sendAt || 0) - Date.now();
      if (wait > 0) { setTimeout(flush, wait + 50); break; }
      if (!op.uid) op.uid = curUser.id;
      if (op.action === "xoa_mau" && String((op.params && op.params.id) || "").startsWith("tmp_")) {
        const maTam = String(op.params.id).slice(4);
        OPS = OPS.filter((o) => o !== op && !(o.action === "luu_mau" && o.ma === maTam));
        saveOps();
        continue;
      }
      op.state = "sending"; saveOps(); render();
      try {
        const res = await goiAction(op.action, op.params || {}, 120000, op.ma);
        OPS = OPS.filter((o) => o !== op); saveOps();
        applyResult(op, res);
        wrote = true;
      } catch (e) {
        if (e && e.auth) {
          op.state = "retry"; saveOps();
          if (daDangNhap()) hetPhien();
          break;
        }
        if (e && e.network) {
          op.state = "retry"; op.lanThu = (op.lanThu || 0) + 1; saveOps();
          S.err = "Chưa gửi được: " + e.message + ". Sẽ thử lại.";
          // Thử lại giãn dần 20 giây → tối đa 5 phút (có mạng lại / mở app / bấm ↻ thì gửi ngay).
          const cho = Math.min(300000, 20000 * 2 ** Math.min(4, op.lanThu - 1));
          retryTimer = setTimeout(flush, cho + Math.floor(Math.random() * 3000));
          break;
        }
        // Máy chủ từ chối (dữ liệu không hợp lệ…): giữ thao tác lại, không xóa nội dung; người dùng xem, thử lại hoặc bỏ.
        op.state = "loi"; op.loi = String((e && e.message) || "Lỗi không rõ"); saveOps();
        toast(`Chưa lưu được “${op.label}” · bấm báo lỗi ở đầu trang để xem`);
      }
    }
  } finally {
    flushing = false;
    render();
  }
  const uEnd = userHienTai();
  const conOpCuaToi = uEnd && uEnd.id ? OPS.some((o) => (!o.uid || o.uid === uEnd.id) && o.state !== "loi") : true;
  if (!conOpCuaToi && wrote) { wrote = false; S.histStale = true; refresh(true); }
}

const HIST_MAX = 1500;
const HIST_PAGE_MAX = 5000;

/* Tải lịch sử có phân trang (mỗi trang ≤ 5000 dòng, lặp p_offset += so_dong khi has_more tới khi đủ toiDa). */
async function taiLichSu({ tu = null, den = null, toiDa = HIST_MAX, ver = "" } = {}) {
  const mucTieu = Math.max(1, Number(toiDa) || HIST_MAX);
  const items = [];
  let offset = 0;
  let verMoi = "";
  let hasMore = false;

  while (items.length < mucTieu) {
    const limit = Math.min(HIST_PAGE_MAX, mucTieu - items.length);
    const r = await rpc("get_history", {
      p_tu: tu || null,
      p_den: den || null,
      p_item_id: null,
      p_limit: limit,
      p_offset: offset,
      p_ver: offset === 0 && !tu && !den ? (ver || "") : "",
    });
    if (r && r.unchanged) {
      return { ok: true, unchanged: true, ver: r.ver || ver, items: [], has_more: false };
    }
    if (offset === 0) verMoi = (r && r.ver) || "";
    const trang = (r && r.items) || [];
    items.push(...trang);
    hasMore = Boolean(r && r.has_more);
    if (!hasMore || trang.length === 0) break;
    offset += trang.length;
  }

  return { ok: true, unchanged: false, ver: verMoi, items: items.slice(0, mucTieu), has_more: hasMore };
}
/* Đặt hoặc đổi mật khẩu cho user đang đăng nhập (PUT /auth/v1/user). 401 → làm mới token, thử lại 1 lần. */
const MAT_KHAU_TOI_THIEU = 8;
async function doiMatKhau(matKhau) {
  const mk = String(matKhau || "");
  if (mk.length < MAT_KHAU_TOI_THIEU) throw new Error(`Mật khẩu cần ít nhất ${MAT_KHAU_TOI_THIEU} ký tự.`);
  const than = { password: mk, data: { co_mat_khau: true } };
  let token = await layToken();
  let { res, data } = await goiAuthRest("/auth/v1/user", than, token, "PUT");
  if (res.status === 401) {
    token = await layToken(true, token);
    ({ res, data } = await goiAuthRest("/auth/v1/user", than, token, "PUT"));
  }
  if (res.status === 401 || res.status === 403) {
    hetPhien();
    throw Object.assign(new Error("Phiên đăng nhập đã hết hạn"), { auth: true });
  }
  if (!res.ok) throw new Error(docLoiAuth(data, res.status));
  const p = docPhien();
  if (p) { p.user.co_mk = true; save("ch2_auth", p); }
  localStorage.removeItem("ch2_quen_mk");
  if (p && p.user.email) save("ch2_co_mk", p.user.email); // máy này lần sau mở màn email + mật khẩu
  return true;
}
/* BACKEND-V2-HET */

function applyResult(op, res) {
  if (op.action === "add") {
    S.items.push(res.item);
    toast(`Đã thêm “${res.item.ten}”${res.item.han ? " · hạn " + dmy(parseD(res.item.han)) : laGhi(res.item) ? " vào Ghi chú" : ""}`);
  } else if (op.action === "chi_tieu") {
    if (res.log) { S.history.unshift(res.log); saveHist(); }
    toast(`Đã ghi khoản chi “${res.log ? res.log.ten : op.label}” · ${money(res.log && res.log.chi_phi)}`);
  } else if (op.action === "sua_lich_su") {
    if (res.log) { const i = S.history.findIndex((h) => h.log_id === res.log.log_id); if (i >= 0) S.history[i] = res.log; saveHist(); }
    toast(`Đã lưu “${res.log ? res.log.ten : op.label}”`);
  } else if (op.action === "xoa_lich_su") {
    S.history = S.history.filter((h) => h.log_id !== op.params.log_id);
    saveHist();
  } else if (op.action === "luu_mau") {
    S.mau = S.mau.filter((m) => m.id !== "tmp_" + op.ma);
    if (res.mau) S.mau.push(res.mau);
  } else if (op.action === "xoa_mau") {
    // đã bỏ khỏi danh sách lúc bấm
  } else if (op.action === "luu_ghim") {
    if (res.ghim) { const i = S.ghim.findIndex((g) => g.id === res.ghim.id); if (i >= 0) S.ghim[i] = res.ghim; else S.ghim.push(res.ghim); }
  } else if (op.action === "xoa_ghim") {
    S.ghim = S.ghim.filter((g) => g.id !== op.params.id);
  } else if (op.action === "dat_cai_dat") {
    if (res.cai_dat) {
      if ("diem_tin_sang" in res.cai_dat) S.diemTin = !!res.cai_dat.diem_tin_sang;
      if ("nhac_sn" in res.cai_dat) S.nhacSn = res.cai_dat.nhac_sn !== false;
    }
  } else if (op.action === "dat_ty_gia") {
    S.tyGia = res.ty_gia ?? null;
  } else if (res.item) {
    const i = S.items.findIndex((x) => x.id === res.item.id);
    const keep = res.item.trang_thai === "chay";
    if (i >= 0) { if (keep) S.items[i] = { ...S.items[i], ...res.item }; else S.items.splice(i, 1); }
    else if (keep && op.action === "mo_lai") S.items.push(res.item);
    if (op.action === "complete") {
      // Thêm ngay dòng Lịch sử vừa ghi (khỏi chờ tải lại); lần tải lịch sử sau sẽ thay bằng bản từ máy chủ.
      const pr = op.params, it = res.item;
      S.history.unshift({ ngay: pr.ngay_thuc_hien || iso(today()), id: it.id, ten: it.ten, nhom: it.nhom,
        chi_phi: pr.chi_phi !== undefined ? Number(pr.chi_phi) || 0 : vnd(it), ghi_chu: pr.ghi_chu || "",
        han_ke_tiep: res.han_ke_tiep || null, so_km: pr.so_km ?? null, hang_muc: it.hang_muc || "",
        khong_tinh_bc: !!it.khong_tinh_bc, tien_goc: it.tien_te === "USD" && it.chi_phi ? `${Math.round(it.chi_phi * 100) / 100} USD` : "" });
      saveHist();
    }
    if (op.action === "complete" && laGhi(res.item)) {
      // đã báo lúc bấm Lưu
    } else if (op.action === "complete") {
      toast(res.han_ke_tiep && keep ? `Đã lưu “${res.item.ten}” · lần tới ${dayLabel(parseD(res.han_ke_tiep))}` : `Đã lưu “${res.item.ten}” · không lặp nữa`);
    }
  }
  saveCache();
}

/* Ghi chú ghim đang hiển thị = dữ liệu backend + lệnh lưu/xóa chưa gửi xong của tài khoản hiện tại. */
function viewGhim() {
  let list = S.ghim.map((g) => ({ ...g }));
  const uid = userHienTai() && userHienTai().id;
  for (const op of opsDangGui(uid)) {
    if (op.action === "luu_ghim") {
      const g = op.params.ghim_moi, i = list.findIndex((x) => x.id === g.id);
      if (i >= 0) list[i] = { ...g }; else list.push({ ...g });
    } else if (op.action === "xoa_ghim") list = list.filter((x) => x.id !== op.params.id);
  }
  return list;
}

/* Lịch sử đang hiển thị = bản trong máy + lệnh sửa / xóa dòng chưa gửi xong (kể cả lệnh xóa còn trong 5 giây Hoàn tác). */
function viewHist() {
  const uid = userHienTai() && userHienTai().id;
  const ds = opsDangGui(uid).filter((o) => o.action === "sua_lich_su" || o.action === "xoa_lich_su");
  if (!ds.length) return S.history;
  let list = S.history, doiNgay = false;
  for (const op of ds) {
    const id = op.params.log_id;
    if (op.action === "xoa_lich_su") list = list.filter((h) => h.log_id !== id);
    else {
      list = list.map((h) => (h.log_id === id ? { ...h, ...op.preview, _saving: true } : h));
      if (op.preview && op.preview.ngay) doiNgay = true;
    }
  }
  return doiNgay ? [...list].sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0)) : list;
}

/* Danh sách đang hiển thị = dữ liệu backend + các lệnh chưa gửi xong của tài khoản hiện tại. */
function viewItems() {
  let list = S.items.map((x) => ({ ...x }));
  const uid = userHienTai() && userHienTai().id;
  for (const op of opsDangGui(uid)) {
    const i = list.findIndex((x) => x.id === op.itemId);
    if (op.action === "add") { list.push({ ...op.preview, id: op.ma, _saving: true }); continue; }
    if (op.action === "mo_lai" && i < 0) { if (op.preview) list.push({ ...op.preview, _saving: true }); continue; }
    if (i < 0) continue;
    if (op.action === "cancel" || (op.action === "complete" && op.preview.close)) { list.splice(i, 1); continue; }
    list[i] = { ...list[i], ...op.preview, _saving: true };
  }
  return suKienQuaNgay(list);
}
/*
 * Sự kiện đã qua ngày: coi như đã hoàn thành ngay từ 00:00 (máy chủ vẫn chốt và ghi Lịch sử lúc 00:05 / 08:00).
 * Có lặp thì hiện luôn lần tới; không lặp thì thôi hiện tới khi tải lại.
 * SK_QUA: các lần vừa qua, để Lịch hiện "Tự hoàn thành" thay vì "Trễ".
 */
let SK_QUA = [];
function suKienQuaNgay(list, t0 = iso(today())) {
  const qua = [], out = [];
  for (const it of list) {
    if (it._saving || loaiMuc(it) !== "su_kien" || !it.han || it.han >= t0) { out.push(it); continue; }
    let h = it.han;
    for (let k = 0; k < 2000 && h && h < t0; k++) { qua.push({ ngay: h, id: it.id, ten: it.ten, nhom: it.nhom }); const nx = nextDate({ ...it, han: h }, h); h = nx ? iso(nx) : null; }
    if (h && h >= t0) out.push({ ...it, han: h });
  }
  SK_QUA = qua.slice(-50);
  return out;
}

/*
 * Trang Sắp tới chỉ cần danh sách + sự kiện: một lệnh RPC "tong_quan".
 * Lịch sử tải riêng (loadHistory) có phân trang qua RPC "get_history" khi đang ở tab Lịch sử / Báo cáo / Lịch.
 */
const xemLichSu = () => S.tab === "history" || S.tab === "cost" || S.tab === "lich";
async function refresh(quiet) {
  if (!daDangNhap() || S.loading) return;
  S.loading = true;
  if (!quiet) S.err = "";
  render();
  try {
    perfMoc("tq0");
    const t = await goiAction("tong_quan", { so_ngay: 400, ver: S.ver || "" });
    perfMoc("tq1");
    if (!("tqKhongDoi" in PERF)) PERF.tqKhongDoi = !!t.unchanged;
    if (!t.unchanged) {
      S.ver = t.ver || "";
      if (t.today) S.serverToday = t.today;
      S.items = t.items || []; S.events = t.events || [];
      if (t.mau) S.mau = t.mau;
      if (t.lich_google) S.gcal = t.lich_google;
      if ("lich_google_luc" in t) S.gcalLuc = t.lich_google_luc || "";
      if (t.ghim) S.ghim = t.ghim;
      if ("ty_gia" in t) S.tyGia = t.ty_gia;
      if (t.cai_dat) {
        S.diemTin = !!t.cai_dat.diem_tin_sang;
        S.nhacSn = t.cai_dat.nhac_sn !== false;
        S.coPhimTat = !!t.cai_dat.co_phim_tat;
        S.coTelegram = !!t.cai_dat.co_telegram;
        S.icalFeeds = t.cai_dat.ical_feeds || [];
      }
    }
    S.syncedAt = Date.now(); S.err = ""; S.daDongBo = true;
    saveCache();
  } catch (err) {
    if (err && err.auth) S.err = "";
    else S.err = (err.network ? "Mất kết nối · đang xem dữ liệu đã lưu" : "Lỗi: " + err.message);
  } finally {
    S.loading = false;
    render();
    perfMoc("ve2");
    const p = PERF; setTimeout(() => luuPerf(p), 3000); // chờ checkPush xong để ghi cả mốc của nó
  }
  if (daDangNhap() && (!quiet || xemLichSu())) loadHistory(!quiet);
}

/*
 * Báo cáo tháng / năm cũ hơn phần Lịch sử đã tải: tải thêm đúng khoảng ngày đó qua taiLichSu (phân trang),
 * thay các dòng cũ trong khoảng ấy bằng bản từ máy chủ.
 */
async function taiLichSuCu(tu) {
  if (!daDangNhap() || !S.histDu || S.histOldBusy || iso(tu) >= S.histDu || S.histOldLoi === iso(tu)) return;
  S.histOldBusy = true;
  render();
  try {
    const tuS = iso(tu), denS = S.histDu;
    const h = await taiLichSu({ tu: tuS, den: denS, toiDa: 20000 });
    S.history = [...S.history.filter((x) => x.ngay < tuS || x.ngay > denS), ...h.items].sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0));
    // Còn trang sau (quá 20.000 dòng): chỉ chắc đủ từ ngày sau dòng cũ nhất đã tải; không tự tải lại vòng lặp.
    if (h.has_more && h.items.length) { S.histDu = iso(addDays(parseD(h.items[h.items.length - 1].ngay), 1)); S.histOldLoi = tuS; }
    else S.histDu = tuS;
    saveHist();
  } catch (err) {
    if (!(err && err.auth)) {
      S.histOldLoi = iso(tu);
      toast(err.network ? "Mất kết nối · chưa tải được lịch sử cũ" : "Lỗi: " + err.message);
    }
  } finally {
    S.histOldBusy = false;
    render();
  }
}
/* Tải Lịch sử khi cần: bấm tải lại, vừa ghi thêm, hoặc bản trong máy cũ hơn 10 phút. */
async function loadHistory(force) {
  if (!daDangNhap() || S.histBusy) return;
  S.history; // đọc bản trong máy (để biết histAt)
  if (!force && !S.histStale && Date.now() - S.histAt < 10 * 60000) return;
  S.histBusy = true;
  render();
  try {
    const h = await taiLichSu({ toiDa: HIST_MAX, ver: S.histVer || "" });
    if (h.unchanged) { S.histAt = Date.now(); S.histStale = false; saveHist(); return; }
    S.histVer = h.ver || "";
    S.history = h.items; S.histAt = Date.now(); S.histStale = false; S.histOldLoi = "";
    // Đủ HIST_MAX dòng (hoặc còn trang sau): có thể còn dòng cũ hơn chưa tải. histDu = ngày cũ nhất chắc chắn đã có đủ.
    S.histDu = (h.items.length >= HIST_MAX || h.has_more) && h.items.length
      ? iso(addDays(parseD(h.items[h.items.length - 1].ngay), 1))
      : "";
    saveHist();
  } catch (err) {
    if (!S.histAt && !(err && err.auth)) S.err = (err.network ? "Mất kết nối · chưa tải được Lịch sử" : "Lỗi: " + err.message);
  } finally {
    S.histBusy = false;
    render();
  }
}
