"use strict";
/* Thông báo đẩy, xử lý bấm, đồng bộ, khởi động app. Thứ tự nạp: nen.js → giao-dien.js → thao-tac.js → nhap-lieu.js → khoi-dong.js (dùng chung phạm vi toàn cục). */
(globalThis.CH_BAN = globalThis.CH_BAN || []).push("canh-han-v2-7"); // dấu bản: phải trùng data-ban của index.html và VERSION của sw.js
/* ================= Thông báo đẩy ================= */
// Máy gửi thông báo (Cloudflare Worker, xem push/worker.mjs). Khóa VAPID công khai, không phải bí mật.
const PUSH_URL = "https://canh-han-push-v2.phananhta94.workers.dev";
const VAPID_PUBLIC = "BJuve6YLrVUs4WmVhyXKwrm4zqsdcZwOC2SJvy7XhQV34KsVuuHh4fPioQvjvp8br3eY3c6evGNDwE0FyJ6NukM";
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && isSecureContext;

function pushState() {
  const perm = "Notification" in window ? Notification.permission : "unsupported";
  const st = { on: !!load("ch2_push", null) && perm === "granted", blocked: perm === "denied", can: false, why: "" };
  if (st.on) return st;
  if (isIOS && !isStandalone()) st.why = "Trên iPhone: mở Canh Hạn từ biểu tượng ở Màn hình chính (Safari → Chia sẻ → Thêm vào MH chính) rồi bật ở đây.";
  else if (!pushSupported()) st.why = "Trình duyệt này không hỗ trợ thông báo đẩy.";
  else if (st.blocked) st.why = isIOS ? "Bạn đã chặn thông báo. Mở Cài đặt iPhone → Thông báo → Canh Hạn để cho phép lại." : "Bạn đã chặn thông báo. Cho phép lại trong cài đặt trang của trình duyệt.";
  else if (!PUSH_URL) st.why = "Máy gửi thông báo chưa được cài.";
  else st.can = true;
  return st;
}
function pushBanner() {
  const P = pushState();
  if (P.on || P.blocked || load("ch2_push_hide", false) || !daDangNhap()) return "";
  if (!P.can && !(isIOS && !isStandalone())) return "";
  return `<div class="banner"><div class="f1"><b>Nhận nhắc lúc 8 giờ sáng</b><small>${P.can ? "Không cần mở app vẫn biết việc sắp tới hạn." : "Mở app từ Màn hình chính để bật thông báo."}</small></div>
    ${P.can ? `<button class="go" data-act="pushOn" ${S.pushBusy ? "disabled" : ""}>${S.pushBusy ? "Đang bật…" : "Bật"}</button>` : ""}<button class="x" data-act="hidePush" aria-label="Ẩn">×</button></div>`;
}
const tenMay = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) || isIOS ? "iPad" : /Android/.test(u) ? "Android" : /Mac/.test(u) ? "Mac" : /Windows/.test(u) ? "Windows" : "Trình duyệt"; };
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
/* Ghi trạng thái rồi vẽ lại: cả màn Cài đặt lẫn bảng Cài đặt đang mở đều thấy ngay (trước chỉ ô đầu tiên được cập nhật). */
function sayPush(t) { S.pushMsg = t; lastHTML = ""; render(); document.querySelectorAll("#pushMsg").forEach((m) => { m.textContent = t; }); }

