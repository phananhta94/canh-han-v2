"use strict";
/* Thêm / sửa, sao lưu, nhập dữ liệu, lịch iCal, phím tắt, Telegram, đăng xuất. Thứ tự nạp: nen.js → giao-dien.js → thao-tac.js → nhap-lieu.js → khoi-dong.js (dùng chung phạm vi toàn cục). */
(globalThis.CH_BAN = globalThis.CH_BAN || []).push("canh-han-v2-7"); // dấu bản: phải trùng data-ban của index.html và VERSION của sw.js
/* ================= Thêm / sửa ================= */
/* LOI-NHANH-BAT-DAU
 * Gõ nhanh tiếng Việt, có dấu hoặc không: "Đóng tiền nhà 5tr ngày 5 mỗi tháng", "hop 9h30 thu 6", "gio ong 10/3 al", "ram 45k".
 * Trả { ten, han, gio, chi_phi, tien_te, am, ngay_am, chu_ky, don_vi, lap_thu, hieu }. Hàm thuần (không DOM), now là Date.
 */
function phanTichNhanh(txt, now) {
  const p2 = (n) => String(n).padStart(2, "0");
  const isoN = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const goc = String(txt || "").normalize("NFC");
  // Bỏ dấu từng ký tự, giữ nguyên độ dài để vị trí khớp chuỗi gốc.
  const b = [...goc].map((c) => {
    if (c === "đ" || c === "Đ") return "d";
    const x = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    return x.length === c.length ? x : c.toLowerCase().length === c.length ? c.toLowerCase() : c;
  }).join("");
  const dung = new Array(b.length).fill(false);
  const W = "(?<![a-z0-9])", E = "(?![a-z0-9])";
  // kiem(đoạn gốc có dấu, vị trí): loại từ trùng khi bỏ dấu (khăn ≠ khẩn, RAM ≠ rằm, chị Mai ≠ mai, mừng ≠ mùng, độ ≠ đô).
  const tim = (src, kiem) => {
    const re = new RegExp(src, "g");
    let m;
    while ((m = re.exec(b))) {
      if (!m[0]) { re.lastIndex++; continue; }
      if (dung.slice(m.index, m.index + m[0].length).some(Boolean)) continue;
      if (kiem && !kiem(goc.slice(m.index, m.index + m[0].length), m.index)) continue;
      for (let i = m.index; i < m.index + m[0].length; i++) dung[i] = true;
      return m;
    }
    return null;
  };
  const thuong = (x) => x.toLowerCase();
  const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const cong = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const r = { ten: "", han: "", gio: "", chi_phi: "", tien_te: "", am: false, ngay_am: "", chu_ky: 0, don_vi: "", lap_thu: "", khan_cap: false, hieu: [] };
  const so = (x) => parseFloat(String(x).replace(",", "."));
  const vnd = (n) => Math.round(n).toLocaleString("vi-VN") + "đ";
  const THU = { 2: 1, hai: 1, 3: 2, ba: 2, 4: 3, tu: 3, 5: 4, nam: 4, 6: 5, sau: 5, 7: 6, bay: 6, cn: 0, "chu nhat": 0 };
  const THU_RE = "thu\\s*([2-7]|hai|ba|tu|nam|sau|bay)|(chu nhat|cn)"; // bắt buộc có "thứ": "ngày 5" không phải thứ 5
  const THANG = { gieng: 1, gieng: 1, chap: 12, mot: 1 };
  const thangAm = (x) => (THANG[x] || +x);
  const WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

  // 1. Tiền: 45k, 1,5tr, 1tr5, 2 củ, 20 usd, $20, 50.000đ
  let m = tim(W + "(\\d+(?:[.,]\\d+)?)\\s*(k|nghin|ngan|tr|trieu|cu)(\\d)?" + E);
  if (m) { r.chi_phi = Math.round((m[3] ? so(m[1] + "." + m[3]) : so(m[1])) * (/^(k|nghin|ngan)$/.test(m[2]) ? 1e3 : 1e6)); r.hieu.push(vnd(r.chi_phi)); }
  else if ((m = tim(W + "(?:\\$\\s*(\\d+(?:[.,]\\d+)?)|(\\d+(?:[.,]\\d+)?)\\s*(?:usd|do|\\$))" + E, (o) => !/độ/i.test(o)))) { r.chi_phi = so(m[1] || m[2]); r.tien_te = "USD"; r.hieu.push(r.chi_phi + " USD"); }
  else if ((m = tim(W + "(\\d{1,3}(?:[.,]\\d{3})+|\\d+)\\s*(?:d|vnd|dong)" + E))) { r.chi_phi = +m[1].replace(/[.,]/g, ""); r.hieu.push(vnd(r.chi_phi)); }
  else if ((m = tim(W + "(\\d{1,3}(?:\\.\\d{3})+)" + E))) { r.chi_phi = +m[1].replace(/\./g, ""); r.hieu.push(vnd(r.chi_phi)); }

  // 2. Lặp: mỗi tháng, hàng năm, mỗi 2 tuần, mỗi thứ 2 và thứ 5
  if ((m = tim(W + "moi\\s+(?:" + THU_RE + ")(?:\\s*(?:,|va|&)\\s*(?:" + THU_RE + "))*" + E))) {
    const ds = [...m[0].matchAll(/(?:thu\s*)?([2-7]|hai|ba|tu|nam|sau|bay)|(chu nhat|cn)/g)].map((x) => THU[x[1] || x[2]]).filter((x) => x !== undefined);
    r.lap_thu = [...new Set(ds)].sort().join(","); r.chu_ky = 1; r.don_vi = "tuan";
    r.hieu.push("Mỗi " + r.lap_thu.split(",").map((x) => WD[x]).join(", "));
  } else if ((m = tim(W + "(?:moi|hang)\\s+(\\d{1,2})\\s+(ngay|tuan|thang|nam)" + E))) { r.chu_ky = +m[1]; r.don_vi = m[2]; }
  else if ((m = tim(W + "(?:moi|hang)\\s+(ngay|tuan|thang|nam)" + E))) { r.chu_ky = 1; r.don_vi = m[1]; }
  const UN = { ngay: "ngày", tuan: "tuần", thang: "tháng", nam: "năm" };
  if (r.chu_ky && !r.lap_thu) r.hieu.push(`Mỗi ${r.chu_ky > 1 ? r.chu_ky + " " : ""}${UN[r.don_vi]}`);

  // 3. Âm lịch: 15/8 âm (al), rằm tháng giêng, mùng 1, rằm
  const am = (ngay, thang) => {
    r.am = true; r.ngay_am = `${ngay}/${thang || 1}`;
    if (!r.chu_ky) { r.chu_ky = 1; r.don_vi = thang ? "nam" : "thang"; r.hieu.push(thang ? "Mỗi năm" : "Mỗi tháng"); }
    r.hieu.push(`${ngay === 15 ? "Rằm" : ngay <= 10 ? "Mùng " + ngay : "Ngày " + ngay}${thang ? " tháng " + thang : ""} (Âm)`);
  };
  const T_AM = "(\\d{1,2}|gieng|chap)";
  if ((m = tim(W + "(\\d{1,2})\\s*[/-]\\s*(\\d{1,2})\\s*(?:am lich|am|al)" + E)) && +m[1] >= 1 && +m[1] <= 30 && +m[2] >= 1 && +m[2] <= 12) am(+m[1], +m[2]);
  else if ((m = tim(W + "(ram|mung\\s*(\\d{1,2}))(?:\\s+thang\\s+" + T_AM + ")?(?:\\s+(?:am lich|am|al))?" + E,
    (o) => /^(rằm|ram|mùng|mung)/.test(thuong(o)) && !/^RAM/.test(o)))) {
    const ngay = m[1] === "ram" ? 15 : +m[2], th = m[3] ? thangAm(m[3]) : 0;
    if (ngay >= 1 && ngay <= 30 && th <= 12) am(ngay, th);
  }

  // 4. Giờ: 9h, 9h30, 14:30, 9 giờ tối, 7g sáng
  if ((m = tim(W + "(\\d{1,2})\\s*(?:h|g|gio|:)\\s*(\\d{1,2})?(?:\\s*(?:p|phut))?(?:\\s*(sang|trua|chieu|toi|dem))?" + E))) {
    let h = +m[1]; const mi = +(m[2] || 0), buoi = m[3];
    if ((buoi === "chieu" || buoi === "toi") && h < 12) h += 12;
    if (buoi === "trua" && h < 11) h += 12;
    if (buoi === "dem" && h === 12) h = 0;
    if (h < 24 && mi < 60) { r.gio = `${p2(h)}:${p2(mi)}`; r.hieu.push(r.gio); }
  }

  // 5. Ngày (Dương): 12/6, 12/6/2027, hôm nay, mai, ngày kia, thứ 6 (tuần sau), ngày 5, 3 ngày nữa, tuần sau, tháng sau
  let d = null;
  if (!r.am) {
    if ((m = tim(W + "(\\d{1,2})\\s*/\\s*(\\d{1,2})(?:\\s*/\\s*(\\d{2,4}))?" + E))) {
      const ng = +m[1], th = +m[2], y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : t0.getFullYear();
      let c = new Date(y, th - 1, ng);
      if (c.getMonth() === th - 1 && c.getDate() === ng) { if (!m[3] && c < t0) c = new Date(y + 1, th - 1, ng); d = c; }
    } else if ((m = tim(W + "(?:hom nay|hnay)" + E))) d = t0;
    else if ((m = tim(W + "(?:ngay kia|ngay mot)" + E))) d = cong(t0, 2);
    else if ((m = tim(W + "(?:ngay mai|mai)" + E, (o, i) => /^ngày|^ngay/i.test(o) || o === "mai" || (o === "Mai" && !goc.slice(0, i).trim())))) d = cong(t0, 1);
    else if ((m = tim(W + "(?:(\\d{1,3})\\s*ngay\\s*nua|sau\\s*(\\d{1,3})\\s*ngay)" + E))) d = cong(t0, +(m[1] || m[2]));
    else if ((m = tim(W + "(?:" + THU_RE + ")(\\s+tuan\\s+(?:sau|toi))?" + E)) && /thu|chu nhat|cn/.test(m[0])) {
      const thu = THU[m[1] || m[2]];
      if (m[3]) { const dt = cong(t0, 7 - ((t0.getDay() + 6) % 7)); d = cong(dt, (thu + 6) % 7); }
      else d = cong(t0, ((thu - t0.getDay() + 7) % 7) || 7);
    } else if ((m = tim(W + "ngay\\s+(\\d{1,2})" + E)) && +m[1] >= 1 && +m[1] <= 31) {
      const ng = +m[1], cuoi = (y, th) => new Date(y, th + 1, 0).getDate();
      let c = new Date(t0.getFullYear(), t0.getMonth(), Math.min(ng, cuoi(t0.getFullYear(), t0.getMonth())));
      if (c < t0) c = new Date(t0.getFullYear(), t0.getMonth() + 1, Math.min(ng, cuoi(t0.getFullYear(), t0.getMonth() + 1)));
      d = c;
    } else if ((m = tim(W + "tuan\\s+(?:sau|toi)" + E))) d = cong(t0, 7);
    else if ((m = tim(W + "thang\\s+(?:sau|toi)" + E))) { const c = new Date(t0.getFullYear(), t0.getMonth() + 1, 1); c.setDate(Math.min(t0.getDate(), new Date(c.getFullYear(), c.getMonth() + 1, 0).getDate())); d = c; }
  }
  if (d) { r.han = isoN(d); r.hieu.unshift(`${WD[d.getDay()]}, ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`); }

  if (tim(W + "khan(?:\\s+cap)?" + E, (o) => /^(khẩn|khan)(\s+(cấp|cap))?$/.test(thuong(o)))) { r.khan_cap = true; r.hieu.push("Khẩn cấp"); }

  // 6. Tên: phần còn lại, bỏ từ nối thừa ở hai đầu.
  const conLai = [...b].map((_, i) => (dung[i] ? " " : goc[i])).join("");
  const words = conLai.split(/\s+/).filter(Boolean);
  const bo = (w) => /^(luc|vao|ngay|la|tu|va|trong|,|-|–|\.)$/.test(w.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase());
  while (words.length && bo(words[words.length - 1])) words.pop();
  while (words.length && bo(words[0])) words.shift();
  const ten = words.join(" ").replace(/\s+([,.])/g, "$1").replace(/[,\-–]\s*$/, "").trim();
  r.ten = ten ? ten[0].toUpperCase() + ten.slice(1) : "";
  return r;
}
/* LOI-NHANH-HET */
/* Gõ nhanh xong (Enter / rời ô): điền các ô của form, giữ những gì đã điền mà câu không nói tới. */
function apNhanh(v) {
  syncDraft();
  const r = phanTichNhanh(v, new Date()), d = draft;
  d.nhanh = v; d.hieu = r.hieu;
  if (r.ten) d.ten = r.ten;
  if (r.gio) d.gio_nhac = r.gio;
  if (r.khan_cap) { d.khan_cap = true; d.loai_muc = "nhac"; }
  if (r.chi_phi !== "") { d.chi_phi = r.chi_phi; d.tien_te = r.tien_te; }
  if (r.am) Object.assign(d, { am: true, kieu: "lich", ngay_am: r.ngay_am, chu_ky: r.chu_ky, don_vi: r.don_vi, lap_thu: "", lapTuy: false });
  else {
    if (r.han) d.han = r.han;
    if (r.chu_ky) Object.assign(d, { chu_ky: r.chu_ky, don_vi: r.don_vi, kieu: "lich", lap_thu: r.lap_thu, lap_cuoi_thang: false, lapTuy: r.chu_ky > 1 || !!r.lap_thu });
  }
  drawForm();
}
/* ---------- Bánh xe chọn (kiểu iOS): giờ, nhắc sớm tùy chỉnh, lặp tùy chỉnh ---------- */
const O_CAO = 40;
let BANH = null;
function moBanh(tieuDe, cots, xong) {
  BANH = { cots, xong };
  const el = $("#banh");
  el.innerHTML = `<div class="banh-bg" data-act="banhHuy"></div><div class="banh" role="dialog" aria-label="${esc(tieuDe)}">
    <div class="banh-top"><button data-act="banhHuy">Hủy</button><b>${esc(tieuDe)}</b><button data-act="banhXong">Xong</button></div>
    <div class="banh-cot">${cots.map((c, ci) => `<div class="cot" data-c="${ci}"><div class="dem"></div>${c.ds.map(([, t], i) => `<div class="o" data-act="banhChon" data-c="${ci}" data-v="${i}">${esc(t)}</div>`).join("")}<div class="dem"></div></div>`).join("")}</div></div>`;
  el.classList.add("on");
  el.querySelectorAll(".cot").forEach((c, ci) => { c.scrollTop = Math.max(0, cots[ci].chon) * O_CAO; });
}
/* Giá trị đang chọn đọc từ vị trí cuộn lúc bấm Xong (không chờ sự kiện cuộn xong). */
function banhXong() {
  if (!BANH) return;
  const v = [...$("#banh").querySelectorAll(".cot")].map((c, ci) => {
    const ds = BANH.cots[ci].ds;
    return ds[Math.min(ds.length - 1, Math.max(0, Math.round(c.scrollTop / O_CAO)))][0];
  });
  const f = BANH.xong;
  dongBanh();
  f(v);
}
function dongBanh() { BANH = null; $("#banh").classList.remove("on"); $("#banh").innerHTML = ""; }
const dsSo = (a, b, f = (x) => String(x)) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, f(a + i)]);
function moGio(hienTai, xong) {
  const [h, m] = (chuanGio(hienTai) || "09:00").split(":").map(Number);
  moBanh("Giờ", [{ ds: dsSo(0, 23, pad), chon: h }, { ds: dsSo(0, 59, pad), chon: m }], ([hh, mm]) => xong(`${pad(hh)}:${pad(mm)}`));
}
const PHUT_DV = { phut: 1, gio: 60, ngay: 1440, tuan: 10080, thang: 43200 };
const NGAY_DV = { ngay: 1, tuan: 7, thang: 30 };
const TEN_DV = { phut: "phút", gio: "giờ", ngay: "ngày", tuan: "tuần", thang: "tháng", nam: "năm" };
/* NHAC-BAT-DAU – lịch nhắc của một mục, cùng luật với Code.gs (nhacTruoc_, canNhac_, boQuaSang_, phutTruoc_).
   Thứ tự ưu tiên: Mốc nhắc (VD 7,1,0) → Lời nhắc sớm / Cảnh báo đã chọn → mặc định theo loại (dùng thử 2 ngày,
   tự trừ tiền 3 ngày, gói / tài chính / ngày kỷ niệm 1 ngày, còn lại đúng ngày). Việc có giờ: chỉ nhắc đúng giờ (trừ số phút
   báo trước); Mốc nhắc trước ngày hẹn thì thêm tin 8:00 các ngày đó. */