let subDangCho = null; // lời hứa đăng ký với Apple đang chờ (giữ lại khi Apple trả lời chậm)
async function enablePush() {
  if (S.pushBusy) return; // đang bật: bỏ qua các lần bấm thêm (trước đây mỗi lần bấm chạy thêm một lượt đăng ký + gửi thử)
  if (!pushState().can) return render();
  // Phải xin quyền ngay trong lúc bấm (iPhone bắt buộc), trước mọi lệnh chờ khác.
  const permP = Notification.requestPermission();
  S.pushBusy = true;
  // Bấm từ dải nhắc ở Trang chủ thì chuyển sang Cài đặt để thấy tiến độ; đang mở bảng Cài đặt thì giữ nguyên.
  if (!(S.caiDatMo && sheet.classList.contains("on"))) S.tab = "settings";
  sayPush("Đang xin quyền thông báo…");
  try {
    const perm = await permP;
    if (perm !== "granted") {
      sayPush(perm === "denied" ? "Bạn đã không cho phép thông báo." : "Chưa cho phép thông báo. Bấm Bật thông báo và chọn Cho phép.");
      return;
    }
    sayPush("Đang đăng ký máy này với Apple (có thể mất vài giây)…");
    const reg = await voiHan(navigator.serviceWorker.ready, 20000, "App chưa sẵn sàng, hãy đóng hẳn app rồi mở lại.");
    // Lần đầu bật trên máy (vừa cài lại app), Apple có thể trả lời rất chậm, quá 45 giây. Không bỏ lời hứa đó:
    // cứ chờ tiếp (tới 3 phút) và báo cho người dùng biết; bấm lại thì chờ tiếp đúng lời hứa đang dở, không đăng ký lại từ đầu.
    if (!subDangCho) subDangCho = (async () => (await reg.pushManager.getSubscription())
      || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID_PUBLIC) })))();
    const nhacCham = setTimeout(() => sayPush("Apple đang phản hồi chậm. Lần đầu bật trên máy có thể mất 1–2 phút; cứ để app mở, máy sẽ tự bật xong."), 15000);
    let sub;
    try {
      sub = await voiHan(subDangCho, 180000, "Apple chưa phản hồi sau 3 phút. Kiểm tra mạng rồi bấm Bật thông báo lại.");
    } finally {
      clearTimeout(nhacCham);
      subDangCho = null;
    }
    sayPush("Đang lưu trên máy chủ…");
    await goiAction("dang_ky_thiet_bi", { subscription: sub.toJSON(), ten_may: tenMay() }, 30000);
    const u = userHienTai();
    save("ch2_push", { endpoint: sub.endpoint, ngay: iso(today()), uid: (u && u.id) || "" });
    S.pushBusy = false;
    sayPush("Đã bật. Đang gửi một thông báo thử…");
    await pushTest();
  } catch (e) {
    sayPush("Chưa bật được: " + e.message);
  } finally {
    S.pushBusy = false;
    sayPush(S.pushMsg);
  }
}
/* Chờ một lời hứa tối đa ms mili giây; quá hạn thì báo lỗi dễ hiểu thay vì treo mãi. */
function voiHan(p, ms, loi) {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(loi)), ms); })]).finally(() => clearTimeout(t));
}
/* Gọi máy gửi thông báo Worker v2 bằng Bearer access_token của người dùng hiện tại (tự làm mới 1 lần nếu 401). */
async function goiPush(path, body = {}) {
  let token = await layToken(false);
  for (let lan = 0; lan < 2; lan++) {
    const res = await fetch(PUSH_URL + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token,
      },
      body: JSON.stringify(body),
    });
    if (res.status === 401 && lan === 0) {
      token = await layToken(true, token);
      continue;
    }
    return res.json();
  }
}
async function pushTest() {
  try {
    // Gửi tới đúng máy đang cầm (không phải mọi máy), để biết chắc máy này còn nhận được thông báo.
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (!sub) { sayPush("Máy này chưa đăng ký nhận thông báo. Bấm Tắt rồi Bật thông báo lại."); return; }
    const r = await goiPush("/thu", { subscription: sub.toJSON() });
    if (r && r.het_han) { localStorage.removeItem("ch2_push"); sayPush("Đăng ký thông báo của máy này đã hết hạn. Bấm Bật thông báo để đăng ký lại."); render(); return; }
    sayPush(r && r.ok ? "Đã gửi thông báo thử tới máy này. Nếu không thấy, kiểm tra chế độ Tập trung / Không làm phiền." : "Gửi thử lỗi: " + ((r && (r.error || (r.loi || []).join(", "))) || "không rõ"));
  } catch (e) {
    sayPush("Gửi thử lỗi: " + e.message);
  }
}
async function disablePush(quiet) {
  const logged = daDangNhap(), saved = load("ch2_push", null);
  localStorage.removeItem("ch2_push");
  if (!quiet) { render(); sayPush("Đã tắt thông báo trên máy này."); }
  try {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    const endpoint = (sub && sub.endpoint) || (saved && saved.endpoint);
    if (sub) await sub.unsubscribe();
    if (endpoint && logged) await goiAction("xoa_thiet_bi", { endpoint }, 30000);
  } catch (e) { /* máy chủ sẽ tự xóa khi gửi không tới (410) */ }
}
/* PUSH-CHECK-BAT-DAU */
/* Mỗi lần mở app hoặc đổi người dùng: đăng ký lại nếu endpoint, ngày hoặc uid không khớp bản đã lưu. */
async function checkPush() {
  const saved = load("ch2_push", null);
  const u = userHienTai();
  if (!saved || !daDangNhap() || !u || !u.id || !pushSupported()) return;
  const p = PERF;
  if (!p.m.push0) p.m.push0 = Math.round(performance.now());
  try { await kiemPush(saved, u, p); } finally { if (!p.m.push1) p.m.push1 = Math.round(performance.now()); }
}
async function kiemPush(saved, u, p) {
  if (Notification.permission !== "granted") { localStorage.removeItem("ch2_push"); render(); return; }
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    // Thông báo trên máy này đang thuộc tài khoản khác: không tự chuyển sang người vừa đăng nhập.
    // Gỡ đăng ký cũ (máy chủ gửi tới sẽ bị 410 và tự xóa); người mới tự bấm "Bật thông báo" nếu muốn.
    if (saved.uid && saved.uid !== u.id) {
      localStorage.removeItem("ch2_push");
      if (sub) await sub.unsubscribe();
      render();
      return;
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID_PUBLIC) });
    if (sub.endpoint === saved.endpoint && saved.ngay === iso(today()) && saved.uid === u.id) return;
    p.pushDangKy = true;
    await goiAction("dang_ky_thiet_bi", { subscription: sub.toJSON(), ten_may: tenMay() }, 90000);
    if (saved.endpoint !== sub.endpoint && saved.endpoint && (!saved.uid || saved.uid === u.id)) {
      goiAction("xoa_thiet_bi", { endpoint: saved.endpoint }).catch(() => {});
    }
    save("ch2_push", { endpoint: sub.endpoint, ngay: iso(today()), uid: u.id });
  } catch (e) { /* thử lại lần mở sau */ }
}
/* PUSH-CHECK-HET */