const PHUT_NHAC_MAX = 525600;
function phutTruocApp(it) {
  const p = Number(it.nhac_truoc_phut) || 0;
  if (p > 0 || !it.gio_nhac) return Math.min(p, PHUT_NHAC_MAX);
  const n = it.nhac_truoc !== "" && it.nhac_truoc !== undefined && it.nhac_truoc !== null ? Number(it.nhac_truoc) || 0 : 0;
  return Math.min(n * 1440, PHUT_NHAC_MAX);
}
/* Các số ngày-còn-lại (≥ 0) mà tin 8:00 nhắc mục này. it.ky_niem: ngày kỷ niệm (sinh nhật, giỗ). */
function ngayNhacSang(it) {
  const moc = String(it.moc_nhac || "").split(",").filter((x) => x !== "").map(Number);
  let ds = [];
  if (moc.length) ds = moc.filter((n) => n >= 0);
  else {
    const raw = it.nhac_truoc;
    const N = raw !== "" && raw !== undefined && raw !== null ? Number(raw) || 0 : it.trial ? 2 : it.kieu_tru === "tu_dong" ? 3 : it.nhom === "sub" || it.nhom === "tc" || it.ky_niem ? 1 : 0;
    for (let n = N; n >= 0; n--) ds.push(n);
  }
  if (it.gio_nhac) ds = ds.filter((n) => n > 0 && moc.includes(n));
  return [...new Set(ds)].sort((a, b) => b - a);
}
/* NHAC-HET */
/* "Sẽ nhắc: 13:30 ngày 10/12 (nhắc lại 20:00 nếu chưa xong)". su: loại mục ("nhac" Lời nhắc, "su_kien", "han"…). */
function seNhacTxt(it, su) {
  const han = parseD(it.han);
  if (!han || su === "ghi") return "";
  const t0 = today(), dmT = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  const kn = it.ky_niem ?? kyNiem({ ...it, loai_lich: it.am ? "am" : it.loai_lich });
  const sang = ngayNhacSang({ ...it, ky_niem: kn }).map((n) => addDays(han, -n)).filter((d) => d >= t0);
  const phan = [];
  if (it.gio_nhac) {
    const [h, m] = it.gio_nhac.split(":").map(Number), luc = new Date(han.getFullYear(), han.getMonth(), han.getDate(), h, m - phutTruocApp(it));
    if (sang.length) phan.push(`08:00 ngày ${sang.map(dmT).join(", ")}`);
    if (luc >= new Date(t0.getTime() - 15 * 60000) || diffDays(han) >= 0) phan.push(`${pad(luc.getHours())}:${pad(luc.getMinutes())} ngày ${dmT(luc)}`);
  } else if (sang.length) {
    const ds = sang.map(dmT);
    phan.push(ds.length === 1 ? `08:00 ngày ${ds[0]}` : ds.length === 2 ? `08:00 ngày ${ds[0]} và ${ds[1]}` : it.moc_nhac ? `08:00 ngày ${ds.slice(0, -1).join(", ")} và ${ds[ds.length - 1]}` : `08:00 mỗi ngày từ ${ds[0]} đến ${ds[ds.length - 1]}`);
  }
  if (diffDays(han) < 0 && su !== "su_kien" && !kn) return "Quá hạn: nhắc lúc 08:00 mỗi sáng tới khi xong" + (it.khan_cap && su === "nhac" ? ", Khẩn cấp nhắc lại mỗi 2 giờ" : "");
  if (!phan.length) return "";
  const lai = su === "su_kien" || kn ? "" : it.khan_cap && su === "nhac" ? " (nhắc lại mỗi 2 giờ, 8:00–21:00, tới khi xong)"
    : it.gio_nhac && it.gio_nhac >= "20:00" ? "" : " (nhắc lại 20:00 nếu chưa xong)";
  return "Sẽ nhắc: " + phan.join(" và ") + lai;
}
/* 90 → "1 giờ 30 phút", 2940 → "2 ngày 1 giờ" (giống phutTxt của máy gửi thông báo). */
function phutTxt(n) {
  n = Math.round(Number(n) || 0);
  if (n <= 0) return "";
  const ng = Math.floor(n / 1440), g = Math.floor((n % 1440) / 60), p = n % 60;
  return [ng && `${ng} ngày`, g && `${g} giờ`, p && `${p} phút`].filter(Boolean).join(" ");
}
const ngayTxt = (n) => (!n ? "" : n % 30 === 0 ? `${n / 30} tháng` : n % 7 === 0 ? `${n / 7} tuần` : `${n} ngày`);
/* Nhắc sớm đang đặt: có giờ hẹn thì tính bằng phút, cả ngày thì tính bằng ngày. */
function nhacSomVal(d) {
  if (d.gio_nhac) return phutTruocApp(d);
  return String(d.nhac_truoc ?? "") === "" ? nhacMacDinh(d) : Number(d.nhac_truoc) || 0;
}
function nhacTuyChinh() {
  syncDraft();
  const d = draft, coGio = !!d.gio_nhac, dv = coGio ? ["phut", "gio", "ngay", "tuan", "thang"] : ["ngay", "tuan", "thang"];
  moBanh("Nhắc sớm", [{ ds: dsSo(1, 200), chon: 0 }, { ds: dv.map((k) => [k, TEN_DV[k]]), chon: coGio ? 1 : 0 }], ([n, u]) => {
    if (coGio) d.nhac_truoc_phut = Math.min(PHUT_NHAC_MAX, n * PHUT_DV[u]);
    else d.nhac_truoc = Math.min(3650, n * NGAY_DV[u]);
    drawForm();
  });
}
/* Lặp lại: Không, Mỗi ngày/tuần/tháng/năm, Tùy chỉnh (mỗi n đơn vị, thứ trong tuần, ngày cuối tháng). */
const lapCua = (d) => (d.lapTuy || Number(d.chu_ky) > 1 || dsThu(d.lap_thu).length || (d.lap_cuoi_thang && d.don_vi === "thang") ? "tuy" : !(Number(d.chu_ky) > 0) ? "khong" : d.don_vi);
const lapTxt = (d) => `Mỗi ${Number(d.chu_ky) > 1 ? d.chu_ky + " " : ""}${TEN_DV[d.don_vi] || "tháng"}`;
function chonLap(v) {
  syncDraft();
  const d = draft;
  if (v === "tuy") {
    if (!(Number(d.chu_ky) > 0)) { d.chu_ky = 2; d.don_vi = "tuan"; }
    datLapTuy(Number(d.chu_ky), d.don_vi);
    d.mo = "lap";
    return drawForm();
  }
  Object.assign(d, { lapTuy: false, lap_thu: "", lap_cuoi_thang: false });
  if (d.mo === "lap") d.mo = null;
  if (v === "khong") d.chu_ky = 0;
  else { d.chu_ky = 1; d.don_vi = v; }
  drawForm();
}
function doiThu(n) {
  syncDraft();
  const ds = dsThu(draft.lap_thu), i = ds.indexOf(+n);
  if (i >= 0 && ds.length > 1) ds.splice(i, 1); else if (i < 0) ds.push(+n);
  draft.lap_thu = ds.sort().join(",");
  drawForm();
}
/* Ngày Âm → ngày Dương gần nhất từ hôm nay (hằng tháng / hằng năm). Ngày 30 ở tháng thiếu → 29 (lunarToSolar tự lùi). */
function amSangDuongToi(s, donVi) {
  const na = docNgayAm(s);
  if (!na) return null;
  const t = today(), L = solarToLunar(t.getDate(), t.getMonth() + 1, t.getFullYear());
  for (let k = 0; k < 26; k++) {
    let y = L.nam, th = na.thang, nhuan = na.nhuan;
    if (donVi === "thang") { const x = L.thang - 1 + k; y = L.nam + Math.floor(x / 12); th = (x % 12) + 1; nhuan = false; }
    else { if (k > 2) break; y = L.nam + k; }
    let d = lunarToSolar(na.ngay, th, y, nhuan);
    if (!d && nhuan) d = lunarToSolar(na.ngay, th, y, false);
    if (d && d >= t) return d;
  }
  return null;
}
/* Mẫu có sẵn, chia nhóm (g). Mẫu dịch vụ là dùng thử; trong form đổi được sang "Trả tiền định kỳ". */
const TPL_NHOM = [["pho_bien", "Phổ biến"], ["the", "Thẻ tín dụng"], ["ai", "AI"], ["tk", "Thiết kế · Video"], ["gt", "Giải trí"], ["lt", "Lưu trữ"], ["cua_toi", "Của tôi"]];
const dv = (g, ten, bieu_tuong, link_huy, so_ngay_thu = 7) => ({ g, ten, bieu_tuong, nhom: "sub", trial: true, so_ngay_thu, link_huy, chi_phi: "", hang_muc: "Gói định kỳ",
  nhan_phu: { ai: "ai", tk: "cong_viec", gt: "giai_tri", lt: "luu_tru" }[g] || "" });
const TEMPLATES = [
  { g: "pho_bien", ten: "Thay nhớt xe máy", bieu_tuong: "🛵", nhom: "bd", kieu: "xong", chu_ky: 3, don_vi: "thang", chi_phi: 180000 },
  { g: "pho_bien", ten: "Vệ sinh máy lạnh", bieu_tuong: "❄️", nhom: "bd", kieu: "xong", chu_ky: 6, don_vi: "thang", chi_phi: 300000 },
  { g: "pho_bien", ten: "Thay lõi lọc RO", bieu_tuong: "💧", nhom: "bd", kieu: "xong", chu_ky: 6, don_vi: "thang", chi_phi: 450000 },
  { g: "pho_bien", ten: "", label: "Gói hằng tháng", bieu_tuong: "💳", nhom: "sub", kieu: "lich", chu_ky: 1, don_vi: "thang", chi_phi: 0 },
  { g: "pho_bien", ten: "", label: "Gói hằng năm", bieu_tuong: "🌐", nhom: "sub", kieu: "lich", chu_ky: 1, don_vi: "nam", chi_phi: 0 },
  { g: "pho_bien", ten: "", label: "Dùng thử", bieu_tuong: "🧪", nhom: "sub", trial: true, chi_phi: 0 },
  { g: "pho_bien", ten: "Đăng kiểm ô tô", bieu_tuong: "🚗", nhom: "bd", kieu: "lich", chu_ky: 1, don_vi: "nam", chi_phi: 340000 },
  { g: "pho_bien", ten: "", label: "Ngày giỗ", bieu_tuong: "🕯️", nhom: "gd", kieu: "lich", chu_ky: 1, don_vi: "nam", am: true, chi_phi: 0 },
  { g: "pho_bien", ten: "", label: "Sinh nhật", bieu_tuong: "🎂", nhom: "gd", kieu: "lich", chu_ky: 1, don_vi: "nam", chi_phi: 0 },
  { g: "pho_bien", ten: "Tiền nhà", bieu_tuong: "🏠", nhom: "gd", kieu: "lich", chu_ky: 1, don_vi: "thang", chi_phi: 0 },
  { g: "the", ten: "", label: "Phí thường niên thẻ", goi_y: "VD: Phí thường niên thẻ VCB Visa", bieu_tuong: "💳", nhom: "tc", kieu: "lich", chu_ky: 1, don_vi: "nam", chi_phi: 0, mau: "the_phi", nhac_truoc: 1, hang_muc: "Tài chính", small: "mỗi năm · đóng hoặc xin miễn" },
  { g: "the", ten: "", label: "Ngày sao kê", goi_y: "VD: Sao kê thẻ Techcombank", bieu_tuong: "🧾", nhom: "tc", kieu: "lich", chu_ky: 1, don_vi: "thang", chi_phi: 0, mau: "the_sao_ke", hang_muc: "Tài chính", small: "mỗi tháng · ngày cố định" },
  { g: "the", ten: "", label: "Hạn thanh toán thẻ", goi_y: "VD: Hạn trả thẻ VPBank", bieu_tuong: "💰", nhom: "tc", kieu: "lich", chu_ky: 1, don_vi: "thang", chi_phi: 0, mau: "the_tt", nhac_truoc: 2, khong_tinh_bc: true, kieu_tru: "tu_tra", hang_muc: "Tài chính", small: "mỗi tháng · nhắc trước 2 ngày" },
  dv("ai", "Claude Pro", "✳️", "https://claude.ai/settings/billing"),
  dv("ai", "ChatGPT Plus", "🤖", "https://chatgpt.com/#settings/Account"),
  dv("ai", "Cursor Pro", "⌨️", "https://cursor.com/settings", 14),
  dv("ai", "Gemini Advanced", "✨", "https://one.google.com/settings", 30),
  dv("tk", "Canva Pro", "🎨", "https://www.canva.com/settings/billing-and-plans", 30),
  dv("tk", "CapCut Pro", "✂️", "https://www.capcut.com/my-edit"),
  dv("tk", "Adobe Creative Cloud", "🅰️", "https://account.adobe.com/plans"),
  dv("gt", "Netflix", "🎬", "https://www.netflix.com/cancelplan"),
  dv("gt", "YouTube Premium", "▶️", "https://www.youtube.com/paid_memberships", 30),
  dv("gt", "Spotify Premium", "🎵", "https://www.spotify.com/account/subscription/", 30),
  dv("lt", "iCloud+", "☁️", "https://apps.apple.com/account/subscriptions", 30),
  dv("lt", "Google One", "📦", "https://one.google.com/settings", 30),
];
const tplSmall = (t) => t.small || (t.trial ? `dùng thử${t.so_ngay_thu ? " " + t.so_ngay_thu + " ngày" : ""}` : t.am ? "theo lịch Âm" : `mỗi ${t.chu_ky > 1 ? t.chu_ky + " " : ""}${UNIT[t.don_vi] || "tháng"}`);
/* Nhắc trước mặc định (khi ô "Nhắc trước" để trống), giống nhacTruoc_ ở Code.gs. */
const nhacMacDinh = (d) => (d.trial ? 2 : d.kieu_tru === "tu_dong" ? 3 : d.nhom === "sub" || d.nhom === "tc" || kyNiem({ ...d, loai_lich: d.am ? "am" : "duong" }) ? 1 : 0);
/* Mốc nhắc "7, 1,0" → "7,1,0" (giảm dần, bỏ trùng), giống mocNhac_ ở Code.gs. */
const chuanMoc = (v) => [...new Set(String(v ?? "").split(/[,.;\s]+/).filter((x) => /^\d{1,3}$/.test(x)).map((x) => Math.min(+x, 365)))].sort((a, b) => b - a).join(",");
let draft = null;
const NHOM_MAC_DINH = {
  sub: { kieu: "lich", chu_ky: 1, don_vi: "thang", bieu_tuong: "💳" },
  bd: { kieu: "xong", chu_ky: 3, don_vi: "thang", bieu_tuong: "🔧" },
  gd: { kieu: "lich", chu_ky: 1, don_vi: "nam", bieu_tuong: "🎂" },
  tc: { kieu: "lich", chu_ky: 1, don_vi: "thang", bieu_tuong: "🏦" },
  cn: { kieu: "xong", chu_ky: 0, don_vi: "thang", bieu_tuong: "👤" }, // việc / lịch hẹn cá nhân: mặc định làm một lần
};
/* Gợi ý trong ô Tên, đổi theo loại việc đang chọn. */
function goiYTen(d) {
  if (d.goi_y) return d.goi_y;
  if (d.nhom === "tc") return "VD: Thẻ Visa VCB, khoản vay mua xe…";
  if (d.trial) return "VD: Canva Pro, YouTube Premium…";
  if (d.am) return "VD: Giỗ ông nội, Rằm tháng Giêng…";
  if (d.nhom === "sub") return "VD: Netflix, iCloud, tiền điện thoại…";
  if (d.nhom === "gd") return d.don_vi === "nam" ? "VD: Sinh nhật Mẹ, kỷ niệm cưới…" : "VD: Tiền nhà, học phí…";
  return "VD: Thay nhớt xe máy, vệ sinh máy lạnh…";
}
/* Form mới: Lặp = Không, Nhắc sớm = Không có, Giờ trống (cả ngày). Ngày = hôm nay, hoặc ngày đang chọn ở tab Lịch. */
function freshDraft() {
  const ngay = S.tab === "lich" && CAL && CAL.sel >= iso(today()) ? CAL.sel : iso(today());
  return { mode: "add", loai: "nhac", ten: "", bieu_tuong: "👤", nhom: "cn", kieu: "xong", chu_ky: 0, don_vi: "thang", am: false,
    han: ngay, ngay_am: "", chi_phi: "", trial: false, so_ngay_thu: 7, ngay_dang_ky: iso(today()), link_huy: "", ghi_chu: "",
    ngay: iso(today()), so_km: "", khoang_km: "", hang_muc: "", mau: "", nhac_truoc: 0, gio_nhac: "", tplNhom: "pho_bien", err: "",
    nhac_truoc_phut: 0, moc_nhac: "", khong_tinh_bc: false, kieu_tru: "", tien_te: "", uoc_tinh: false, nhan_phu: "",
    loai_muc: "", lap_thu: "", lap_cuoi_thang: false, tong_ky: "", ky_hien_tai: "", khan_cap: false, traGop: false, lapTuy: false };
}
function openAdd() { draft = freshDraft(); drawForm(); }
function openEdit(id) {
  const it = findItem(id);
  if (!it) return;
  draft = { mode: "edit", id, orig: it, loai: laGhi(it) ? "ghi" : "nhac", ten: it.ten, bieu_tuong: it.bieu_tuong || icon(it), nhom: it.nhom, kieu: it.kieu, chu_ky: it.chu_ky,
    don_vi: it.don_vi, am: it.loai_lich === "am", han: it.han || "", ngay_am: it.ngay_am || "", chi_phi: it.chi_phi || "",
    trial: !!it.trial, link_huy: it.link_huy || "", ghi_chu: it.ghi_chu || "", ngay: it.ngay_moc || iso(today()),
    so_km: it.so_km ?? "", khoang_km: it.khoang_km ?? "", hang_muc: it.hang_muc || "", mau: it.mau || "", nhac_truoc: it.nhac_truoc ?? "", gio_nhac: it.gio_nhac || "", iconTay: !!it.bieu_tuong, err: "",
    nhac_truoc_phut: it.nhac_truoc_phut || 0, moc_nhac: it.moc_nhac || "", khong_tinh_bc: !!it.khong_tinh_bc, kieu_tru: it.kieu_tru || "",
    tien_te: it.tien_te || "", uoc_tinh: !!it.uoc_tinh, nhan_phu: it.nhan_phu || "",
    loai_muc: it.loai_muc_dat || "", lap_thu: it.lap_thu || "", lap_cuoi_thang: !!it.lap_cuoi_thang, tong_ky: it.tong_ky ?? "", ky_hien_tai: it.ky_hien_tai ?? "",
    khan_cap: !!it.khan_cap, traGop: Number(it.tong_ky) > 0, lapTuy: false };
  drawForm();
}
function useTpl(t) {
  if (!t) return;
  const nhomCu = draft ? draft.tplNhom : "pho_bien";
  draft = { ...freshDraft(), ...t, trial: !!t.trial, am: !!t.am, tplNhom: nhomCu };
  for (const k of ["label", "g", "small", "id"]) delete draft[k];
  drawForm();
  if (!draft.ten) setTimeout(() => $("#aTen")?.focus(), 250);
}
/* Lưu những gì đang điền trong form thành mẫu (tab Mau trong Sheet, dùng chung mọi máy). */
const TRUONG_MAU = ["ten", "bieu_tuong", "nhom", "kieu", "chu_ky", "don_vi", "am", "chi_phi", "trial", "so_ngay_thu", "link_huy", "hang_muc", "mau", "nhac_truoc", "ghi_chu", "gio_nhac",
  "nhac_truoc_phut", "moc_nhac", "khong_tinh_bc", "kieu_tru", "tien_te", "uoc_tinh", "nhan_phu", "loai_muc", "lap_thu", "lap_cuoi_thang", "tong_ky", "khan_cap"];