/* ================= Sự kiện ================= */
const ACT = {
  tab: (_, v) => {
    if (v !== S.tab) { initCal(); Object.assign(S, { q: "", q2: "", timMo: false, loc: "all", kyBC: "thang", bcLech: 0, hmMo: null, trialMo: false }); for (const k in MC) delete MC[k]; }
    S.tab = v; render(); window.scrollTo(0, 0); if (xemLichSu()) loadHistory(false); },
  caiDat: () => veCaiDat(),
  xemLoi: () => moLoiDongBo(),
  thuLaiLoi: (ma) => { const o = OPS.find((x) => x.ma === ma); if (o) { o.state = "wait"; delete o.loi; o.sendAt = 0; saveOps(); } closeSheet(); render(); flush(); },
  boLoi: (ma) => { const o = OPS.find((x) => x.ma === ma); if (!o || !confirm(`Bỏ hẳn thao tác “${o.label || ""}”? Nội dung này sẽ mất.`)) return; OPS = OPS.filter((x) => x !== o); saveOps(); moLoiDongBo(); render(); },
  dongSheet: () => closeSheet(),
  thang: (_, v, el) => { const s = +el.dataset.i < 2 ? THANG_DONG : THANG_MO; s.has(v) ? s.delete(v) : s.add(v); render(); },
  filter: (_, v) => { S.filter = v; render(); },
  loc: (_, v) => { S.loc = v; render(); },
  // Hôm nay: 🔍 mở / đóng ô tìm (đóng thì xóa chữ). Gọi focus ngay trong lần chạm để iPhone mở bàn phím.
  timMo: () => { S.timMo = !(S.timMo || S.q); S.q = ""; render(); if (S.timMo) { const o = $("#q"); if (o) o.focus(); } },
  // Ô "quá hạn": bỏ lọc / tìm rồi cuộn tới khối Cần xử lý (không có thì tới Hôm nay).
  toiQH: () => { Object.assign(S, { loc: "all", q: "", timMo: false }); render(); const el = $("#canXuLy") || $("#homNay"); if (el) el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); },
  sapChi: () => moSapChi(),
  sapKy: (_, v) => { S.sapKy = v; render(); moSapChi(); },
  mcNav: (_, v, el) => { const k = el.dataset.k, c = MC[k]; if (!c) return; const d = new Date(c.y, c.m + Number(v), 1); c.y = d.getFullYear(); c.m = d.getMonth(); const m = document.getElementById("mc-" + k); if (m) m.outerHTML = miniCal(k, true); },
  mcPick: (_, v, el) => { const c = MC[el.dataset.k]; if (c) { c.chon = v; c.pick(v); } },
  fMo: (_, v) => moForm(v),
  fGioX: () => { syncDraft(); Object.assign(draft, { gio_nhac: "", nhac_truoc_phut: 0, nhacTuy: false }); if (draft.mo === "gio" || draft.mo === "nhac") draft.mo = null; drawForm(); },
  loaiTop: (_, v) => chonLoaiTop(v),
  preset: (_, v) => chonPreset(v),
  tach: () => { const el = sheet.querySelector("#aNhanh"); if (el) apNhanh(el.value); },
  dMo: (_, v) => moXong(v),
  dGioX: () => { doneCtx.gio = ""; if (doneCtx.mo === "gio") doneCtx.mo = null; veXong(); },
  rMo: () => { const c = renewCtx; c.mo = !c.mo; if (c.mo) moMC("rNgay", $("#rDate").value, (k) => { $("#rDate").value = k; c.mo = false; veRenew(); }, iso(today())); veRenew(); },
  rTao: () => { renewCtx.tao = !renewCtx.tao; veRenew(); },
  kyBC: (_, v) => { S.kyBC = v; S.bcLech = 0; render(); },
  bcLech: (_, v) => { S.bcLech = Math.max(0, (S.bcLech || 0) + Number(v)); render(); },
  bcCot: (_, v) => { S.bcLech = Math.max(0, Number(v) || 0); S.hmMo = null; render(); },
  bcXem: (_, v) => { S.bcXem = v === "ls" ? "ls" : "tong"; render(); window.scrollTo(0, 0); },
  suaLS: (id) => moSuaLS(id),
  lsBc: (_, __, el) => doiBcLS(el),
  luuLS: () => luuSuaLS(),
  xoaLS: () => xoaLS(),
  moNhom: (_, v) => { S.moNhom.has(v) ? S.moNhom.delete(v) : S.moNhom.add(v); save("ch2_mo_nhom", [...S.moNhom]); render(); },
  ptMo: () => { S.ptMo = !S.ptMo; render(); },
  tgMo: () => { S.tgMo = !S.tgMo; render(); if (S.tgMo) hienVao($(".fold-body")); },
  lamMoi: () => lamMoi(),
  theme: (_, v) => datTheme(v === "light" || v === "dark" ? v : "system"),
  copyUrl: () => { if (navigator.clipboard) navigator.clipboard.writeText(PUSH_URL + "/chi-tieu").then(() => toast("Đã chép URL"), () => toast("Không chép được, hãy chép tay")); },
  authPass: () => thucHienDangNhapMatKhau(),
  authSendOtp: () => thucHienGuiOtp(),
  authVerifyOtp: () => thucHienXacMinhOtp(),
  authQuen: () => datBuoc("ma", { quen: true }),
  authVeMatKhau: () => datBuoc("matkhau", { quen: false }),
  authDoiEmail: () => datBuoc("ma"),
  authDatMk: () => thucHienDatMatKhauDau(),
  bcHm: (_, v) => { S.hmMo = S.hmMo === v ? null : v; render(); },
  refresh: () => { refresh(); flush(); },
  add: () => openAdd(),
  open: (id) => openDetail(id),
  calMove: (_, v) => calMove(+v),
  calDay: (_, v) => { CAL.sel = v; const d = parseD(v); if (d.getMonth() !== CAL.m) { CAL.y = d.getFullYear(); CAL.m = d.getMonth(); } render(); },
  calOpen: (id) => openDetail(id),
  done: (id) => openDone(id),
  xongNhanh: (id, v, el) => xongNhanh(id, el),
  confirmDone: () => confirmDone(),
  renew: (id) => openRenew(id),
  lanMoi: (id) => openLanMoi(id),
  luuLanMoi: (id) => luuLanMoi(id),
  lenLich: (_, __, el) => doiLenLich(el),
  confirmRenew: (id) => confirmRenew(id),
  snooze: (id) => snooze(id),
  trial: (id) => openTrial(id),
  cancelTrial: (id) => confirmCancel(id),
  cancelItem: (id) => openCancel(id, false),
  xoaMuc: (id) => xoaMuc(id),
  ghimMuc: (id) => ghimMuc(id),
  dGio: () => doiGioXong(),
  confirmCancel: (id) => confirmCancel(id),
  edit: (id) => openEdit(id),
  tpl: (_, v) => useTpl(TEMPLATES[+v]),
  tplMau: (_, v) => useTpl(S.mau.find((m) => m.id === v)),
  xoaMau: (_, v) => delTpl(v),
  luuMau: () => saveTpl(),
  phi: (id) => openFee(id),
  bank: (_, v) => chonNganHang(v),
  mienPhi: (id) => confirmFree(id),
  set: (_, v, el) => { setDraft(el.dataset.k, v); if (v === "true" && (el.dataset.k === "more" || el.dataset.k === "tplMo")) hienVao(sheet.querySelector(el.dataset.k === "more" ? ".more-box" : ".tpl-box")); },
  saveForm: () => saveForm(),
  gioMo: () => { syncDraft(); moGio(draft.gio_nhac, (g) => { draft.gio_nhac = g; drawForm(); }); },
  nhacSom: (_, v) => { syncDraft(); if (draft.gio_nhac) draft.nhac_truoc_phut = +v; else draft.nhac_truoc = +v; drawForm(); },
  nhacTuy: () => nhacTuyChinh(),
  lap: (_, v) => chonLap(v),
  lapThu: (_, v) => doiThu(v),
  banhXong: () => banhXong(),
  banhHuy: () => dongBanh(),
  banhChon: (_, v, el) => { const c = el.parentElement; c.scrollTo({ top: +v * O_CAO, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); },
  flushNow: () => { const u = userHienTai(); opsCuaUid(u && u.id).forEach((o) => { if (o.state === "retry") o.state = "wait"; }); flush(); },
  logout: () => logout("local"),
  logoutAll: () => { if (confirm("Đăng xuất khỏi mọi máy (iPhone, máy tính…)? Các máy khác sẽ phải đăng nhập lại.")) logout("global"); },
  dxGui: (_, v) => guiRoiDangXuat(v),
  dxBo: (_, v) => { closeSheet(); logout(v, true); },
  matKhau: () => moMatKhau(),
  luuMatKhau: () => luuMatKhau(),
  backup: () => backup(),
  chonFileNhap: () => chonFileNhap(),
  xacNhanNhap: () => bamXacNhanNhap(),
  veCaiDat: () => { if (S.tab === "settings") closeSheet(); else veCaiDat(); },
  copyBiMat: () => {
    if (!tamBiMatCopy) return;
    if (navigator.clipboard) navigator.clipboard.writeText(tamBiMatCopy).then(() => toast("Đã sao chép"), () => toast("Không tự chép được, hãy chạm giữ để chép"));
  },
  pushOn: () => enablePush(),
  pushOff: () => disablePush(false),
  pushTest: () => { if (S.pushBusy) return; S.pushBusy = true; sayPush("Đang gửi…"); pushTest().finally(() => { S.pushBusy = false; sayPush(S.pushMsg); }); },
  lichGG: () => openLichGG(),
  moLaiLS: (id, v, el) => moLaiLS(id, el),
  perf: () => chamPerf(),
  perfXoa: () => { localStorage.removeItem("ch2_perf"); moBangPerf(); },
  perfChep: () => { const t = JSON.stringify(load("ch2_perf", [])); if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast("Đã sao chép số đo"), () => toast("Không chép được")); },
  xnMoLai: (id) => xnMoLai(id),
  icalThem: () => themIcalFeed(),
  icalDan: () => danUrlIcal(),
  icalNgayLe: () => themNgayLeVN(),
  icalXoa: (id) => xoaIcalFeed(id),
  icalSync: () => {
    // Bấm tay tối đa 1 lần / 30 giây (mỗi lần tải lại mọi link .ics của tài khoản).
    const conLai = ICAL_CACH_MS - (Date.now() - (Number(load("ch2_ical_luc", 0)) || 0));
    if (conLai > 0) { ICAL_UI.err = false; ICAL_UI.msg = `Vừa đồng bộ xong. Thử lại sau ${Math.ceil(conLai / 1000)} giây.`; return veLichGG(); }
    save("ch2_ical_luc", Date.now());
    ICAL_UI.busy = true; ICAL_UI.err = false; ICAL_UI.msg = "Đang yêu cầu đồng bộ…"; veLichGG(); dongBoLichNgay(false);
  },
  nhacSn: () => batTatNhacSn(),
  ptTao: () => sinhKhoaPhimTat(),
  ptXoa: () => huyKhoaPhimTat(),
  tgLienKet: () => lienKetTelegram(),
  tgHuy: () => huyLienKetTelegram(),
  tgTest: () => thuTelegram(),
  tgDaGui: () => { closeSheet(); refresh(true); },
  hidePush: () => { save("ch2_push_hide", true); render(); },
  tyGia: () => luuTyGia(),
  diemTin: () => { S.diemTin = !S.diemTin; saveCache(); enqueue({ action: "dat_cai_dat", params: { diem_tin_sang: S.diemTin }, preview: null, label: "Điểm tin sáng" }, 0);
    toast(S.diemTin ? "8:00 sẽ gửi một tin tóm tắt cả ngày" : "Đã tắt Điểm tin sáng"); render(); flush(); },
  bcTrial: () => { S.trialMo = !S.trialMo; render(); },
  ghim: (id) => openGhim(id),
  tick: (id, v) => tickGhim(id, v),
  xoaGhim: (id) => xoaGhim(id),
  ckX: (_, v) => { syncDraft(); const r = draft.ds[+v]; if (r) r.x = !r.x; drawForm(); },
  ckDel: (_, v) => { syncDraft(); draft.ds.splice(+v, 1); drawForm(); },
  ckAdd: () => { syncDraft(); draft.ds.push({ t: "", x: false }); drawForm(); const o = sheet.querySelectorAll('[data-f^="ds."]'); o[o.length - 1]?.focus(); },
};
// Danh sách việc: Enter ở một dòng thì thêm dòng mới bên dưới. Màn đăng nhập: Enter để gửi.
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing) {
    if (e.target.dataset && String(e.target.dataset.f || "").startsWith("ds.")) { e.preventDefault(); ACT.ckAdd(); return; }
    if (e.target.id === "authPass") { e.preventDefault(); thucHienDangNhapMatKhau(); return; }
    if (e.target.id === "authOtp") { e.preventDefault(); thucHienXacMinhOtp(); return; }
    if (e.target.id === "matKhau2") { e.preventDefault(); luuMatKhau(); return; }
    if (e.target.id === "datMk2") { e.preventDefault(); thucHienDatMatKhauDau(); return; }
    if (e.target.id === "authEmail") { e.preventDefault(); if (buocDangNhap() === "matkhau") $("#authPass")?.focus(); else thucHienGuiOtp(); return; }
  }
});
document.addEventListener("change", (e) => {
  if (e.target && e.target.id === "fileNhap") {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (f) xuLyFileNhap(f);
  }
});
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el || !ACT[el.dataset.act]) return;
  e.preventDefault();
  ACT[el.dataset.act](el.dataset.id, el.dataset.v, el);
});

function autoSync() {
  if (document.hidden || !daDangNhap() || !navigator.onLine) return;
  flush();
  const myOps = opsCuaUid(userHienTai() && userHienTai().id);
  if (!myOps.length && Date.now() - S.syncedAt > 15000) refresh(true);
  else if (xemLichSu()) loadHistory(false);
}
/* Bản mới của app: service worker tải ngầm rồi báo; bấm "Tải lại" để dùng ngay (không bấm thì lần mở sau). */
let kiemTraLuc = 0;
/* Hỏi bản mới = tải lại sw.js (vài KB, không qua bộ nhớ đệm HTTP). Có VERSION mới thì service worker mới
   tải trọn bộ file của bản đó rồi báo "ban-moi". Trình duyệt cũng tự hỏi mỗi lần mở app. */
function kiemTraBanMoi() {
  if (!navigator.serviceWorker || Date.now() - kiemTraLuc < 30 * 60000) return;
  kiemTraLuc = Date.now();
  navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {});
}
if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", (e) => {
  if (e.data && e.data.type === "OPEN_ITEM") { moMucTuThongBao(e.data.id); return; }
  if (e.data && e.data.type === "ban-moi" && !OPS.some((o) => o.state === "wait")) toast("Có bản mới của Canh Hạn", () => location.reload(), "Tải lại", 10000);
});
// Quay lại app (vd. sau khi ghi chi bằng Siri / Phím tắt): coi Lịch sử trong máy là cũ, tải lại khi đang xem Lịch sử / Báo cáo.
const ghiLucAn = () => { try { localStorage.setItem("ch2_an_luc", String(Date.now())); } catch { /* bỏ qua */ } };
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { ghiLucAn(); return; }
  // Mở lại khi app còn trong bộ nhớ (không tải lại trang): đo riêng, kiểu "lai".
  luuPerf(); PERF = taoPerf("lai");
  const p = PERF;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (!p.m.paint1) p.m.paint1 = Math.round(performance.now()); }));
  setTimeout(() => luuPerf(p), 8000);
  S.histStale = true; autoSync(); checkPush(); kiemTraBanMoi();
});
window.addEventListener("pagehide", ghiLucAn);
/*
 * Không có bộ đếm chạy ngầm (đỡ tốn pin): chỉ đồng bộ khi mở app, quay lại app, có mạng lại,
 * kéo xuống để làm mới hoặc bấm nút làm mới. Mỗi lần hỏi chỉ tốn vài chục byte nếu dữ liệu không đổi (data_version).
 */