function saveTpl() {
  syncDraft();
  const d = draft, ten = String(d.ten || "").trim();
  if (!ten) { d.err = "Nhập tên trước khi lưu thành mẫu."; return drawForm(); }
  const m = {};
  for (const k of TRUONG_MAU) if (d[k] !== "" && d[k] !== undefined && d[k] !== null && d[k] !== false) m[k] = d[k];
  m.ten = ten;
  if (S.mau.some((x) => x.ten === ten)) { d.err = `Đã có mẫu “${ten}”.`; return drawForm(); }
  const op = enqueue({ action: "luu_mau", params: { mau_moi: m }, preview: null, label: "mẫu " + ten }, 0);
  S.mau.push({ ...m, id: "tmp_" + op.ma });
  saveCache();
  d.err = ""; d.tplNhom = "cua_toi";
  drawForm();
  toast(`Đã lưu mẫu “${ten}” vào nhóm Của tôi`);
  flush();
}
function delTpl(id) {
  const m = S.mau.find((x) => x.id === id);
  if (!m) return;
  if (id.startsWith("tmp_")) {
    const ma = id.slice(4);
    const op = OPS.find((o) => o.action === "luu_mau" && o.ma === ma);
    if (op && op.state === "sending") return toast("Mẫu đang được lưu, thử lại sau ít giây.");
    if (!confirm(`Xóa mẫu “${m.ten}”?`)) return;
    S.mau = S.mau.filter((x) => x.id !== id);
    OPS = OPS.filter((o) => !(o.action === "luu_mau" && o.ma === ma));
    saveOps();
    saveCache();
    drawForm();
    return;
  }
  if (!confirm(`Xóa mẫu “${m.ten}”?`)) return;
  S.mau = S.mau.filter((x) => x.id !== id);
  saveCache();
  enqueue({ action: "xoa_mau", params: { id }, preview: null, label: "mẫu " + m.ten }, 0);
  drawForm();
  flush();
}
function syncDraft() {
  sheet.querySelectorAll("[data-f]").forEach((el) => {
    const f = el.dataset.f;
    if (f.startsWith("ds.")) { const r = draft.ds && draft.ds[+f.slice(3)]; if (r) r.t = el.value; }
    else draft[f] = el.value;
  });
  // Lịch Âm: hai ô Ngày Âm / Tháng Âm → "15/8", "4/4N".
  const ng = sheet.querySelector("#amNg"), th = sheet.querySelector("#amTh");
  if (ng && th) draft.ngay_am = ng.value.trim() && th.value.trim() ? `${ng.value.trim()}/${th.value.trim().toUpperCase()}` : "";
  if (draft.loai === "nhac") draft.traGop = Number(draft.tong_ky) > 0;
}
function setDraft(k, v) {
  syncDraft();
  draft[k] = v === "true" ? true : v === "false" ? false : v;
  if (k === "nhom" && v !== "tc") draft.mau = "";
  if (k === "trial" && !draft.trial) Object.assign(draft, { nhom: "sub", kieu: "lich", chu_ky: 1, don_vi: "thang" }); // gói trả tiền: mặc định mỗi tháng
  if (k === "nhom" && draft.mode === "add") { const ic = draft.iconTay ? draft.bieu_tuong : null; Object.assign(draft, NHOM_MAC_DINH[v] || {}); if (ic) draft.bieu_tuong = ic; }
  if (k === "nhom" || k === "trial") {
    // Hạng mục báo cáo đi theo loại việc, trừ khi bạn đã tự gõ hạng mục khác.
    const hm = String(draft.hang_muc || "").trim(), tuDong = !hm || Object.values(NHOM_HM).includes(hm) || HM_BD.includes(hm);
    if (tuDong) draft.hang_muc = draft.trial ? NHOM_HM.sub : NHOM_HM[draft.nhom] || "";
  }
  if (k === "loai") { draft.err = ""; if (v !== "nhac") draft.trial = false; if (v === "ghi" && draft.bieu_tuong === "📌") draft.bieu_tuong = "📝"; }
  if (k === "am" && draft.am) { draft.kieu = "lich"; if (draft.don_vi !== "thang") draft.don_vi = "nam"; draft.chu_ky = draft.chu_ky || 1; }
  if (k === "am" && draft.am && !docNgayAm(draft.ngay_am)) { const h = parseD(draft.han) || today(), L = solarToLunar(h.getDate(), h.getMonth() + 1, h.getFullYear()); draft.ngay_am = `${L.ngay}/${L.thang}${L.nhuan ? "N" : ""}`; }
  if (k === "am") draft.mo = null;
  if (k === "bieu_tuong") { draft.iconTay = true; if (BANK_DOM[logoDomain({ ...draft, nhom: "tc" })] && /^https:\/\/[^/]+\/?$/.test(draft.link_huy || "")) draft.link_huy = ""; }
  if (k === "hang_muc") theoHangMuc();
  if (k === "loai_muc" && v === "su_kien") draft.khan_cap = false;
  if (k === "traGop" && draft.traGop && String(draft.ky_hien_tai ?? "") === "") draft.ky_hien_tai = 1;
  // Đổi kiểu ghi nhanh: chữ ↔ danh sách, giữ nội dung (mỗi dòng một việc).
  if (k === "kieuGhim" && v === "ds" && !(draft.ds || []).some((r) => String(r.t).trim()))
    draft.ds = String(draft.noi_dung || "").split("\n").map((t) => t.trim()).filter(Boolean).map((t) => ({ t, x: false }));
  if (k === "kieuGhim" && v === "chu" && !String(draft.noi_dung || "").trim())
    draft.noi_dung = (draft.ds || []).map((r) => String(r.t).trim()).filter(Boolean).join("\n");
  drawForm();
}
/* Đổi hạng mục: biểu tượng đổi theo, trừ khi bạn đã tự chọn biểu tượng. */
function theoHangMuc() {
  const ic = HM_ICON[String(draft.hang_muc || "").trim()];
  if (ic && !draft.iconTay) draft.bieu_tuong = ic;
}
/* Bộ chọn biểu tượng chia theo hạng mục; hạng mục đang chọn nằm đầu. */
function iconPicker(d) {
  const hm = String(d.hang_muc || "").trim();
  const ds = [...EMOJI_NHOM].sort((a, b) => (b[0] === hm) - (a[0] === hm));
  const coLogo = !!logoDomain(d), tuLink = !!safeUrl(d.link_huy);
  const ghiChu = !coLogo ? "" : tuLink ? "đang dùng logo, chọn emoji để bỏ logo" : "logo tự nhận theo tên mục";
  return `<div class="field"><label>Biểu tượng${ghiChu ? ` <span class="hint">· ${ghiChu}</span>` : ""}</label>${d.nhom === "tc" && !d.trial ? bankPicker(d) : ""}${ds.map(([ten, list]) => `<div class="emo-g">${esc(ten)}</div><div class="emojis">${list.map((e) =>
    `<button class="${d.bieu_tuong === e && !coLogo ? "on" : ""}" data-act="set" data-k="bieu_tuong" data-v="${e}">${e}</button>`).join("")}</div>`).join("")}</div>`;
}
/* Chọn ngân hàng (nhóm Tài chính): đặt link trang ngân hàng → thẻ hiện logo ngân hàng đó. */
function bankPicker(d) {
  const cur = logoDomain({ ...d, nhom: "tc" });
  const list = d.allBanks ? BANKS : BANKS.slice(0, 12);
  return `<div class="emo-g">Logo ngân hàng</div><div class="banks">${list.map(([ten, dom]) =>
    `<button class="${cur === dom ? "on" : ""}" data-act="bank" data-v="${dom}">${logoImg(dom, "an")}<span>${esc(ten)}</span></button>`).join("")}</div>
    ${d.allBanks ? "" : `<button class="more pt8" data-act="set" data-k="allBanks" data-v="true">＋ Ngân hàng khác (${BANKS.length - 12})</button>`}`;
}
function chonNganHang(dom) {
  syncDraft();
  const b = BANKS.find((x) => x[1] === dom);
  if (!b) return;
  draft.link_huy = "https://" + dom;
  if (!String(draft.ten || "").trim()) draft.ten = b[0];
  else if (!b[2].test(boDau(draft.ten))) draft.ten = `${String(draft.ten).trim()} ${b[0]}`;
  drawForm();
}
/* Hàng nhóm mẫu + các mẫu của nhóm đang chọn. */
function tplHTML(d) {
  const nhoms = TPL_NHOM.filter(([k]) => k !== "cua_toi" || S.mau.length);
  const g = nhoms.some(([k]) => k === d.tplNhom) ? d.tplNhom : "pho_bien";
  const chips = `<div class="chips tpl-g">${nhoms.map(([k, v]) => `<button class="chip ${g === k ? "on" : ""}" data-act="set" data-k="tplNhom" data-v="${k}">${v}</button>`).join("")}</div>`;
  const list = g === "cua_toi"
    ? S.mau.map((m) => `<button class="mine" data-act="tplMau" data-v="${esc(m.id)}"><span>${esc(m.ten)}<small>${esc(tplSmall(m))}</small></span><i data-act="xoaMau" data-v="${esc(m.id)}" aria-label="Xóa mẫu">✕</i></button>`).join("")
    : TEMPLATES.map((t, i) => (t.g === g ? `<button data-act="tpl" data-v="${i}">${esc(t.label || t.ten)}<small>${esc(tplSmall(t))}</small></button>` : "")).join("");
  return chips + `<div class="tpl">${list}</div>`;
}
const pillNgay = (d, f) => `<button class="pill2 ${d.mo === f ? "on" : ""} ${parseD(d[f]) ? "" : "ph"}" data-act="fMo" data-v="${f}">${svgI("cal")}<span>${parseD(d[f]) ? dmy(parseD(d[f])) : "Chọn ngày"}</span></button>`;
const pillGio = (d) => `<button class="pill2 ${d.mo === "gio" ? "on" : ""} ${d.gio_nhac ? "" : "ph"}" data-act="fMo" data-v="gio">${svgI("clock")}<span id="gioLbl">${d.gio_nhac ? esc(d.gio_nhac) : "Giờ"}</span>${d.gio_nhac ? `<span class="px" data-act="fGioX" aria-label="Bỏ giờ">✕</span>` : ""}</button>`;
/* "Mỗi 2 tuần (T2, T5)", "Mỗi 1 tháng (cuối tháng)" */
function lapTomTat(d) {
  const n = Number(d.chu_ky) || 1, u = d.don_vi || "thang", base = `Mỗi ${n} ${TEN_DV[u] || "tháng"}`;
  if (u === "tuan" && dsThu(d.lap_thu).length) return `${base} (${dsThu(d.lap_thu).sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((x) => WD_NGAN[x]).join(", ")})`;
  if (u === "thang") return `${base} (${d.lap_cuoi_thang ? "cuối tháng" : "ngày " + (parseD(d.han) || today()).getDate()})`;
  return base;
}
function datLapTuy(n, u) {
  const d = draft;
  Object.assign(d, { chu_ky: n, don_vi: u, lapTuy: true });
  if (u !== "tuan") d.lap_thu = "";
  if (u !== "thang") d.lap_cuoi_thang = false;
  if (u === "tuan" && !dsThu(d.lap_thu).length) d.lap_thu = String((parseD(d.han) || today()).getDay());
}
/* Nhắc sớm tùy chỉnh: số (1–200) × đơn vị. Có giờ thì phút/giờ/ngày/tuần/tháng, cả ngày thì ngày/tuần/tháng. */
function tachNhac(v, coGio) {
  const dv = coGio ? [["thang", 43200], ["tuan", 10080], ["ngay", 1440], ["gio", 60], ["phut", 1]] : [["thang", 30], ["tuan", 7], ["ngay", 1]];
  if (!(v > 0)) return coGio ? [15, "phut"] : [3, "ngay"];
  for (const [u, k] of dv) if (v % k === 0 && v / k <= 200) return [v / k, u];
  return coGio ? [Math.min(200, Math.round(v / 60)) || 1, "gio"] : [Math.min(200, v), "ngay"];
}
/* Lời nhắc sớm: 0 = "Không có" (vẫn nhắc đúng giờ hẹn, hoặc 08:00 nếu cả ngày). */
const phutNhacTxt = (v) => (v % 43200 === 0 ? `${v / 43200} tháng` : v % 10080 === 0 ? `${v / 10080} tuần` : phutTxt(v));
const nhacTomTat = (v, coGio) => (v > 0 ? `Trước ${coGio ? phutNhacTxt(v) : ngayTxt(v)}` : "Không có");
function datNhacTuy(n, u, coGio) {
  const d = draft;
  if (coGio) d.nhac_truoc_phut = Math.min(PHUT_NHAC_MAX, n * PHUT_DV[u]);
  else d.nhac_truoc = Math.min(3650, n * NGAY_DV[u]);
  d.nhacTuy = true;
}
function chonNhac(v) {
  syncDraft();
  const d = draft, coGio = !!d.gio_nhac;
  if (v === "tuy") { if (!d.nhacTuy) { const [n, u] = tachNhac(0, coGio); datNhacTuy(n, u, coGio); } d.mo = "nhac"; }
  else { d.nhacTuy = false; if (coGio) d.nhac_truoc_phut = +v; else d.nhac_truoc = +v; if (d.mo === "nhac") d.mo = null; }
  drawForm();
}
/* Mở / đóng một bộ chọn trong form: ngày (lịch nhỏ), giờ, lặp tùy chỉnh, nhắc tùy chỉnh. Mỗi lúc chỉ mở một. */
function moForm(v) {
  syncDraft();
  const d = draft;
  d.mo = d.mo === v ? null : v;
  if (d.mo === "gio" && !d.gio_nhac) d.gio_nhac = "09:00";
  if (d.mo && ["han", "ngay", "ngay_dang_ky"].includes(v)) moMC(v, d[v] || iso(today()), (k) => { syncDraft(); d[v] = k; d.mo = null; drawForm(); });
  drawForm();
}
/* Sự kiện | Lời nhắc | Ghi chú */
function chonLoaiTop(v) {
  syncDraft();
  const d = draft;
  d.mo = null;
  if (v === "ghi") { if (!["ghi", "chi", "ghim"].includes(d.loai)) setDraft("loai", "ghi"); return; }
  if (d.loai !== "nhac") { d.loai = "nhac"; d.err = ""; }
  d.loai_muc = v;
  if (v === "su_kien") { d.khan_cap = false; d.trial = false; }
  drawForm();
}
/* Lời nhắc: Việc cần làm · Gói & Dùng thử · Sao kê thẻ · Phí thường niên */
function chonPreset(v) {
  syncDraft();
  const d = draft, nhom = v === "goi" ? "sub" : v === "todo" ? (["sub", "tc"].includes(d.nhom) ? "cn" : d.nhom) : "tc";
  if (v !== "goi") d.trial = false;
  if (v !== "todo") d.am = false;
  d.mo = null;
  if (nhom !== d.nhom) setDraft("nhom", nhom);
  draft.mau = v === "sao_ke" ? "the_sao_ke" : v === "thuong_nien" ? "the_phi" : "";
  if (v === "thuong_nien" && draft.mode === "add") Object.assign(draft, { chu_ky: 1, don_vi: "nam", kieu: "lich" });
  drawForm();
}
function drawForm() { veForm(); chupGocForm(); }
function veForm() {
  const d = draft, add = d.mode === "add";
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(d[k]) === String(v) ? "on" : ""}" data-act="set" data-k="${k}" data-v="${v}">${l}</button>`).join("")}</div>`;
  const scroll = sheet.scrollTop, banh = [];
  const lm = d.loai_muc || loaiMuc({ nhom: d.nhom, chu_ky: d.chu_ky, don_vi: d.don_vi, kieu: d.kieu, loai_lich: d.am ? "am" : "duong" });
  const ghiLoai = ["ghi", "chi", "ghim"].includes(d.loai), ev = !ghiLoai && lm === "su_kien";
  const top = `<div class="sh-top"><h3>${add ? "Thêm mới" : "Chỉnh sửa"}</h3><button class="txt-b" data-act="dongSheet">Hủy</button></div>`;
  const loais = [["su_kien", "Sự kiện"], ["nhac", "Lời nhắc"], ["ghi", "Ghi chú"]].filter(([v]) => add || v !== "ghi");
  const segTop = add || d.loai === "nhac" ? `<div class="seg3 ${loais.length === 2 ? "c2" : ""}">${loais.map(([v, l]) => `<button class="${(v === "ghi" ? ghiLoai : !ghiLoai && (v === "su_kien") === ev) ? "on" : ""}" data-act="loaiTop" data-v="${v}">${l}</button>`).join("")}</div>` : "";
  const subGhi = add && ghiLoai ? `<div class="pre">${[["ghi", "Mốc cứng"], ["chi", "Khoản chi"], ["ghim", "Ghi nhanh"]].map(([v, l]) => `<button class="${d.loai === v ? "on" : ""}" data-act="set" data-k="loai" data-v="${v}">${l}</button>`).join("")}</div>` : "";
  const loi = d.err ? `<div class="err-t">${esc(d.err)}</div>` : "";
  const xong = (nhan) => `${loi}<div class="nut-c"><button class="btn-p" data-act="saveForm">${nhan}</button>${add && d.loai === "nhac" ? `<button class="txt-b" data-act="luuMau">Lưu thành mẫu để dùng lại</button>` : ""}</div>`;
  if (d.loai === "ghim") return drawGhim(d, add, add ? segTop + subGhi : "", seg);
  if (d.loai !== "nhac") {
    const ghi = d.loai === "ghi", hm = String(d.hang_muc || "").trim(), xe = HM_XE.includes(hm);
    const dsHm = [...new Set([...HANG_MUC.filter((h) => !["Gói định kỳ", "Tài chính"].includes(h)), ...S.items.map((i) => i.hang_muc).filter(Boolean), ...(hm ? [hm] : [])])];
    openSheet(`${top}${add ? segTop + subGhi : ""}<div class="f-gap">
      ${gbox(`<input id="aTen" data-f="ten" value="${esc(d.ten)}" placeholder="${ghi ? "Tiêu đề ghi chú, VD: Thay nhớt xe máy" : "Chi gì? VD: Sửa xe, vá lốp, mua bình nước…"}">`, "pd")}
      ${gbox(`<div class="bx-h"><b>${ghi ? "Ngày làm gần nhất" : "Ngày chi"}</b></div>${pillNgay(d, "ngay")}${d.mo === "ngay" ? miniCal("ngay") : ""}`, "pd")}
      ${gbox(`<div class="g2f"><div><label class="lb">Hạng mục</label><select data-chg="hm">${["", ...dsHm].map((h) => `<option value="${esc(h)}" ${h === hm ? "selected" : ""}>${h ? esc(h) : "Tự đoán theo tên"}</option>`).join("")}</select></div>
        <div><label class="lb">Số tiền (VNĐ)</label><input type="number" inputmode="numeric" data-f="chi_phi" value="${esc(d.chi_phi)}" placeholder="0"></div></div>
        ${!xe ? "" : ghi ? `<div class="g2f m0"><div><label class="lb">Số KM hiện tại</label><input type="number" inputmode="numeric" data-f="so_km" value="${esc(d.so_km)}" placeholder="VD: 10000"></div>
          <div><label class="lb">Định kỳ (+KM)</label><input type="number" inputmode="numeric" data-f="khoang_km" value="${esc(d.khoang_km)}" placeholder="VD: 1500"></div></div>`
          : `<label class="lb">Số km</label><input type="number" inputmode="numeric" data-f="so_km" value="${esc(d.so_km)}">`}`, "pd")}
      ${gbox(`<textarea data-f="ghi_chu" rows="2" placeholder="${ghi ? "Nội dung mô tả… VD: tiệm Hùng" : "Ghi chú…"}">${esc(d.ghi_chu)}</textarea>`, "pd")}</div>
      ${xong(add ? "Lưu" : "Lưu thay đổi")}`);
    sheet.scrollTop = scroll;
    return;
  }
  const goi = d.trial || d.nhom === "sub", taiChinh = !d.trial && d.nhom === "tc", tien = goi || taiChinh || d.nhom === "bd" || soTien(d.chi_phi) > 0;
  const usd = d.tien_te === "USD";
  const preset = goi ? "goi" : taiChinh && d.mau === "the_sao_ke" ? "sao_ke" : taiChinh && d.mau === "the_phi" ? "thuong_nien" : "todo";
  const lap = lapCua(d), coGio = !!d.gio_nhac, trialMoi = d.trial && add;
  const sw = (k, ten, mo) => `<button class="switch-row" data-act="set" data-k="${k}" data-v="${!d[k]}" role="switch" aria-checked="${!!d[k]}"><span>${ten}${mo ? `<small>${mo}</small>` : ""}</span><i class="sw ${d[k] ? "on" : ""}"></i></button>`;
  const quick = add ? `<div class="quick"><input id="aNhanh" value="${esc(d.nhanh || "")}" placeholder="Nhập nhanh: Đóng tiền nhà 5tr ngày 5 mỗi tháng" enterkeyhint="done" autocomplete="off"><button class="btn-p sm" data-act="tach">Tách</button></div>
    ${d.hieu && d.hieu.length ? `<div class="hieu">${d.hieu.map((h) => `<span>${esc(h)}</span>`).join("")}</div>` : ""}
    <div class="gbox mb12"><button class="fold2" data-act="set" data-k="tplMo" data-v="${!d.tplMo}">Chọn từ mẫu<span class="mui ${d.tplMo ? "on" : ""}">${chev()}</span></button>${d.tplMo ? `<div class="tpl-box tpl-in">${tplHTML(d)}</div>` : ""}</div>` : "";
  const presets = ev ? "" : `<div class="pre">${[["todo", "Việc cần làm"], ["goi", "Gói & Dùng thử"], ["sao_ke", "Sao kê thẻ"], ["thuong_nien", "Phí thường niên"]].map(([v, l]) => `<button class="${preset === v ? "on" : ""}" data-act="preset" data-v="${v}">${l}</button>`).join("")}</div>`;
  const nhoms = [["cn", "Cá nhân"], ["bd", "Bảo dưỡng"], ["gd", "Gia đình"], ["tc", "Tài chính"], ...(ev ? [["sub", "Gói"]] : [])];
  const nhomSel = preset === "todo" || ev ? `<div class="row-sel"><label>Nhóm</label><select data-chg="nhom">${nhoms.map(([v, l]) => `<option value="${v}" ${d.nhom === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>` : "";
  const bdChips = !d.trial && d.nhom === "bd" ? `<div class="pre mt10 mb0">${HM_BD.map((h) => `<button class="${d.hang_muc === h ? "on" : ""}" data-act="set" data-k="hang_muc" data-v="${d.hang_muc === h ? "" : esc(h)}">${esc(h)}</button>`).join("")}</div>` : "";
  const giaIn = (ph) => `<input ${usd ? 'type="text" inputmode="decimal"' : 'type="number" inputmode="numeric"'} data-f="chi_phi" value="${esc(d.chi_phi)}" placeholder="${ph} (${usd ? "USD" : "VNĐ"})…">${usd ? `<div class="hint">${S.tyGia ? `≈ ${money(Math.round(soTien(d.chi_phi) * S.tyGia))}` : "Chưa có tỷ giá (Thiết lập)."}</div>` : ""}`;
  const tenBox = gbox(`<input id="aTen" data-f="ten" value="${esc(d.ten)}" placeholder="${preset === "sao_ke" ? "Tên ngân hàng / thẻ…" : preset === "goi" ? "Tên gói dịch vụ…" : ev ? "Tiêu đề sự kiện…" : esc(goiYTen(d))}">
    ${nhomSel}${bdChips}
    ${preset === "goi" && add ? `<button class="sw-r tl" data-act="set" data-k="trial" data-v="${!d.trial}" role="switch" aria-checked="${!!d.trial}"><div><b>Đang dùng thử (Trial)</b><small>Hết dùng thử thì hỏi hủy hay giữ</small></div><span class="chk amb ${d.trial ? "on" : ""}"><i></i></span></button>` : ""}
    ${!ev && preset !== "sao_ke" && !trialMoi ? `<div class="mt10">${giaIn(goi ? "Giá mỗi kỳ" : "Số tiền")}</div>` : ""}`, "pd");
  let thoiGian;
  if (trialMoi) {
    thoiGian = gbox(`<div class="g2f"><div><label class="lb">Bắt đầu dùng thử</label>${pillNgay(d, "ngay_dang_ky")}</div><div><label class="lb">Thử trong (ngày)</label><input type="number" inputmode="numeric" data-f="so_ngay_thu" value="${esc(d.so_ngay_thu)}"></div></div>
      ${d.mo === "ngay_dang_ky" ? miniCal("ngay_dang_ky") : ""}
      <label class="lb mt10">Giá nếu không hủy, mỗi tháng</label>${giaIn("Giá")}`, "pd");
  } else {
    const choAm = preset === "todo" || ev;
    const amChk = choAm ? `<button class="chk ${d.am ? "on" : ""}" data-act="set" data-k="am" data-v="${!d.am}"><i></i>Lịch Âm</button>` : "";
    let tg;
    if (d.am) {
      const [ng, th] = String(d.ngay_am || "").split("/"), na = docNgayAm(d.ngay_am), duong = amSangDuongToi(d.ngay_am, d.don_vi);
      const lui = na && na.ngay === 30 && duong && solarToLunar(duong.getDate(), duong.getMonth() + 1, duong.getFullYear()).ngay !== 30;
      tg = `${seg("don_vi", [["thang", "Hằng tháng"], ["nam", "Hằng năm"]])}
        ${d.don_vi === "thang" ? `<div class="pre mt10 mb0">${[[1, "Mùng 1"], [15, "Rằm"], [30, "Ngày 30"]].map(([n, t]) => `<button class="${na && na.ngay === n ? "on" : ""}" data-act="set" data-k="ngay_am" data-v="${n}/${(na && na.thang) || 1}">${t}</button>`).join("")}</div>` : ""}
        <div class="g2f mt10 mb0"><div><label class="lb">Ngày Âm</label><input id="amNg" type="number" inputmode="numeric" min="1" max="30" value="${esc(ng || "")}" placeholder="1–30"></div>
          <div><label class="lb">Tháng Âm${d.don_vi === "thang" ? " (bắt đầu)" : ""}</label><input id="amTh" inputmode="numeric" value="${esc(th || "")}" placeholder="1–12 · nhuận: 4N" autocapitalize="characters"></div></div>
        <div class="g2f mt10 mb0 ai-c"><div class="am-o">${duong ? `→ Dương lịch: ${dmy(duong)}` : "Nhập ngày và tháng Âm"}${lui ? "<small>Tháng Âm thiếu, đã tự lùi về 29</small>" : ""}</div>${pillGio(d)}</div>`;
    } else tg = `<div class="g2f m0">${pillNgay(d, "han")}${pillGio(d)}</div>${d.mo === "han" ? miniCal("han") : ""}`;
    if (d.mo === "gio") {
      const c = cotGio(d.gio_nhac);
      banh.push(["gio", c, ([h, m]) => { d.gio_nhac = `${pad(h)}:${pad(m)}`; const l = $("#gioLbl"); if (l) l.textContent = d.gio_nhac; }]);
      tg += whlBox("gio", "Giờ : Phút", c, "fMo", "gio");
    }
    thoiGian = gbox(`<div class="bx-h"><b>Thời gian</b>${amChk}</div>${tg}`, "pd");
  }
  // Lặp lại + Nhắc sớm (Cảnh báo), tùy chỉnh bằng bánh xe; Trả góp; Khẩn cấp.
  let lapBox = "";
  if (!trialMoi) {
    const lapSel = d.am ? "" : `<div><label class="lb">Lặp lại</label><select data-chg="lap">${[["khong", "Không"], ["ngay", "Mỗi ngày"], ["tuan", "Mỗi tuần"], ["thang", "Mỗi tháng"], ["nam", "Mỗi năm"], ["tuy", "Tùy chỉnh"]].map(([v, l]) => `<option value="${v}" ${lap === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>`;
    const nsVal = nhacSomVal(d);
    // Giống app Lịch của iPhone: có giờ thì đủ phút → tháng; cả ngày (nhắc 08:00) thì chỉ ngày → tháng.
    const nsOpts = coGio ? [[0, "Không có"], [5, "Trước 5 phút"], [15, "Trước 15 phút"], [30, "Trước 30 phút"], [60, "Trước 1 giờ"], [120, "Trước 2 giờ"], [1440, "Trước 1 ngày"], [2880, "Trước 2 ngày"], [10080, "Trước 1 tuần"], [43200, "Trước 1 tháng"]]
      : [[0, "Không có"], [1, "Trước 1 ngày"], [2, "Trước 2 ngày"], [7, "Trước 1 tuần"], [30, "Trước 1 tháng"]];
    const nsTuy = d.nhacTuy || !nsOpts.some(([v]) => v === nsVal);
    const nhacSel = `<div ${d.am ? 'class="full"' : ""}><label class="lb">${ev ? "Cảnh báo" : "Lời nhắc sớm"}</label><select data-chg="nhac">${nsOpts.map(([v, l]) => `<option value="${v}" ${!nsTuy && nsVal === v ? "selected" : ""}>${l}</option>`).join("")}<option value="tuy" ${nsTuy ? "selected" : ""}>Tùy chỉnh</option></select></div>`;
    let lapTuy = "", nhacTuy = "";
    if (!d.am && lap === "tuy") {
      if (d.mo === "lap") {
        const dv = ["ngay", "tuan", "thang", "nam"], c = [{ ds: dsSo(1, 99), chon: Math.max(0, (Number(d.chu_ky) || 1) - 1) }, { ds: dv.map((k) => [k, TEN_DV[k]]), chon: Math.max(0, dv.indexOf(d.don_vi)) }];
        banh.push(["lap", c, ([n, u]) => { const doiDv = u !== d.don_vi; datLapTuy(n, u); if (doiDv) { syncDraft(); drawForm(); } else { const l = $("#wl-lap"); if (l) l.textContent = lapTomTat(d); } }]);
        lapTuy = whlBox("lap", esc(lapTomTat(d)), c, "fMo", "lap", true)
          + (d.don_vi === "tuan" ? `<div class="sub-l">Vào các thứ</div><div class="wd7">${[1, 2, 3, 4, 5, 6, 0].map((n) => `<button class="${dsThu(d.lap_thu).includes(n) ? "on" : ""}" data-act="lapThu" data-v="${n}">${WD_NGAN[n]}</button>`).join("")}</div>` : "")
          + (d.don_vi === "thang" ? `<div class="sub-l">Kiểu ngày trong tháng</div><div class="md3">${[[false, `Ngày ${(parseD(d.han) || today()).getDate()}`], [true, "Cuối tháng"]].map(([v, l]) => `<button class="${!!d.lap_cuoi_thang === v ? "on" : ""}" data-act="set" data-k="lap_cuoi_thang" data-v="${v}">${l}</button>`).join("")}</div>` : "");
      } else lapTuy = `<button class="sum-r" data-act="fMo" data-v="lap"><span>Lặp tùy chỉnh:</span><b>${esc(lapTomTat(d))} · Sửa</b></button>`;
    }
    if (nsTuy) {
      if (d.mo === "nhac") {
        const dv = coGio ? ["phut", "gio", "ngay", "tuan", "thang"] : ["ngay", "tuan", "thang"], [n0, u0] = tachNhac(nsVal, coGio);
        const c = [{ ds: dsSo(1, 200), chon: n0 - 1 }, { ds: dv.map((k) => [k, TEN_DV[k]]), chon: Math.max(0, dv.indexOf(u0)) }];
        banh.push(["nhac", c, ([n, u]) => { datNhacTuy(n, u, coGio); const l = $("#wl-nhac"); if (l) l.textContent = nhacTomTat(nhacSomVal(d), coGio); }]);
        nhacTuy = whlBox("nhac", esc(nhacTomTat(nsVal, coGio)), c, "fMo", "nhac", true);
      } else nhacTuy = `<button class="sum-r" data-act="fMo" data-v="nhac"><span>${ev ? "Cảnh báo" : "Nhắc sớm"} tùy chỉnh:</span><b>${esc(nhacTomTat(nsVal, coGio))} · Sửa</b></button>`;
    }
    const coLap = !d.am && Number(d.chu_ky) > 0 && !d.trial;
    const kieuOK = coLap && !dsThu(d.lap_thu).length && !(lap === "tuy" && d.don_vi === "thang" && d.lap_cuoi_thang);
    const them = coLap ? `<div class="sep"></div><div class="g2f m0">
        ${kieuOK ? `<div><label class="lb">Tính kỳ sau</label><select data-chg="kieu"><option value="lich" ${d.kieu === "lich" ? "selected" : ""}>Ngày cố định</option><option value="xong" ${d.kieu !== "lich" ? "selected" : ""}>Ngày làm xong</option></select></div>` : ""}
        <div ${kieuOK ? "" : 'class="full"'}><label class="lb">Số kỳ (Trả góp)</label><input type="number" inputmode="numeric" data-f="tong_ky" value="${esc(d.tong_ky)}" placeholder="Mãi mãi"></div></div>
      ${!add && Number(d.tong_ky) > 0 ? `<div class="row-sel"><label>Đang ở kỳ</label><input type="number" inputmode="numeric" data-f="ky_hien_tai" value="${esc(d.ky_hien_tai)}" placeholder="1"></div>` : ""}` : "";
    const khan = !ev && !d.trial ? `<div class="sep"></div><button class="sw-r rose tl0" data-act="set" data-k="khan_cap" data-v="${!d.khan_cap}" role="switch" aria-checked="${!!d.khan_cap}"><div><b>Khẩn cấp (nhắc lặp tới khi xong)</b><small>Mỗi 2 giờ, 8:00–21:00</small></div><span class="chk rose ${d.khan_cap ? "on" : ""}"><i></i></span></button>` : "";
    const xem = seNhacTxt({ ...d, chu_ky: Number(d.chu_ky) || 0, moc_nhac: chuanMoc(d.moc_nhac) }, ev ? "su_kien" : d.loai_muc === "nhac" || (!d.loai_muc && !["sub", "tc"].includes(d.nhom)) ? "nhac" : "han");
    lapBox = gbox(`<div class="g2f m0">${lapSel}${nhacSel}</div>${xem ? `<div class="hint se-nhac" id="seNhac">${esc(xem)}</div>` : ""}${lapTuy}${nhacTuy}${them}${khan}`, "pd");
  }
  // Tuỳ chọn thêm: chỉ các mục hợp với loại việc đang chọn.
  const daDat = [d.kieu_tru, usd, d.uoc_tinh, d.khong_tinh_bc, d.link_huy, d.moc_nhac, d.nhan_phu,
    d.hang_muc && d.hang_muc !== (NHOM_HM[d.trial ? "sub" : d.nhom] || "") && !(d.nhom === "bd" && HM_BD.includes(d.hang_muc))].filter(Boolean).length;
  const tuyChon = `
      ${goi ? nhanField(d) : ""}
      ${(goi && !d.trial) || taiChinh ? (/^the_(phi|sao_ke)$/.test(d.mau || "") ? "" : `<div class="field"><label>Cách trả tiền</label>${seg("kieu_tru", [["", "Không rõ"], ["tu_dong", "Tự trừ"], ["tu_tra", "Tự trả"]])}</div>`) : ""}
      ${goi || taiChinh ? `<div class="field"><label>Tiền tệ</label><div class="row"><div class="seg f1">${[["", "VNĐ"], ["USD", "USD"]].map(([v, l]) => `<button class="${(d.tien_te || "") === v ? "on" : ""}" data-act="set" data-k="tien_te" data-v="${v}">${l}</button>`).join("")}</div>
        <button class="chip ${d.uoc_tinh ? "on" : ""}" data-act="set" data-k="uoc_tinh" data-v="${!d.uoc_tinh}">~ Ước tính</button></div></div>` : ""}
      ${tien && !d.trial ? sw("khong_tinh_bc", "Không tính vào Đã chi", "Cho khoản trả nợ thẻ: tiền đã tính lúc quẹt thẻ") : ""}
      ${goi || taiChinh ? `<div class="field"><label>${taiChinh ? "Link trang ngân hàng" : "Link trang hủy"}</label><input type="url" data-f="link_huy" value="${esc(d.link_huy)}" placeholder="https://…" autocapitalize="off"></div>` : ""}
      ${taiChinh ? `<div class="field">${bankPicker(d)}</div>` : ""}
      ${ev ? "" : `<div class="field"><label>Mốc nhắc (số ngày còn lại)</label><input data-f="moc_nhac" value="${esc(d.moc_nhac)}" placeholder="VD: 7,1,0" inputmode="text" autocomplete="off"></div>`}
      <div class="field"><label>Hạng mục báo cáo</label><input data-f="hang_muc" value="${esc(d.hang_muc)}" placeholder="${esc(NHOM_HM[d.trial ? "sub" : d.nhom] || hangMuc({ ten: d.ten, nhom: d.nhom }))}" list="dsHm">
        <datalist id="dsHm">${[...new Set([...HANG_MUC, ...S.items.map((i) => i.hang_muc).filter(Boolean)])].map((h) => `<option value="${esc(h)}">`).join("")}</datalist></div>`;
  openSheet(`${top}${quick}${segTop}${presets}<div class="f-gap">
    ${tenBox}
    ${thoiGian}
    ${lapBox}
    ${gbox(`<textarea data-f="ghi_chu" rows="2" placeholder="Ghi chú…">${esc(d.ghi_chu)}</textarea>`, "pd")}
    <div class="gbox"><button class="fold2" data-act="set" data-k="more" data-v="${!d.more}">Tuỳ chọn thêm<small>${daDat && !d.more ? daDat + " đã đặt" : ""}</small><span class="mui ${d.more ? "on" : ""}">${chev()}</span></button>${d.more ? `<div class="fold-in more-box">${tuyChon}</div>` : ""}</div></div>
    ${xong(add ? "Lưu" : "Lưu thay đổi")}`);
  sheet.scrollTop = scroll;
  for (const [t, c, f] of banh) ganBanh(t, c, f);
  // Nhóm mẫu đang chọn có thể nằm khuất bên phải: cuộn hàng nhóm tới nó.
  const chip = sheet.querySelector(".tpl-g .chip.on");
  if (chip) chip.parentElement.scrollLeft = Math.max(0, chip.offsetLeft - chip.parentElement.offsetLeft - 8);
}
/* Chọn nhãn phụ cho gói. Chưa chọn thì app đoán theo tên (hiện gợi ý). */
function nhanField(d) {
  const doan = d.nhan_phu ? "" : nhanCua({ ten: d.ten });
  return `<div class="field"><label>Nhãn gói${doan ? ` <span class="hint">· đang đoán: ${NHAN_PHU[doan]}</span>` : ""}</label><div class="hm-chips">${Object.entries(NHAN_PHU).map(([k, v]) =>
    `<button class="chip ${d.nhan_phu === k ? "on" : ""}" data-act="set" data-k="nhan_phu" data-v="${d.nhan_phu === k ? "" : k}">${v}</button>`).join("")}</div></div>`;
}
/* "9,99" (bàn phím iPhone tiếng Việt) hoặc "9.99" → 9.99. Ô USD là ô chữ để gõ được dấu phẩy. */
const soTien = (v) => Number(String(v ?? "").trim().replace(",", ".")) || 0;
/* Ô giá: số tiền + VNĐ/USD + ước tính. USD được đổi sang VNĐ theo tỷ giá trong Cài đặt khi làm báo cáo. */
function giaField(d, label) {
  const usd = d.tien_te === "USD";
  return `<div class="field"><label>${label} (${usd ? "USD" : "VNĐ"})</label>
    <div class="row"><input ${usd ? 'type="text" inputmode="decimal"' : 'type="number" inputmode="numeric"'} data-f="chi_phi" value="${esc(d.chi_phi)}" placeholder="0">
      <div class="seg w120">${[["", "VNĐ"], ["USD", "USD"]].map(([v, l]) => `<button class="${(d.tien_te || "") === v ? "on" : ""}" data-act="set" data-k="tien_te" data-v="${v}">${l}</button>`).join("")}</div></div>
    <div class="chips f"><button class="chip ${d.uoc_tinh ? "on" : ""}" data-act="set" data-k="uoc_tinh" data-v="${!d.uoc_tinh}">~ Số ước tính</button></div>
    ${usd ? `<div class="hint">${S.tyGia ? `≈ ${money(Math.round(soTien(d.chi_phi) * S.tyGia))} (1 USD = ${money(S.tyGia)})` : "Chưa có tỷ giá: đặt trong Cài đặt để báo cáo quy ra VNĐ."}</div>` : ""}</div>`;
}
/* "9:5", "09:05:00" → "09:05"; sai thì "" (không nhắc theo giờ). */
function chuanGio(v) {
  const m = String(v || "").trim().match(/^(\d{1,2}):(\d{2})/);
  return m && +m[1] < 24 && +m[2] < 60 ? pad(+m[1]) + ":" + m[2] : "";
}
function saveForm() {
  syncDraft();
  const d = draft, add = d.mode === "add";
  const fail = (m) => { d.err = m; drawForm(); };
  if (d.loai === "ghim") return saveGhim(d, add, fail);
  if (!String(d.ten).trim()) return fail("Hãy nhập tên.");
  if (d.loai !== "nhac") return saveNote(d, add, fail);
  if (d.am && !/^\s*\d{1,2}\s*\/\s*\d{1,2}\s*N?\s*$/i.test(d.ngay_am)) return fail("Ngày Âm lịch phải có dạng ngày/tháng, VD 15/11 hoặc 15/11N.");
  if (!d.am && !(d.trial && add) && !parseD(d.han)) return fail("Hãy chọn ngày.");
  const lap = lapCua(d), traGop = d.traGop && Number(d.chu_ky) > 0 && !d.am && !d.trial;
  if (lap === "tuy" && d.don_vi === "tuan" && !dsThu(d.lap_thu).length) return fail("Chọn ít nhất một thứ trong tuần.");
  const tongKy = Math.round(Number(d.tong_ky)), kyNay = String(d.ky_hien_tai ?? "").trim() === "" ? 1 : Math.round(Number(d.ky_hien_tai));
  if (traGop && !(tongKy >= 1 && tongKy <= 600)) return fail("Tổng số kỳ trả góp phải từ 1 đến 600.");
  if (traGop && !(kyNay >= 1 && kyNay <= tongKy)) return fail("Kỳ hiện tại phải từ 1 đến tổng số kỳ.");
  const lm = d.loai_muc || "", lmThat = lm || loaiMuc({ nhom: d.trial ? "sub" : d.nhom, chu_ky: d.chu_ky, don_vi: d.don_vi, kieu: d.kieu, loai_lich: d.am ? "am" : "duong" });
  if (d.link_huy && !safeUrl(d.link_huy)) return fail("Link trang hủy phải bắt đầu bằng https://");
  const p = {
    ten: String(d.ten).trim(), bieu_tuong: d.bieu_tuong, chi_phi: soTien(d.chi_phi), ghi_chu: String(d.ghi_chu).trim(), link_huy: String(d.link_huy).trim(),
    hang_muc: String(d.hang_muc || "").trim() || (add ? NHOM_HM[d.trial ? "sub" : d.nhom] || "" : ""), mau: d.mau || "",
    // Dùng thử: để máy chủ tự nhắc trước 2 ngày.
    nhac_truoc: (d.trial && add) || String(d.nhac_truoc ?? "").trim() === "" ? "" : Math.max(0, Math.min(3650, Math.round(Number(d.nhac_truoc)) || 0)),
    gio_nhac: chuanGio(d.gio_nhac),
    moc_nhac: chuanMoc(d.moc_nhac), khong_tinh_bc: !!d.khong_tinh_bc, kieu_tru: d.kieu_tru || "", tien_te: d.tien_te === "USD" ? "USD" : "", uoc_tinh: !!d.uoc_tinh,
    nhan_phu: d.trial || d.nhom === "sub" ? d.nhan_phu || "" : "",
    loai_muc: lm, khan_cap: lmThat === "nhac" && !d.trial && !!d.khan_cap,
    lap_thu: !d.am && lap === "tuy" && d.don_vi === "tuan" ? dsThu(d.lap_thu).join(",") : "",
    lap_cuoi_thang: !d.am && lap === "tuy" && d.don_vi === "thang" && !!d.lap_cuoi_thang,
    tong_ky: traGop ? tongKy : "", ky_hien_tai: traGop ? kyNay : "",
  };
  p.nhac_truoc_phut = p.gio_nhac ? Math.max(0, Math.min(PHUT_NHAC_MAX, Math.round(phutTruocApp(d)) || 0)) : "";
  if (String(d.moc_nhac || "").trim() && !p.moc_nhac) return fail("Mốc nhắc là các số ngày cách nhau bằng dấu phẩy, VD 7,1,0.");
  if (d.trial && add) {
    Object.assign(p, { trial: true, nhom: "sub", so_ngay_thu: Number(d.so_ngay_thu) || 7, ngay_dang_ky: d.ngay_dang_ky || iso(today()) });
  } else {
    Object.assign(p, { nhom: d.trial ? "sub" : d.nhom, chu_ky: Math.max(0, Number(d.chu_ky) || 0), don_vi: d.don_vi, loai_lich: d.am ? "am" : "duong" });
    if (d.am) Object.assign(p, { ngay_am: d.ngay_am.replace(/\s/g, "").toUpperCase(), kieu: "lich" });
    else Object.assign(p, { kieu: d.kieu, han: d.han });
  }
  closeSheet();
  if (add) {
    const han = p.trial ? iso(addDays(parseD(p.ngay_dang_ky) || today(), p.so_ngay_thu)) : p.han || null;
    const preview = { ...p, kieu: p.kieu || "lich", chu_ky: p.chu_ky ?? 1, don_vi: p.don_vi || "thang", han, trial: !!p.trial, trang_thai: "chay", nhac_truoc: p.nhac_truoc === "" ? null : p.nhac_truoc,
      nhac_truoc_phut: p.nhac_truoc_phut === "" ? null : p.nhac_truoc_phut, loai_muc: lmThat, loai_muc_dat: lm,
      tong_ky: p.tong_ky === "" ? null : p.tong_ky, ky_hien_tai: p.ky_hien_tai === "" ? null : p.ky_hien_tai };
    enqueue({ action: "add", params: p, preview, label: p.ten }, 0);
    S.tab = "home";
    render();
    flush();
    return;
  }
  // Sửa: chỉ gửi trường đã đổi (gửi "han" sẽ đặt lại ngày mốc của mục Cố định).
  const o = d.orig, ch = { id: d.id };
  for (const k of ["ten", "bieu_tuong", "chi_phi", "ghi_chu", "link_huy", "nhom", "chu_ky", "don_vi", "loai_lich", "kieu", "ngay_am", "han", "hang_muc", "mau", "nhac_truoc", "gio_nhac",
    "nhac_truoc_phut", "moc_nhac", "khong_tinh_bc", "kieu_tru", "tien_te", "uoc_tinh", "nhan_phu", "loai_muc", "khan_cap", "lap_thu", "lap_cuoi_thang", "tong_ky", "ky_hien_tai"]) {
    const cu = k === "nhac_truoc_phut" ? (o.gio_nhac ? o[k] || 0 : "") : k === "loai_muc" ? o.loai_muc_dat || "" : o[k];
    const cuS = typeof p[k] === "boolean" ? String(!!cu) : String(cu ?? "");
    if (p[k] !== undefined && String(p[k]) !== cuS) ch[k] = p[k];
  }
  if (Object.keys(ch).length === 1) return;
  const preview = { ...ch };
  delete preview.id;
  if (ch.ngay_am || ch.loai_lich === "am") preview.han = null; // backend tính lại
  if ("nhac_truoc" in ch) preview.nhac_truoc = ch.nhac_truoc === "" ? null : ch.nhac_truoc;
  if ("nhac_truoc_phut" in ch) preview.nhac_truoc_phut = ch.nhac_truoc_phut === "" ? null : ch.nhac_truoc_phut;
  if ("loai_muc" in ch) { preview.loai_muc_dat = ch.loai_muc; preview.loai_muc = lmThat; }
  if ("tong_ky" in ch) preview.tong_ky = ch.tong_ky === "" ? null : ch.tong_ky;
  if ("ky_hien_tai" in ch) preview.ky_hien_tai = ch.ky_hien_tai === "" ? null : ch.ky_hien_tai;
  enqueue({ action: "edit", itemId: d.id, params: ch, preview, label: p.ten }, 0);
  flush();
}

/* Ghi chú (thẻ mốc cứng) và khoản chi lẻ (chỉ vào Lịch sử). */
function saveNote(d, add, fail) {
  const ngay = d.ngay || iso(today());
  if (!parseD(ngay)) return fail("Hãy chọn ngày.");
  if (d.loai === "chi" && !(Number(d.chi_phi) > 0)) return fail("Hãy nhập số tiền.");
  const hm = String(d.hang_muc || "").trim(), xe = HM_XE.includes(hm);
  const km = xe ? soKm(d.so_km) : null, gap = xe ? soKm(d.khoang_km) : null;
  const p = { ten: String(d.ten).trim(), chi_phi: Number(d.chi_phi) || 0, ghi_chu: String(d.ghi_chu).trim(), hang_muc: hm,
    nhom: nhomTheoHangMuc(hm || hangMuc({ ten: d.ten, ghi_chu: d.ghi_chu })), ngay, so_km: km ?? "" };
  closeSheet();
  if (d.loai === "chi") {
    enqueue({ action: "chi_tieu", params: p, preview: null, label: p.ten }, 0);
    flush();
    return;
  }
  Object.assign(p, { kieu: "ghi", bieu_tuong: d.bieu_tuong, khoang_km: gap ?? "" });
  if (add) {
    const preview = { ...p, han: null, ngay_moc: ngay, chu_ky: 0, trial: false, trang_thai: "chay", so_km: km, khoang_km: gap };
    enqueue({ action: "add", params: p, preview, label: p.ten }, 0);
    S.tab = "home"; render(); flush();
    return;
  }
  const o = d.orig, ch = { id: d.id };
  const cu = { ...o, ngay: o.ngay_moc };
  for (const k of ["ten", "bieu_tuong", "chi_phi", "ghi_chu", "hang_muc", "nhom", "ngay", "so_km", "khoang_km"]) {
    if (String(p[k] ?? "") !== String(cu[k] ?? "")) ch[k] = p[k];
  }
  if (Object.keys(ch).length === 1) return;
  const preview = { ...ch };
  delete preview.id;
  if (ch.ngay) { preview.ngay_moc = ch.ngay; delete preview.ngay; }
  if ("so_km" in ch) preview.so_km = km;
  if ("khoang_km" in ch) preview.khoang_km = gap;
  enqueue({ action: "edit", itemId: d.id, params: ch, preview, label: p.ten }, 0);
  flush();
}

/* ================= Sao lưu, Nhập dữ liệu, Lịch iCal, Phím tắt, Telegram & Đăng xuất ================= */
/* TIEN-ICH-3C-BAT-DAU */
const TELEGRAM_BOT = ""; // tên bot (không có @), điền ở Phase 5
const NHAP_LO_MAX = 1000;
const ICAL_URL_RE = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[A-Za-z0-9._%+@=-]+\/[A-Za-z0-9._%-]+\/(basic|full)\.ics$/;

function taoLinkTelegram(token, botName = TELEGRAM_BOT) {
  const b = String(botName || "").trim().replace(/^@/, "");
  const t = String(token || "").trim();
  return b && t ? `https://t.me/${b}?start=${encodeURIComponent(t)}` : "";
}

/* Lịch công khai của Google, ai cũng dùng được, không phải chìa khóa riêng: thêm bằng một chạm. */
const ICAL_NGAY_LE_VN = "https://calendar.google.com/calendar/ical/vi.vietnamese%23holiday%40group.v.calendar.google.com/public/basic.ics";
const TEN_NGAY_LE_VN = "Ngày lễ ở Việt Nam";
/* Dán từ điện thoại hay dính dấu cách / xuống dòng: bỏ hết khoảng trắng. */
const chuanUrlIcal = (u) => String(u || "").replace(/\s+/g, "");
/* Trả "" nếu dùng được, ngược lại là lời giải thích dễ hiểu cho người dùng cuối. */
function kiemTraUrlIcal(u) {
  const s = chuanUrlIcal(u);
  if (!s) return "Hãy dán đường dẫn đã chép từ Google Calendar.";
  if (s.length > 500) return "Đường dẫn quá dài (tối đa 500 ký tự).";
  if (!/^https?:\/\//i.test(s) && s.includes("@")) {
    return "Đây là Mã lịch. Hãy chép mục «Địa chỉ bí mật ở định dạng iCal» nằm ngay bên dưới.";
  }
  if (/calendar\.google\.com\/calendar\/embed/i.test(s) || s.includes("<iframe")) {
    return "Đây là Mã nhúng. Hãy chép mục «Địa chỉ bí mật ở định dạng iCal» nằm phía dưới.";
  }
  if (!/^https:\/\/calendar\.google\.com\//i.test(s)) return "Đường dẫn này không phải của Google Calendar.";
  if (!/\/calendar\/ical\//i.test(s)) {
    return "Đây là đường dẫn trang Google Calendar, chưa phải địa chỉ lịch. Hãy chép mục «Địa chỉ bí mật ở định dạng iCal».";
  }
  if (s.includes("..") || !ICAL_URL_RE.test(s)) {
    return "Đường dẫn bị thiếu hoặc thừa ký tự. Hãy bấm biểu tượng chép trong Google Calendar rồi dán lại.";
  }
  return "";
}
/* Tên mặc định khi người dùng không đặt (tên thật của lịch vẫn hiện ở từng sự kiện sau khi đồng bộ). */
function tenTuUrlIcal(u) {
  let id = "";
  try { id = decodeURIComponent((chuanUrlIcal(u).match(/\/calendar\/ical\/([^/]+)\//) || [])[1] || ""); } catch { /* bỏ qua */ }
  if (id.includes("#holiday@")) return "Ngày lễ";
  if (id.includes("#contacts@")) return "Sinh nhật";
  if (id.endsWith("@group.calendar.google.com")) return "Lịch Google phụ";
  if (id.includes("@")) return "Lịch Google chính";
  return "Lịch Google";
}

async function sha256HexApp(str) {
  const buf = new TextEncoder().encode(String(str));
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

function thuTuHopLe(v) {
  if (typeof v === "boolean" || (typeof v === "object" && v !== null)) return false;
  const s = String(v ?? "").trim();
  return /^[0-9]{1,18}$/.test(s) && !/^0+$/.test(s);
}

function sayBk(t) {
  S.bkMsg = t;
  const m = $("#bkMsg");
  if (m) {
    m.textContent = t; // khoảng đệm do .bk-msg:not(:empty) trong app.css lo
  }
}

/* 1. Xuất toàn bộ (.json) qua RPC xuat_tat_ca — không xuất bản thiếu từ cache khi mất mạng. */
async function backup() {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    const msg = "Cần có mạng để xuất đầy đủ";
    sayBk(msg);
    toast(msg);
    return null;
  }
  sayBk("Đang tải toàn bộ dữ liệu từ máy chủ…");
  let data;
  try {
    data = await rpc("xuat_tat_ca", {}, 120000);
  } catch (e) {
    if (e && e.auth) return null;
    const msg = e && e.network ? "Cần có mạng để xuất đầy đủ" : ("Xuất dữ liệu lỗi: " + e.message);
    sayBk(msg);
    toast(msg);
    return null;
  }
  const uid = userHienTai() && userHienTai().id;
  const out = {
    ...data,
    thao_tac_chua_gui: opsCuaUid(uid).map((o) => ({ action: o.action, params: o.params })),
  };
  if (typeof Blob !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function" && typeof document !== "undefined") {
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `canh-han-2-sao-luu-${iso(today())}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  sayBk(`Đã xuất đầy đủ: ${(out.items || []).length} mục, ${(out.history || []).length} dòng lịch sử.`);
  return out;
}

/* 2. Nhập dữ liệu theo lô (nhap_du_lieu): phân tích, chặn trùng tài khoản hiện tại, tính gui_luc, tuần tự 6 bước. */
async function chuanBiNhapDuLieu(textFile, tenFile = "") {
  const raw = String(textFile ?? "");
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("File không đúng định dạng JSON.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Nội dung file sao lưu không hợp lệ.");
  }
  if (data.version !== 11 && data.version !== 12) {
    throw new Error("Chỉ nhận file sao lưu Canh Hạn có version 11 hoặc 12.");
  }

  const rawItems = Array.isArray(data.items) ? data.items : [];
  const rawHistory = Array.isArray(data.history) ? data.history : [];
  const rawGhim = Array.isArray(data.ghim) ? data.ghim : [];
  const rawMau = Array.isArray(data.mau) ? data.mau : [];
  const rawEvents = Array.isArray(data.events) ? data.events : [];
  const settings = data.settings && typeof data.settings === "object" && !Array.isArray(data.settings)
    ? data.settings
    : {};

  // Chặn nhập lại chính file vừa xuất từ tài khoản đang đăng nhập
  const curIds = new Set((S.items || []).map((x) => String((x && x.id) ?? "").trim()).filter(Boolean));
  for (const it of rawItems) {
    const id = String((it && it.id) ?? "").trim();
    if (id && curIds.has(id)) {
      throw new Error("File này được xuất từ chính tài khoản đang dùng, nhập lại sẽ nhân đôi dữ liệu.");
    }
  }

  // Chuẩn bị items: bỏ qua mục không có id (đếm boQuaItems), tính sẵn gui_luc cho mục đang chạy có gio_nhac + han
  const items = [];
  let boQuaItems = 0;
  for (const it of rawItems) {
    if (!it || typeof it !== "object") { boQuaItems++; continue; }
    const id = String(it.id ?? "").trim();
    if (!id) { boQuaItems++; continue; }
    const r = { ...it, id };
    if (data.version === 12 || r.legacy_id === "") r.legacy_id = id;
    const tt = String(r.trang_thai || "chay").trim() || "chay";
    if (tt === "chay" && r.gio_nhac && r.han) {
      r.gui_luc = tinhGuiLucApp({ ...r, trang_thai: "chay" });
    }
    items.push(r);
  }

  // Kiểm tra dòng lịch sử thiếu thu_tu nguyên dương
  const dongSai = rawHistory.findIndex((h) => !h || !thuTuHopLe(h.thu_tu));
  const loiHistory = dongSai >= 0
    ? `Dòng lịch sử thứ ${dongSai + 1} thiếu số thứ tự (thu_tu) nguyên dương.`
    : "";

  const batchId = "imp_" + (await sha256HexApp(raw)).slice(0, 32);
  const chuaGui = Array.isArray(data.thao_tac_chua_gui) ? data.thao_tac_chua_gui.length : 0;

  return {
    tenFile,
    version: data.version,
    batchId,
    settings,
    items,
    boQuaItems,
    history: rawHistory,
    loiHistory,
    ghim: rawGhim,
    mau: rawMau,
    events: rawEvents,
    chuaGui,
  };
}

function tomTatDaNhap(d) {
  const phan = [
    d.items ? `${d.items} mục` : "",
    d.history ? `${d.history} dòng lịch sử` : "",
    d.ghim ? `${d.ghim} ghi chú nhanh` : "",
    d.mau ? `${d.mau} mẫu` : "",
    d.events ? `${d.events} sự kiện` : "",
  ].filter(Boolean);
  return phan.length ? phan.join(", ") : (d.settings ? "cài đặt" : "chưa có dòng mới");
}

async function thucHienNhapDuLieu(plan, onProgress = () => {}) {
  if (!plan || !plan.batchId) throw new Error("Thiếu thông tin lô nhập dữ liệu.");
  if (plan.loiHistory || !(plan.history || []).every((h) => h && thuTuHopLe(h.thu_tu))) {
    throw new Error(plan.loiHistory || "File sao lưu lỗi: có dòng lịch sử thiếu thu_tu nguyên dương.");
  }

  const daNhap = { settings: 0, items: 0, history: 0, ghim: 0, mau: 0, events: 0 };
  let buocHienTai = "cài đặt";

  try {
    onProgress("Đang nhập cài đặt…");
    const rSet = await rpc("nhap_du_lieu", {
      p_batch_id: plan.batchId,
      p_loai: "settings",
      p_rows: plan.settings || {},
    }, 120000);
    daNhap.settings += Number(rSet && rSet.da_nhap) || 0;

    const cacBuoc = [
      ["items", "mục", plan.items || []],
      ["history", "lịch sử", plan.history || []],
      ["ghim", "ghi chú nhanh", plan.ghim || []],
      ["mau", "mẫu", plan.mau || []],
      ["events", "sự kiện", plan.events || []],
    ];

    for (const [loai, nhan, ds] of cacBuoc) {
      if (!ds.length) continue;
      const tongLo = Math.ceil(ds.length / NHAP_LO_MAX);
      for (let i = 0; i < tongLo; i++) {
        buocHienTai = `${nhan} (${i + 1}/${tongLo})`;
        onProgress(`Đang nhập ${nhan} ${i + 1}/${tongLo}…`);
        const lo = ds.slice(i * NHAP_LO_MAX, (i + 1) * NHAP_LO_MAX);
        const r = await rpc("nhap_du_lieu", {
          p_batch_id: plan.batchId,
          p_loai: loai,
          p_rows: lo,
        }, 120000);
        daNhap[loai] += Number(r && r.da_nhap) || 0;
      }
    }
  } catch (e) {
    throw Object.assign(
      new Error(`Lỗi ở bước ${buocHienTai}: ${e.message}. Đã nhập: ${tomTatDaNhap(daNhap)}. Nhập lại cùng file là an toàn (không bị trùng).`),
      { da_nhap: daNhap, buoc_loi: buocHienTai, cause: e }
    );
  }

  onProgress("Đang làm mới dữ liệu…");
  await refresh(true);
  await loadHistory(true);
  return { ok: true, batch_id: plan.batchId, da_nhap: daNhap, bo_qua_items: plan.boQuaItems || 0 };
}

function chonFileNhap() {
  const el = document.getElementById("fileNhap");
  if (!el) return;
  el.value = "";
  el.click();
}

async function xuLyFileNhap(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const plan = await chuanBiNhapDuLieu(text, file.name || "");
    if (plan.loiHistory) throw new Error(plan.loiHistory);
    keHoachNhap = plan;
    moHopXacNhanNhap(plan);
  } catch (e) {
    keHoachNhap = null;
    sayBk("Không nhập được: " + e.message);
    toast(e.message);
  }
}

function moHopXacNhanNhap(plan, trangThai = "", loi = false, xong = false) {
  openSheet(`<div class="sh-top"><h3>Nhập từ file sao lưu</h3><button class="txt-b" data-act="dongSheet">${xong ? "Xong" : "Hủy"}</button></div>
    ${plan.tenFile ? `<div class="sub-t">${esc(plan.tenFile)} · định dạng v${plan.version}</div>` : ""}
    ${gbox(
      kvRow("Mục việc & ghi chú", `${plan.items.length} mục${plan.boQuaItems ? ` (bỏ qua ${plan.boQuaItems} mục thiếu mã)` : ""}`)
      + kvRow("Lịch sử thực hiện", `${plan.history.length} dòng`)
      + kvRow("Ghi chú nhanh", `${plan.ghim.length} ghi chú`)
      + kvRow("Mẫu tự lưu", `${plan.mau.length} mẫu`)
      + kvRow("Sự kiện", `${plan.events.length} sự kiện`)
    )}
    ${plan.chuaGui ? `<div class="warn-box">Lưu ý: lúc xuất file còn ${plan.chuaGui} thao tác chưa gửi lên máy chủ.</div>` : ""}
    ${trangThai ? `<div class="auth-msg ${loi ? "err" : ""} mt12 mb0" id="nhapMsg">${esc(trangThai)}</div>` : `<div id="nhapMsg" class="hint mt10">Dữ liệu sẽ được nhập vào tài khoản đang đăng nhập. Nếu bị ngắt mạng giữa chừng, bạn có thể chọn lại đúng file này để nhập tiếp mà không bị nhân đôi.</div>`}
    ${xong ? `<div class="nut-c"><button class="btn-p" data-act="dongSheet">Hoàn tất</button></div>` : `<div class="g-nut mt14"><button class="btn-s" data-act="dongSheet" id="nhapHuy">Hủy</button><button class="btn-p" data-act="xacNhanNhap" id="nhapChay">Nhập dữ liệu</button></div>`}`);
}

async function bamXacNhanNhap() {
  const plan = keHoachNhap;
  if (!plan || plan._busy) return;
  plan._busy = true;
  const nutChay = $("#nhapChay"), nutHuy = $("#nhapHuy");
  if (nutChay) { nutChay.disabled = true; nutChay.textContent = "Đang nhập…"; }
  if (nutHuy) nutHuy.disabled = true;
  const capNhat = (t) => {
    const m = $("#nhapMsg");
    if (m) { m.className = "auth-msg mt10 mb0"; m.textContent = t; }
  };
  try {
    const kq = await thucHienNhapDuLieu(plan, capNhat);
    const d = kq.da_nhap;
    const msg = `Đã nhập xong: ${d.items} mục${kq.bo_qua_items ? ` (bỏ qua ${kq.bo_qua_items})` : ""}, ${d.history} dòng lịch sử, ${d.ghim} ghi chú nhanh, ${d.mau} mẫu, ${d.events} sự kiện.`;
    keHoachNhap = null;
    sayBk(msg);
    moHopXacNhanNhap(plan, msg, false, true);
  } catch (e) {
    plan._busy = false;
    sayBk(e.message);
    moHopXacNhanNhap(plan, e.message, true, false);
  }
}

/* 3. Lịch Google qua địa chỉ iCal bí mật (.ics) — không lưu link thô ở client, không trả lại sau khi lưu. */
function tgDongBoTxt(isoStr) {
  if (!isoStr) return "Chờ đồng bộ lần đầu…";
  const d = new Date(isoStr);
  return isNaN(d.getTime()) ? "Đã đồng bộ" : `Cập nhật lúc ${pad(d.getHours())}:${pad(d.getMinutes())} ${dm(d)}`;
}

function openLichGG() {
  ICAL_UI.msg = "";
  ICAL_UI.err = false;
  ICAL_UI.busy = false;
  veLichGG();
}

function veLichGG() {
  const feeds = S.icalFeeds || [];
  const dis = ICAL_UI.busy ? "disabled" : "";
  const dsHTML = feeds.length
    ? feeds.map((f) => `<div class="ical-row"><div class="im"><b>${esc(f.name || "Lịch Google")}</b>${
        f.last_error
          ? `<small class="err">Lỗi: ${esc(f.last_error)}</small>`
          : `<small>${esc(tgDongBoTxt(f.synced_at))}</small>`
      }</div><button class="btn-s red wa nut-nho" data-act="icalXoa" data-id="${esc(f.id)}" ${dis}>Xóa</button></div>`).join("")
    : `<div class="g-empty">Chưa gắn lịch Google nào.</div>`;

  const dangCo = feeds.length
    ? `${gbox(dsHTML)}
    <div class="ical-nut">
      <button class="btn-s m0" data-act="icalSync" ${dis}>${ICAL_UI.busy ? "Đang xử lý…" : "Đồng bộ ngay"}</button>
    </div>
    ${gbox(`<div class="sw-r"><div><b>Nhắc sinh nhật từ lịch Google</b><small>Nhắc trước 1 ngày và đúng ngày lúc 8:00 sáng</small></div>
      <button class="iosw ${S.nhacSn !== false ? "on" : ""}" data-act="nhacSn" role="switch" aria-checked="${S.nhacSn !== false}" aria-label="Nhắc sinh nhật từ lịch Google"><i></i></button></div>`, "pd")}
    ${gh3("Thêm lịch khác")}`
    : "";
  openSheet(`<div class="sh-top"><h3>Lịch Google</h3><button class="txt-b acc" data-act="veCaiDat">Xong</button></div>
    ${feeds.length ? "" : `<div class="sub-t mb12">Sự kiện và sinh nhật trong Google Calendar sẽ hiện trong Canh Hạn, tự cập nhật mỗi 30 phút. Chỉ cần làm một lần.</div>`}
    ${dangCo}
    ${coNgayLeVN() ? "" : gbox(`<div class="sw-r"><div><b>${TEN_NGAY_LE_VN}</b><small>Tết, lễ, ngày kỷ niệm · thêm bằng một chạm, không cần chép gì</small></div>
      <button class="btn-s wa m0 nut-vua" data-act="icalNgayLe" ${dis}>Thêm</button></div>`, "pd")}
    ${coNgayLeVN() ? "" : gh3("Lịch của bạn trên Google")}
    <div class="gbox pd">
      <ol class="ical-buoc">
        <li>Bấm nút dưới để mở cài đặt Google Calendar.
          <a class="btn-s ical-mo" href="https://calendar.google.com/calendar/r/settings" target="_blank" rel="noopener noreferrer">Mở cài đặt Google Calendar ↗</a>
          <small>Trên iPhone, nếu nó mở app Google Calendar hoặc trang rút gọn: mở bằng Safari, bấm <b>aA</b> → <b>Yêu cầu trang web cho máy tính</b>. Làm trên máy tính sẽ nhanh hơn.</small></li>
        <li>Ở cột trái, mục <b>Cài đặt cho lịch của tôi</b>, bấm vào tên lịch muốn xem.</li>
        <li>Kéo xuống phần <b>Tích hợp lịch</b>, tìm <b>Địa chỉ bí mật ở định dạng iCal</b> và bấm biểu tượng chép bên cạnh.</li>
        <li>Quay lại đây, bấm <b>Dán</b>.</li>
      </ol>
      <div class="field"><label>Đường dẫn đã chép</label><div class="ical-dan"><input id="icalUrl" type="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://calendar.google.com/calendar/ical/…" ${dis}><button class="btn-s" data-act="icalDan" ${dis}>Dán</button></div>
        <small id="icalKiem" class="ical-kiem"></small></div>
      <div class="field"><label>Tên gọi (không bắt buộc)</label><input id="icalName" placeholder="VD: Lịch gia đình" maxlength="80" ${dis}></div>
      ${ICAL_UI.msg ? `<div class="auth-msg ${ICAL_UI.err ? "err" : ""} mt10 mb0">${esc(ICAL_UI.msg)}</div>` : ""}
      <button class="btn-p mt12" data-act="icalThem" ${dis}>Thêm lịch</button>
    </div>
    <div class="hint mt10">Đường dẫn này như chìa khóa xem lịch của bạn: đừng gửi cho ai. Sau khi lưu, nó được cất kín trên máy chủ và không hiện lại.</div>`);
  ICAL_UI.mo = true;
  const o = $("#icalUrl");
  if (o && typeof o.addEventListener === "function") o.addEventListener("input", () => kiemNhanhIcal());
}

/* Kiểm ngay khi dán/gõ để người dùng biết chép đúng chưa, không phải đợi bấm Thêm. */
function kiemNhanhIcal() {
  const o = $("#icalUrl"), k = $("#icalKiem");
  if (!o || !k) return;
  const v = chuanUrlIcal(o.value);
  if (!v) { k.textContent = ""; k.className = "ical-kiem"; return; }
  const loi = kiemTraUrlIcal(v);
  k.textContent = loi || "✓ Đúng đường dẫn. Bấm Thêm lịch.";
  k.className = "ical-kiem " + (loi ? "err" : "ok");
}

async function danUrlIcal() {
  const o = $("#icalUrl");
  if (!o) return;
  try {
    const t = await navigator.clipboard.readText();
    o.value = chuanUrlIcal(t);
    kiemNhanhIcal();
  } catch {
    const k = $("#icalKiem");
    if (k) { k.textContent = "Không đọc được nội dung đã chép. Hãy chạm giữ vào ô trên rồi chọn Dán."; k.className = "ical-kiem err"; }
    try { o.focus(); } catch { /* bỏ qua */ }
  }
}

const ICAL_CACH_MS = 30000;
async function dongBoLichNgay(tuSauKhiThem = false) {
  let daDongBoNgay = false;
  try {
    const r = await goiPush("/dong-bo-lich", {});
    daDongBoNgay = !!(r && r.ok);
  } catch {
    daDongBoNgay = false;
  }
  await refresh(true);
  ICAL_UI.busy = false;
  ICAL_UI.err = false;
  ICAL_UI.msg = daDongBoNgay
    ? (tuSauKhiThem ? "Đã thêm và đồng bộ lịch thành công." : "Đã đồng bộ lịch Google mới nhất.")
    : (tuSauKhiThem ? "Đã lưu lịch. Lịch sẽ tự cập nhật trong vòng 30 phút." : "Lịch sẽ tự cập nhật trong vòng 30 phút.");
  if (ICAL_UI.mo && sheet.classList.contains("on")) veLichGG();
  return daDongBoNgay;
}

async function themIcalFeed() {
  if (ICAL_UI.busy) return;
  const nameEl = $("#icalName"), urlEl = $("#icalUrl");
  const url = chuanUrlIcal(urlEl && urlEl.value);
  const name = String((nameEl && nameEl.value) || "").trim() || tenTuUrlIcal(url);
  const loiSoBo = kiemTraUrlIcal(url);
  if (loiSoBo) {
    ICAL_UI.err = true;
    ICAL_UI.msg = loiSoBo;
    veLichGG();
    return;
  }
  // Xóa ngay ô nhập URL khỏi DOM trước khi chờ mạng để không giữ chuỗi bí mật lâu hơn cần thiết
  if (urlEl) urlEl.value = "";
  if (nameEl) nameEl.value = "";
  await luuIcalFeed(name, url);
}

/* Một chạm: lịch Ngày lễ ở Việt Nam (địa chỉ công khai của Google). */
async function themNgayLeVN() {
  if (ICAL_UI.busy || coNgayLeVN()) return;
  await luuIcalFeed(TEN_NGAY_LE_VN, ICAL_NGAY_LE_VN);
}
const coNgayLeVN = () => (S.icalFeeds || []).some((f) => f && f.name === TEN_NGAY_LE_VN);

async function luuIcalFeed(name, url) {
  ICAL_UI.busy = true;
  ICAL_UI.err = false;
  ICAL_UI.msg = "Đang lưu lịch…";
  veLichGG();
  try {
    await rpc("luu_ical_feed", { p_name: name, p_url: url });
    await dongBoLichNgay(true);
  } catch (e) {
    ICAL_UI.busy = false;
    ICAL_UI.err = true;
    ICAL_UI.msg = e.message;
    if (ICAL_UI.mo && sheet.classList.contains("on")) veLichGG();
  }
}

async function xoaIcalFeed(feedId) {
  if (!feedId || ICAL_UI.busy) return;
  const f = (S.icalFeeds || []).find((x) => x.id === feedId);
  if (typeof confirm === "function" && !confirm(`Xóa lịch “${(f && f.name) || feedId}”?`)) return;
  ICAL_UI.busy = true;
  ICAL_UI.err = false;
  ICAL_UI.msg = "Đang xóa lịch…";
  veLichGG();
  try {
    await rpc("xoa_ical_feed", { p_feed_id: feedId });
    await refresh(true);
    ICAL_UI.busy = false;
    ICAL_UI.msg = "Đã xóa lịch.";
    if (ICAL_UI.mo && sheet.classList.contains("on")) veLichGG();
  } catch (e) {
    ICAL_UI.busy = false;
    ICAL_UI.err = true;
    ICAL_UI.msg = e.message;
    if (ICAL_UI.mo && sheet.classList.contains("on")) veLichGG();
  }
}

function batTatNhacSn() {
  S.nhacSn = !(S.nhacSn !== false);
  saveCache();
  enqueue({ action: "dat_cai_dat", params: { nhac_sn: S.nhacSn }, preview: null, label: "Nhắc sinh nhật Google" }, 0);
  toast(S.nhacSn ? "Đã bật nhắc sinh nhật từ lịch Google" : "Đã tắt nhắc sinh nhật từ lịch Google");
  if (ICAL_UI.mo && sheet.classList.contains("on")) veLichGG();
  else render();
  flush();
}

/* 4. Khóa Phím tắt iPhone — chỉ hiện MỘT LẦN trong hộp tạm, đóng hộp là xóa sạch khỏi bộ nhớ. */
async function sinhKhoaPhimTat() {
  if (S.coPhimTat && typeof confirm === "function" && !confirm("Tạo khóa mới? Khóa cũ sẽ ngừng hoạt động ngay.")) return;
  S.ptMsg = "Đang tạo khóa…";
  render();
  try {
    const r = await rpc("tao_khoa_phim_tat");
    S.ptMsg = "";
    S.coPhimTat = true;
    saveCache();
    moHopKhoaPhimTat(r && r.shortcut_key ? String(r.shortcut_key) : "");
    await refresh(true);
  } catch (e) {
    S.ptMsg = "Không tạo được khóa: " + e.message;
    toast(S.ptMsg);
    render();
  }
}

function moHopKhoaPhimTat(rawKey) {
  openSheet(`<div class="sh-top"><h3>Khóa Phím tắt iPhone</h3><button class="txt-b" data-act="veCaiDat">Đóng</button></div>
    <div class="warn-box"><b>Chỉ hiện một lần:</b> Máy chủ chỉ lưu mã băm một chiều của khóa này. Đóng hộp là không thể xem lại — hãy sao chép ngay vào Phím tắt trên iPhone.</div>
    <div class="code-box">${esc(rawKey)}</div>
    <div class="g-nut mt12">
      <button class="btn-p" data-act="copyBiMat">Sao chép khóa</button>
      <button class="btn-s" data-act="veCaiDat">Đã lưu xong</button>
    </div>`);
  tamBiMatCopy = rawKey;
}

async function huyKhoaPhimTat() {
  if (typeof confirm === "function" && !confirm("Xóa khóa Phím tắt hiện tại? Phím tắt trên iPhone sẽ ngừng hoạt động.")) return;
  S.ptMsg = "Đang xóa khóa…";
  render();
  try {
    await rpc("xoa_khoa_phim_tat");
    S.ptMsg = "Đã xóa khóa.";
    S.coPhimTat = false;
    saveCache();
    toast("Đã xóa khóa Phím tắt");
    await refresh(true);
  } catch (e) {
    S.ptMsg = "Lỗi xóa khóa: " + e.message;
    toast(S.ptMsg);
    render();
  }
}

/* 5. Liên kết kênh dự phòng Telegram — tạo mã 15 phút, mở t.me/<bot>?start=... hoặc chép /start ... */
function sayTg(t) { S.tgMsg = t; const m = $("#tgMsg"); if (m) m.textContent = t; }

async function lienKetTelegram() {
  sayTg("Đang tạo mã liên kết…");
  try {
    const r = await rpc("tao_ma_telegram");
    sayTg("");
    const token = String((r && r.token) || "");
    moHopTelegram(token);
    await refresh(true);
  } catch (e) {
    sayTg("Không tạo được mã: " + e.message);
    toast("Telegram: " + e.message);
  }
}

function moHopTelegram(token, botName = TELEGRAM_BOT) {
  const link = taoLinkTelegram(token, botName);
  const lenh = `/start ${token}`;
  openSheet(`<div class="sh-top"><h3>Liên kết Telegram</h3><button class="txt-b" data-act="veCaiDat">Đóng</button></div>
    <div class="sub-t">Mã hết hạn sau 15 phút.</div>
    ${link
      ? `<a class="btn-p a-nut" href="${esc(link)}" target="_blank" rel="noopener">Mở Telegram để liên kết ↗</a>
         <div class="hint">Hoặc gửi thủ công lệnh sau cho bot trong Telegram:</div>
         <div class="code-box">${esc(lenh)}</div>
         <button class="btn-s" data-act="copyBiMat">Sao chép lệnh</button>`
      : `<p class="hint ical-nho">Mở bot Canh Hạn trong Telegram và gửi lệnh này:</p>
         <div class="code-box">${esc(lenh)}</div>
         <button class="btn-p" data-act="copyBiMat">Sao chép lệnh</button>`}
    <div class="nut-c mt12">
      <button class="txt-b acc" data-act="tgDaGui">Tôi đã gửi lệnh trong Telegram · Kiểm tra ngay</button>
    </div>`);
  tamBiMatCopy = lenh;
}

async function huyLienKetTelegram() {
  if (typeof confirm === "function" && !confirm("Hủy liên kết Telegram của tài khoản này?")) return;
  sayTg("Đang hủy liên kết…");
  try {
    await rpc("huy_telegram");
    S.coTelegram = false;
    saveCache();
    sayTg("Đã hủy liên kết Telegram.");
    toast("Đã hủy liên kết Telegram");
    await refresh(true);
  } catch (e) {
    sayTg("Lỗi hủy liên kết: " + e.message);
    toast(e.message);
  }
}

async function thuTelegram() {
  sayTg("Đang gửi tin Telegram thử…");
  try {
    const r = await goiPush("/thu-telegram", {});
    const msg = r && r.ok ? "Đã gửi tin Telegram thử." : ("Telegram lỗi: " + ((r && r.error) || "không rõ"));
    sayTg(msg);
    toast(msg);
  } catch (e) {
    sayTg("Telegram lỗi: " + e.message);
  }
}
/* TIEN-ICH-3C-HET */

/* MAT-KHAU-BAT-DAU */
const MK_UI = { busy: false, msg: "", err: false };
function moHopMatKhau() {
  const u = userHienTai();
  const dis = MK_UI.busy ? "disabled" : "";
  openSheet(`<div class="sh-top"><h3>Đổi mật khẩu</h3><button class="txt-b" data-act="veCaiDat">Đóng</button></div>
    <div class="sub-t">Nhập mật khẩu đang dùng để xác nhận là bạn. Đổi xong, máy này vẫn đăng nhập, các máy khác phải đăng nhập lại bằng mật khẩu mới. Quên mật khẩu thì đăng xuất, chọn "Quên mật khẩu?" ở màn đăng nhập.</div>
    <div class="gbox pd">
      <input type="email" autocomplete="username" value="${esc((u && u.email) || "")}" hidden readonly>
      <div class="field"><label>Mật khẩu hiện tại</label><input id="matKhauCu" type="password" autocomplete="current-password" placeholder="Mật khẩu đang dùng" ${dis}></div>
      <div class="field"><label>Mật khẩu mới</label><input id="matKhau1" type="password" autocomplete="new-password" placeholder="Ít nhất ${MAT_KHAU_TOI_THIEU} ký tự" ${dis}></div>
      <div class="field"><label>Nhập lại mật khẩu mới</label><input id="matKhau2" type="password" autocomplete="new-password" placeholder="Nhập lại để chắc chắn" ${dis}></div>
      ${MK_UI.msg ? `<div class="auth-msg ${MK_UI.err ? "err" : ""} mt10 mb0">${esc(MK_UI.msg)}</div>` : ""}
      <button class="btn-p mt12" data-act="luuMatKhau" ${dis}>${MK_UI.busy ? "Đang đổi…" : "Đổi mật khẩu"}</button>
    </div>`);
}
function moMatKhau() { Object.assign(MK_UI, { busy: false, msg: "", err: false }); moHopMatKhau(); }
async function luuMatKhau() {
  if (MK_UI.busy) return;
  const e0 = $("#matKhauCu"), e1 = $("#matKhau1"), e2 = $("#matKhau2");
  const cu = String((e0 && e0.value) || ""), mk1 = String((e1 && e1.value) || ""), mk2 = String((e2 && e2.value) || "");
  [e0, e1, e2].forEach((e) => { if (e) e.value = ""; });
  const loi = !cu ? "Hãy nhập mật khẩu hiện tại."
    : mk1.length < MAT_KHAU_TOI_THIEU ? `Mật khẩu mới cần ít nhất ${MAT_KHAU_TOI_THIEU} ký tự.`
    : mk1 !== mk2 ? "Hai lần nhập mật khẩu mới không khớp."
    : mk1 === cu ? "Mật khẩu mới phải khác mật khẩu đang dùng." : "";
  if (loi) { Object.assign(MK_UI, { msg: loi, err: true }); moHopMatKhau(); return false; }
  Object.assign(MK_UI, { busy: true, msg: "", err: false });
  moHopMatKhau();
  try {
    const u = userHienTai();
    await kiemMatKhauCu((u && u.email) || "", cu);
    await doiMatKhau(mk1);
    Object.assign(MK_UI, { busy: false, msg: "", err: false });
    closeSheet();
    toast("Đã đổi mật khẩu");
    return true;
  } catch (e) {
    Object.assign(MK_UI, { busy: false, msg: e.message, err: true });
    if (!e.auth) moHopMatKhau();
    return false;
  }
}
/* MAT-KHAU-HET */

/* Còn thao tác chưa gửi: hỏi Gửi rồi đăng xuất / Quay lại / Bỏ và đăng xuất (không mất dữ liệu vì bấm nhầm). */
function moHopDangXuat(phamVi) {
  const ds = opsCuaUid(userHienTai() && userHienTai().id);
  const dem = {};
  for (const o of ds) { const t = TEN_LENH[o.action] || o.action; dem[t] = (dem[t] || 0) + 1; }
  const loi = ds.filter((o) => o.state === "loi").length, guiDuoc = ds.length - loi;
  openSheet(`<h2>Còn ${ds.length} thao tác chưa gửi</h2>
    <div class="sub-t">${Object.entries(dem).map(([t, n]) => `${esc(t)}: ${n}`).join(" · ")}${loi ? ` · trong đó ${loi} thao tác máy chủ đã từ chối` : ""}. Đăng xuất bây giờ thì các thao tác này mất.</div>
    <div class="choice">
      ${guiDuoc ? `<button class="ok" data-act="dxGui" data-v="${esc(phamVi)}"><b>Gửi rồi đăng xuất</b><small>Cần có mạng. Gửi không hết thì không đăng xuất.${loi ? ` ${loi} thao tác máy chủ đã từ chối vẫn sẽ mất.` : ""}</small></button>` : ""}
      <button data-act="dongSheet"><b>Quay lại</b><small>Giữ nguyên, chưa đăng xuất.</small></button>
      <button data-act="dxBo" data-v="${esc(phamVi)}"><b class="c-rose">Bỏ thao tác và đăng xuất</b><small>${ds.length} thao tác sẽ mất hẳn.</small></button>
    </div>`);
}
async function guiRoiDangXuat(phamVi) {
  const uid = userHienTai() && userHienTai().id;
  closeSheet();
  for (const o of opsCuaUid(uid)) if (o.state === "wait" || o.state === "retry") { o.state = "wait"; o.sendAt = 0; }
  saveOps();
  toast("Đang gửi các thao tác chờ…");
  // Đang có lượt gửi khác thì flush() trả về ngay: chờ lượt đó xong (tối đa ~30 giây) rồi gửi.
  for (let i = 0; flushing && i < 300; i++) await new Promise((r) => setTimeout(r, 100));
  await flush();
  const con = opsCuaUid(uid).filter((o) => o.state !== "loi").length;
  if (con) { toast(`Còn ${con} thao tác chưa gửi được, chưa đăng xuất.`); moHopDangXuat(phamVi); return; }
  logout(phamVi, true);
}
/* phamVi "local": chỉ máy này (mặc định của Supabase khi không ghi là "global" = mọi máy, nên luôn ghi rõ). */
async function logout(phamVi = "local", boQuaChoGui = false) {
  const uDangXuat = userHienTai();
  const uidDangXuat = (uDangXuat && uDangXuat.id) || "";
  const cuaToi = opsCuaUid(uidDangXuat).length;
  if (cuaToi && !boQuaChoGui) return moHopDangXuat(phamVi);
  const phien = docPhien();
  if (pushState().on) await disablePush(true);
  if (phien && phien.access_token) {
    goiAuthRest("/auth/v1/logout?scope=" + (phamVi === "global" ? "global" : "local"), undefined, phien.access_token).catch(() => {});
  }
  [
    "ch2_auth",
    "ch2_cache",
    "ch2_hist",
    "ch2_push",
  ].forEach((k) => localStorage.removeItem(k));
  HIST = [];
  // Chỉ bỏ thao tác chờ của người đăng xuất; thao tác của người khác (phiên hết hạn) giữ lại cho họ gửi khi đăng nhập lại
  OPS = OPS.filter((o) => o.uid && o.uid !== uidDangXuat);
  if (OPS.length) saveOps(); else localStorage.removeItem("ch2_ops");
  Object.assign(S, {
    items: [], history: [], events: [], mau: [], gcal: [], gcalLuc: "", ghim: [],
    icalFeeds: [], coPhimTat: false, coTelegram: false,
    ver: "", histVer: "", histDu: "", syncedAt: 0, histAt: 0, err: "", daDongBo: false, tab: "settings",
  });
  Object.assign(AUTH_UI, { buoc: "", quen: false, busy: false, msg: "", err: false });
  localStorage.removeItem("ch2_quen_mk");
  closeSheet();
  lastHTML = "";
  render();
}