/* Vuốt dòng việc kiểu iOS (Pointer Events: ngón tay, chuột, bút).
   Phải → trái lộ Hoãn / Sửa / Thêm (không bao giờ xóa); trái → phải lộ nền xanh, quá ngưỡng thì hoàn thành
   (qua xongNhanh: việc có tiền, Trial, phí thẻ… vẫn mở đúng hộp xác nhận). Chưa đủ ngưỡng thì bật về.
   Khóa hướng sau 8px: dọc thì nhường cho cuộn trang. Đã vuốt thì không mở chi tiết. */
let VUOT_NGANG = false;
(() => {
  const NGUONG = 0.33, NUT = 72, MO = NUT * 3;
  let g = null, dangMo = null, chanClick = 0;
  const hang = (t) => {
    const r = t.closest(".grow[data-id], .u-row");
    if (!r || r.classList.contains("saving") || r.classList.contains("thu") || r.closest(".sheet")) return null;
    const o = r.dataset.id ? r : r.querySelector("[data-act=open][data-id]");
    const id = o && o.dataset.id, it = id && findItem(id);
    return it && coXongNhanh(it) ? { r, id } : null;
  };
  const datX = (r, x, anim) => {
    r.style.transition = anim ? "transform .3s cubic-bezier(.25, 1.1, .4, 1.12)" : "none";
    r.style.transform = x ? `translateX(${x}px)` : "";
  };
  function taoNen(r, id) {
    const cha = r.parentElement, n = document.createElement("div");
    cha.classList.add("sw-cha");
    n.className = "sw-nen";
    n.innerHTML = `<div class="sw-xong">${svgI("check")}<span>Xong</span></div><div class="sw-nut">`
      + `<button class="sw-hoan" data-act="snooze" data-id="${esc(id)}">${svgI("clock")}<span>Hoãn</span></button>`
      + `<button class="sw-sua" data-act="edit" data-id="${esc(id)}">${svgI("edit")}<span>Sửa</span></button>`
      + `<button class="sw-them" data-act="open" data-id="${esc(id)}">${svgI("more")}<span>Thêm</span></button></div>`;
    n.style.top = r.offsetTop + "px";
    n.style.height = r.offsetHeight + "px";
    cha.appendChild(n);
    return n;
  }
  const thaVe = (s) => {
    datX(s.r, 0, true);
    setTimeout(() => { if (dangMo === s) return; s.n.remove(); s.r.classList.remove("keo"); s.r.style.transition = ""; }, 320);
  };
  const dong = () => { const s = dangMo; dangMo = null; if (s && s.r.isConnected) thaVe(s); else if (s) s.n.remove(); };
  addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    if (dangMo && !dangMo.r.isConnected) dangMo = null; // trang vừa vẽ lại: dòng đang mở đã mất
    if (dangMo) {
      if (dangMo.n.contains(e.target)) return; // bấm Hoãn / Sửa / Thêm
      dong(); chanClick = Date.now(); return; // chạm chỗ khác: chỉ đóng, như iOS
    }
    if (e.target.closest("input, select, textarea, a")) return;
    const h = hang(e.target);
    if (h) g = { ...h, x0: e.clientX, y0: e.clientY, dx: 0, khoa: false, n: null, w: h.r.offsetWidth, pid: e.pointerId };
  }, { passive: true });
  addEventListener("pointermove", (e) => {
    if (!g || e.pointerId !== g.pid) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.khoa) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) >= Math.abs(dx) || !g.r.isConnected) { g = null; return; } // cuộn dọc: bỏ
      g.khoa = true; VUOT_NGANG = true;
      g.n = taoNen(g.r, g.id);
      g.r.classList.add("keo");
      try { g.r.setPointerCapture(g.pid); } catch { /* trình duyệt cũ */ }
    }
    let x = dx;
    if (x < -MO) x = -MO + (x + MO) * 0.25; // quá cụm nút: kéo nặng dần
    g.dx = x;
    g.n.classList.toggle("phai", x > 0);
    g.n.classList.toggle("qua", x > g.w * NGUONG);
    datX(g.r, x, false);
  }, { passive: true });
  const tha = (e) => {
    if (!g || e.pointerId !== g.pid) return;
    const s = g; g = null; VUOT_NGANG = false;
    if (!s.khoa) return;
    chanClick = Date.now();
    if (e.type === "pointercancel" || !s.r.isConnected) return thaVe(s);
    if (s.dx > s.w * NGUONG) {
      const it = findItem(s.id);
      if (it && !canHoiXong(it) && !DANG_XONG.has(s.id)) {
        // Việc thường: trượt hẳn ra rồi thu gọn, ghi thao tác (Hoàn tác 5 giây).
        datX(s.r, s.w, true);
        setTimeout(() => { s.n.remove(); xongNhanh(s.id, s.r, true); }, 200);
      } else { thaVe(s); xongNhanh(s.id); } // cần xác nhận: bật về và mở hộp như bấm nút
    } else if (s.dx < -MO / 2) { datX(s.r, -MO, true); dangMo = s; }
    else thaVe(s);
  };
  addEventListener("pointerup", tha);
  addEventListener("pointercancel", tha);
  // Sau khi vuốt / chạm để đóng: chặn cú click kèm theo (không mở chi tiết, không bấm nút ✓).
  addEventListener("click", (e) => {
    if (dangMo && dangMo.n.contains(e.target)) { const s = dangMo; dangMo = null; setTimeout(() => s.n.isConnected && (s.n.remove(), datX(s.r, 0, false), s.r.classList.remove("keo")), 0); return; }
    if (Date.now() - chanClick < 450) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  addEventListener("scroll", () => { if (dangMo) dong(); }, { passive: true });
})();
/* Kéo xuống ở đầu trang để làm mới (chỉ animate transform/opacity). */
(() => {
  let y0 = null, dy = 0;
  const ptr = document.getElementById("ptr"), NGUONG = 70;
  const dat = (y) => { ptr.style.transform = `translate(-50%, ${Math.min(y, 90) - 48}px) rotate(${y * 3}deg)`; ptr.style.opacity = Math.min(1, y / NGUONG); };
  addEventListener("touchstart", (e) => {
    y0 = daDangNhap() && scrollY <= 0 && !sheet.classList.contains("on") && e.touches.length === 1 ? e.touches[0].clientY : null; dy = 0;
  }, { passive: true });
  addEventListener("touchmove", (e) => {
    if (y0 == null) return;
    if (VUOT_NGANG) { y0 = null; dy = 0; ptr.style.opacity = 0; return; } // đang vuốt ngang một dòng việc
    dy = (e.touches[0].clientY - y0) * 0.5;
    if (dy <= 0 || scrollY > 0) { dy = 0; ptr.style.opacity = 0; return; }
    e.preventDefault(); // chỉ chặn cuộn khi đang kéo ở đầu trang
    ptr.classList.remove("quay");
    dat(dy);
  }, { passive: false });
  addEventListener("touchend", () => {
    if (y0 == null) return;
    y0 = null;
    if (dy >= NGUONG) { ptr.classList.add("quay"); ptr.style.transform = "translate(-50%, 22px)"; ptr.style.opacity = 1; lamMoi(); }
    else { ptr.style.opacity = 0; ptr.style.transform = "translate(-50%, -48px)"; }
    dy = 0;
  }, { passive: true });
})();
/* Giao diện: "light" | "dark" | "system" (theo cài đặt iPhone, mặc định), lưu trên máy này. */
const laToi = () => document.documentElement.dataset.theme === "dark";
const heToi = matchMedia("(prefers-color-scheme: dark)");
function cheDoTheme() { try { const m = localStorage.getItem("ch2_theme"); return m === "light" || m === "dark" ? m : "system"; } catch { return "system"; } }
function datTheme(cheDo) {
  try { localStorage.setItem("ch2_theme", cheDo); } catch { /* chế độ riêng tư */ }
  apDungTheme();
}
// Đang theo hệ thống: iPhone đổi sáng/tối (tự động theo giờ) thì app đổi theo ngay.
const theoHeThong = () => { if (cheDoTheme() === "system" && heToi.matches !== laToi()) apDungTheme(); };
heToi.addEventListener("change", theoHeThong);
// iOS có thể đổi sáng/tối lúc app đang nằm nền mà không báo sự kiện: kiểm lại mỗi khi app hiện lên.
document.addEventListener("visibilitychange", () => { if (!document.hidden) theoHeThong(); });
window.addEventListener("pageshow", theoHeThong);
function apDungTheme() {
  const m = cheDoTheme(), toi = m === "dark" || (m === "system" && heToi.matches);
  if (toi) document.documentElement.dataset.theme = "dark"; else delete document.documentElement.dataset.theme;
  // Safari chỉ đọc lại màu thanh trạng thái khi thẻ meta được thay mới.
  const cu = $("#mauThanh"), moi = cu.cloneNode();
  moi.content = toi ? "#0F0F0E" : "#F7F6F1";
  cu.replaceWith(moi);
  document.documentElement.style.colorScheme = toi ? "dark" : "light";
  // Vẽ lại cả trang (kể cả đầu trang dính trên cùng có lớp mờ) để màu đổi ngay, không chờ thao tác khác.
  lastHTML = "";
  render();
  document.querySelectorAll("header, .dock").forEach((h) => {
    const an = h.classList.contains("dock") && !(daDangNhap() && !canDatMatKhau());
    h.style.display = "none"; void h.offsetHeight; h.style.display = an ? "none" : "";
  });
}
/* Làm mới bằng tay (kéo xuống / nút ↻): tải lại danh sách và Lịch sử, gửi các thao tác đang chờ. */
async function lamMoi() {
  if (!daDangNhap()) return;
  flush();
  S.histStale = true;
  await refresh(true);
  if (xemLichSu()) await loadHistory(false);
  const ptr = document.getElementById("ptr");
  ptr.classList.remove("quay"); ptr.style.opacity = 0; ptr.style.transform = "translate(-50%, -48px)";
}
window.addEventListener("online", () => { S.err = ""; render(); if (daDangNhap()) { refresh(true); flush(); } });
window.addEventListener("offline", () => { if (daDangNhap()) { S.err = "Mất mạng · đang xem dữ liệu đã lưu, thao tác sẽ tự gửi khi có mạng"; render(); } });

/* Chốt lệch bản: index.html và cả 5 file JS phải cùng một bản (data-ban = dấu bản mỗi file = VERSION của sw.js).
   Lệch (vd. trang cũ trong bộ nhớ đệm nhưng file JS mới tải từ mạng) thì tải lại trang một lần rồi dừng, không chạy app nửa cũ nửa mới. */
{
  const ban = document.documentElement.dataset.ban || "", ds = globalThis.CH_BAN || [];
  const lech = ds.length !== 5 || ds.some((b) => b !== ban);
  let daTai = "";
  try { daTai = sessionStorage.getItem("ch2_lech_ban") || ""; } catch { /* chế độ riêng tư */ }
  if (lech && daTai !== ban) {
    try { sessionStorage.setItem("ch2_lech_ban", ban); } catch { /* bỏ qua */ }
    location.reload();
    throw new Error("Lệch bản giữa trang và file JS: đang tải lại");
  }
  PERF.lechBan = lech; // đã tải lại một lần mà vẫn lệch: chạy tiếp (còn hơn trang trắng), ghi vào số đo
}
if ("serviceWorker" in navigator && isSecureContext) navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});

perfMoc("js");
PERF.coCache = S.items.length;
PERF.cacheTuoi = S.syncedAt ? Math.round((Date.now() - S.syncedAt) / 60000) : null; // phút
render();
perfMoc("ve1");
requestAnimationFrame(() => requestAnimationFrame(() => perfMoc("paint1")));
setTimeout(() => luuPerf(), 20000); // không có mạng / chưa đăng nhập: vẫn ghi số đo
if (daDangNhap()) { refresh(true); flush(); checkPush(); }
