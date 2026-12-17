"use strict";
/* Giao diện: vẽ danh sách, Báo cáo, Đăng nhập, Cài đặt, sheet và toast. Thứ tự nạp: nen.js → giao-dien.js → thao-tac.js → nhap-lieu.js → khoi-dong.js (dùng chung phạm vi toàn cục). */
(globalThis.CH_BAN = globalThis.CH_BAN || []).push("canh-han-v2-7"); // dấu bản: phải trùng data-ban của index.html và VERSION của sw.js
/* ================= Hiển thị ================= */
/* Biểu tượng mặc định theo hạng mục (khi mục không tự chọn biểu tượng), và bộ biểu tượng chia theo hạng mục. */
const HM_ICON = Object.assign(Object.create(null), { "Xe máy": "🛵", "Ô tô": "🚗", "Nhà cửa": "🏠", "Gói định kỳ": "💳", "Tài chính": "🏦", "Gia đình": "👪", "Cá nhân": "👤", "Sức khỏe": "💊", "Khác": "📌" });
const EMOJI_NHOM = [
  ["Xe máy", ["🛵", "🏍️", "⛽", "🛞", "🔧", "🪪"]],
  ["Ô tô", ["🚗", "🚙", "🛻", "🅿️", "🧽", "🛡️"]],
  ["Nhà cửa", ["🏠", "❄️", "💧", "💡", "🔌", "📶", "🧺", "🗑️"]],
  ["Gói định kỳ", ["💳", "✳️", "🤖", "🎬", "🎵", "▶️", "☁️", "🌐", "📱", "🎮", "📚", "🎨", "✂️", "📦"]],
  ["Tài chính", ["🏦", "🧾", "💰", "💵", "📈", "🪙"]],
  ["Gia đình", ["👪", "🎂", "🕯️", "💍", "🎁", "🐶", "🎓", "🏡"]],
  ["Sức khỏe", ["💊", "🩺", "🦷", "💉", "👓", "🏃"]],
  ["Khác", ["📌", "📝", "🧪", "⭐", "📅", "🔔"]],
];
const icon = (it) => esc(it.bieu_tuong || (it.trial ? "🧪" : HM_ICON[it.hang_muc] || NHOM_ICON[it.nhom] || "📌"));
/*
 * Logo dịch vụ: lấy tên miền từ Link hủy, không có thì đoán theo tên (chỉ với gói, dùng thử, tài chính).
 * Ảnh lấy qua Google Favicon, service worker lưu lại; lỗi hoặc mất mạng thì ảnh tự gỡ, còn lại emoji bên dưới.
 */
/* Ngân hàng & ví phổ biến ở VN: [tên, tên miền (để lấy logo), cách nhận ra trong tên mục (không dấu)]. 12 dòng đầu hiện sẵn trong form. */
/* [tên, tên miền, nhận theo tên, mã logo VietQR]. Có mã thì lấy logo từ cdn.vietqr.io (Google không có hoặc chỉ có ảnh 16px mờ). */
const BANKS = [
  ["Vietcombank", "vietcombank.com.vn", /\b(vietcombank|vcb)\b/], ["VietinBank", "vietinbank.vn", /\b(vietinbank|ctg)\b/],
  ["BIDV", "bidv.com.vn", /\bbidv\b/], ["Agribank", "agribank.com.vn", /\bagribank\b/],
  ["Techcombank", "techcombank.com", /\b(techcombank|tcb)\b/], ["MB", "mbbank.com.vn", /\b(mb ?bank|mb)\b/, "MB"],
  ["ACB", "acb.com.vn", /\bacb\b/, "ACB"], ["VPBank", "vpbank.com.vn", /\b(vpbank|vpb)\b/],
  ["TPBank", "tpb.vn", /\b(tpbank|tpb)\b/, "TPB"], ["Sacombank", "sacombank.com.vn", /\b(sacombank|stb)\b/, "SACOMBANK"],
  ["HDBank", "hdbank.com.vn", /\bhdbank\b/], ["VIB", "vib.com.vn", /\bvib\b/],
  ["SHB", "shb.com.vn", /\bshb\b/, "SHB"], ["SeABank", "seabank.com.vn", /\bseabank\b/], ["MSB", "msb.com.vn", /\bmsb\b/, "MSB"],
  ["OCB", "ocb.com.vn", /\bocb\b/], ["Eximbank", "eximbank.com.vn", /\b(eximbank|eib)\b/, "EIB"], ["LPBank", "lpbank.com.vn", /\b(lpbank|lpb|lienviet)\b/, "LPBANK"],
  ["Nam A Bank", "namabank.com.vn", /\bnam ?a ?bank\b/], ["Bac A Bank", "baca-bank.vn", /\bbac ?a ?bank\b/, "BAB"], ["ABBANK", "abbank.vn", /\babbank\b/, "ABB"],
  ["PVcomBank", "pvcombank.com.vn", /\bpvcombank\b/], ["BVBank", "bvbank.net.vn", /\b(bvbank|ban viet)\b/], ["Kienlongbank", "kienlongbank.com", /\bkienlong ?bank\b/, "KLB"],
  ["VietBank", "vietbank.com.vn", /\bvietbank\b/], ["NCB", "ncb-bank.vn", /\bncb\b/], ["Saigonbank", "saigonbank.com.vn", /\bsaigonbank\b/, "SGICB"],
  ["Shinhan", "shinhan.com.vn", /\bshinhan\b/], ["HSBC", "hsbc.com.vn", /\bhsbc\b/], ["Standard Chartered", "sc.com", /\bstandard chartered\b/],
  ["UOB", "uob.com.vn", /\b(uob|citibank)\b/, "UOB"], ["Woori", "wooribank.com.vn", /\bwoori\b/], ["Timo", "timo.vn", /\btimo\b/], ["Cake", "cake.vn", /\bcake\b/],
  ["Home Credit", "homecredit.vn", /\bhome ?credit\b/], ["FE Credit", "fecredit.com.vn", /\bfe ?credit\b/],
  ["MoMo", "momo.vn", /\bmomo\b/], ["ZaloPay", "zalopay.vn", /\bzalopay\b/],
];
const LOGO = [
  [/\bclaude\b/, "claude.ai"], [/\b(chatgpt|openai)\b/, "chatgpt.com"], [/\bcursor\b/, "cursor.com"], [/\bgemini\b/, "gemini.google.com"],
  [/\bperplexity\b/, "perplexity.ai"], [/\bcopilot\b/, "github.com"], [/\bmidjourney\b/, "midjourney.com"], [/\bnotion\b/, "notion.so"],
  [/\bcanva\b/, "canva.com"], [/\bcapcut\b/, "capcut.com"], [/\b(adobe|photoshop|lightroom|premiere|acrobat)\b/, "adobe.com"], [/\bfigma\b/, "figma.com"],
  [/\bnetflix\b/, "netflix.com"], [/\byoutube\b/, "youtube.com"], [/\bspotify\b/, "spotify.com"], [/\bapple (music|tv|one)\b/, "apple.com"],
  [/\b(disney|disney\+)\b/, "disneyplus.com"], [/\bfpt play\b/, "fptplay.vn"], [/\b(vieon)\b/, "vieon.vn"], [/\bk\+\b/, "kplus.vn"],
  [/\bicloud\b/, "icloud.com"], [/\bgoogle one\b/, "one.google.com"], [/\bdropbox\b/, "dropbox.com"], [/\bonedrive\b/, "onedrive.live.com"],
  [/\b(microsoft 365|office 365)\b/, "microsoft.com"], [/\bgithub\b/, "github.com"], [/\bduolingo\b/, "duolingo.com"], [/\bgrab\b/, "grab.com"],
  [/\bviettel\b/, "viettel.vn"], [/\bvnpt\b/, "vnpt.vn"], [/\bmobifone\b/, "mobifone.vn"],
  [/\bvinaphone\b/, "vinaphone.com.vn"], [/\bfpt\b/, "fpt.vn"],
];
LOGO.push(...BANKS.map(([, d, re]) => [re, d]));
function logoDomain(it) {
  const u = safeUrl(it.link_huy);
  if (u) { try { const h = new URL(u).hostname.replace(/^www\./, ""); if (h) return h; } catch { /* link lạ: đoán theo tên */ } }
  if (!(it.nhom === "sub" || it.nhom === "tc" || it.trial)) return "";
  const s = boDau(it.ten || "");
  for (const [re, d] of LOGO) if (re.test(s)) return d;
  return "";
}
const BANK_DOM = Object.assign(Object.create(null), Object.fromEntries(BANKS.map((b) => [b[1], b])));
const logoUrl = (d) => BANK_DOM[d] && BANK_DOM[d][3] ? `https://cdn.vietqr.io/img/${BANK_DOM[d][3]}.png`
  : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(d)}&sz=128`;
/* Google trả ảnh quả địa cầu 16px khi không có logo (kèm mã 404 nhưng trình duyệt vẫn vẽ): coi như không có. */
/* Không dùng onload/onerror viết trong HTML (CSP chặn): ảnh mang data-loi="xoa" (bỏ ảnh, hiện icon bên dưới) hoặc "an" (giữ chỗ, ẩn đi). */
const logoImg = (d, loi) => `<img src="${logoUrl(d)}" alt="" loading="lazy" decoding="async"${BANK_DOM[d] && BANK_DOM[d][3] ? ' class="wm"' : ""} data-loi="${loi}">`;
function logoHong(img) { if (img.dataset.loi === "an") img.style.visibility = "hidden"; else img.remove(); }
document.addEventListener("error", (e) => { const t = e.target; if (t && t.tagName === "IMG" && t.dataset.loi) logoHong(t); }, true);
document.addEventListener("load", (e) => { const t = e.target; if (t && t.tagName === "IMG" && t.dataset.loi && t.naturalWidth <= 16) logoHong(t); }, true);
/* Ô biểu tượng của một mục: emoji, có logo thì logo đè lên. */
/* Emoji mặc định của loại việc / hạng mục thì vẽ bằng icon SVG; emoji tự chọn giữ nguyên. */
const SVG_EMO = { "🛵": "bike", "🚗": "car", "🏠": "house", "💳": "card", "🏦": "bank", "👪": "users", "👤": "user", "💊": "heart", "📌": "pin", "🔧": "wrench", "🧪": "flask" };
const svgI = (n) => `<svg class="ic"><use href="#i-${n}"/></svg>`;
const emoIco = (e) => (SVG_EMO[e] ? svgI(SVG_EMO[e]) : esc(e));
function icoBox(it, cls) {
  const k = kindCua(it, !!cls), d = k === "tre" ? "" : logoDomain(it); // quá hạn: luôn icon "!" như bản thiết kế
  const e = it.bieu_tuong || HM_ICON[it.hang_muc] || "";
  const ic = k === "khac" && SVG_EMO[e] && SVG_EMO[e] !== "pin" ? SVG_EMO[e] : KIND_ICON[k];
  return `<div class="ico k-${k}">${svgI(ic)}${d ? logoImg(d, "xoa") : ""}</div>`;
}
const snoozed = (it) => { const h = parseD(it.hoan_den); return h && h > today() ? h : null; };

/* Ngày Âm hằng tháng hay dùng. Ngày 30 ở tháng thiếu tự lùi về 29. */
const TEN_NGAY_AM = { 1: "Mùng 1", 15: "Rằm", 30: "Cuối tháng Âm" };
/* Ngày Âm của một ngày Dương, VD "15/11" (tháng nhuận thêm N). */
const amCua = (d) => { const L = solarToLunar(d.getDate(), d.getMonth() + 1, d.getFullYear()); return `${L.ngay}/${L.thang}${L.nhuan ? "N" : ""}`; };
function repeatText(it) {
  const n = Number(it.chu_ky) || 0;
  if (n <= 0) return "Một lần";
  if (it.loai_lich === "am") {
    const am = String(it.ngay_am || ""), ngay = +am.split("/")[0];
    if (it.don_vi === "thang") return `${TEN_NGAY_AM[ngay] || "Ngày " + ngay + " Âm"} ${n > 1 ? "mỗi " + n + " tháng" : "hằng tháng"}`;
    return `${esc(am)} Âm ${n > 1 ? "mỗi " + n + " năm" : "hằng năm"}`;
  }
  return it.kieu === "lich" ? `${n} ${UNIT[it.don_vi]}/lần, cố định` : `${n} ${UNIT[it.don_vi]} sau khi làm`;
}
function whenLabel(it) {
  if (it._saving && !it.han) return ["Đang lưu…", "mute"];
  const han = parseD(it.han);
  if (!han) return ["Chưa có hạn", "mute"];
  const n = diffDays(han);
  if (n < 0) return [`<span class="tre">Trễ ${-n} ngày</span>${dm(han)}`, "bad"];
  if (n === 0) return ["Hôm nay", "bad"];
  if (n === 1) return ["Ngày mai", "warn"];
  if (n <= 7) return [`${WD[han.getDay()]} ${dm(han)} · còn ${n} ngày`, n <= 3 ? "warn" : "ok"];
  return [`${dmy(han)} · còn ${n} ngày`, "ok"];
}
/* Nút chính duy nhất trên thẻ (việc phụ như hoãn, sửa nằm trong chi tiết). */
/* Mẫu thẻ tín dụng (cột Mau): phí thường niên (đóng hoặc xin miễn), ngày sao kê, hạn thanh toán. */
const NUT_MAU = { the_phi: "Đóng / miễn?", the_sao_ke: "Đã xem", the_tt: "Đã trả" };
const mainLabel = (it) => (it.trial ? "Hủy hay giữ?" : NUT_MAU[it.mau] || (it.nhom === "sub" ? "Đã gia hạn" : "Xong"));
const mainAct = (it) => (it.trial ? "trial" : it.mau === "the_phi" ? "phi" : "done");
/* Ngày kỷ niệm (sinh nhật, giỗ…): Gia đình, lặp hằng năm, ngày cố định. Không cần bấm Xong: qua ngày tự sang năm sau. Cùng quy tắc với laKyNiem_ ở backend. */
const kyNiem = (it) => it.nhom === "gd" && Number(it.chu_ky) > 0 && it.don_vi === "nam" && (it.kieu === "lich" || it.loai_lich === "am");
/* Ghi chú: mốc cứng (ngày, số km, tiền), không hạn, không nhắc. Bấm "Thay mới" để ghi lần kế tiếp vào Lịch sử. */
const laGhi = (it) => it.kieu === "ghi";
/* v11 – ba trụ cột. Sự kiện tự hoàn thành khi qua ngày (không có nút Xong); Lời nhắc phải xác nhận; Ghi chú không nhắc.
   Trống = suy như loaiMuc_ (Code.gs): Gia đình kiểu ngày kỷ niệm / lịch Âm là Sự kiện, còn lại là Lời nhắc. */
const loaiMuc = (it) => (laGhi(it) ? "ghi" : it.loai_muc === "su_kien" || it.loai_muc === "nhac" ? it.loai_muc
  : it.nhom === "gd" && (kyNiem(it) || it.loai_lich === "am") ? "su_kien" : "nhac");
const laSuKien = (it) => loaiMuc(it) === "su_kien";
const soKm = (v) => { const n = Number(String(v ?? "").replace(/[.,\s]/g, "")); return String(v ?? "").trim() !== "" && isFinite(n) && n >= 0 ? Math.round(n) : null; };
const kmTxt = (n) => (n == null || n === "" ? "" : Number(n).toLocaleString("vi-VN") + " km");
const kmKeTiep = (it) => (soKm(it.so_km) != null && soKm(it.khoang_km) ? soKm(it.so_km) + soKm(it.khoang_km) : null);
/* Ghi chú: "Xong" chốt lần này (vào Lịch sử); sau đó thẻ chờ "Tạo lần mới" để đặt mốc kế tiếp (cột Cho_Lan_Moi). */
const nutGhi = (it) => (it.cho_lan_moi ? "Tạo lần mới" : "Xong");
const actGhi = (it) => (it.cho_lan_moi ? "lanMoi" : "renew");
/* Hạng mục để làm báo cáo. Mục cũ chưa có thì đoán theo tên. */
const HANG_MUC = ["Xe máy", "Ô tô", "Nhà cửa", "Gói định kỳ", "Tài chính", "Gia đình", "Cá nhân", "Sức khỏe", "Khác"];
/* Hạng mục báo cáo tự gán theo loại việc (Bảo dưỡng thì chọn Xe máy / Ô tô / Nhà cửa, không chọn thì đoán theo tên). */
const NHOM_HM = { sub: "Gói định kỳ", tc: "Tài chính", gd: "Gia đình", cn: "Cá nhân" };
const HM_BD = ["Xe máy", "Ô tô", "Nhà cửa"];
const HM_XE = ["Xe máy", "Ô tô"];
function hangMuc(x) {
  if (x.hang_muc) return x.hang_muc;
  const s = boDau(`${x.ten} ${x.ghi_chu || ""}`);
  if (x.nhom === "tc") return "Tài chính";
  if (x.nhom === "sub" || x.trial) return "Gói định kỳ";
  if (/\b(o to|oto|dang kiem)\b/.test(s)) return "Ô tô";
  if (/\b(xe|nhot|lop|bugi|xang)\b/.test(s)) return "Xe máy";
  if (/\b(nha|dien|nuoc|may lanh|dieu hoa|ro|loc nuoc|internet|wifi)\b/.test(s)) return "Nhà cửa";
  if (/\b(thuoc|kham|benh vien|nha khoa|vaccine|tiem)\b/.test(s)) return "Sức khỏe";
  if (x.nhom === "gd") return "Gia đình";
  if (x.nhom === "cn") return "Cá nhân";
  return "Khác";
}
const nhomTheoHangMuc = (hm) => (hm === "Gói định kỳ" ? "sub" : hm === "Gia đình" ? "gd" : hm === "Tài chính" ? "tc" : hm === "Cá nhân" ? "cn" : "bd");
function noteCardHTML(it) {
  const id = esc(it.id), ngay = parseD(it.ngay_moc), next = kmKeTiep(it), hm = hangMuc(it), xe = HM_XE.includes(hm) || it.so_km != null;
  const meta = [ngay ? `<span>${dmy(ngay)}</span>` : "", `<span>${esc(hm)}</span>`, it.chi_phi ? `<span class="tien">${money(it.chi_phi)}</span>` : ""].join("");
  // Ghi chú đã ghim có số KM: thẻ "đồng hồ km" nền đậm như bản thiết kế V9.
  return `<div class="gbox note ${it.ghim_muc && it.so_km != null ? "odo" : ""} ${it._saving ? "saving" : ""}" ${it._saving ? "" : `data-act="open" data-id="${id}"`}>
    <div class="note-top"><div class="ico ${xe ? "k-goi" : "k-nha"}">${svgI(xe ? "bike" : "house")}</div>
      <div class="gmid"><div class="gtt">${it.ghim_muc ? `<svg class="ic pin-s"><use href="#i-pin2"/></svg>` : ""}<span class="gten">${esc(it.ten)}</span></div><div class="gsub">${meta}</div></div>
      ${it._saving ? `<span class="bdg">Đang lưu…</span>` : `<button class="btn-p sm note-nut" data-act="${actGhi(it)}" data-id="${id}">${it.cho_lan_moi ? "Tạo lần mới" : "Hoàn thành"}</button>`}</div>
    ${it.so_km != null ? `<div class="km"><div><small>Số KM lần này</small><b>${kmTxt(it.so_km)}</b></div><div class="km-r"><small>Dự kiến${it.khoang_km ? ` (+${Number(it.khoang_km).toLocaleString("vi-VN")})` : ""}</small><b>${next && !it.cho_lan_moi ? kmTxt(next) : "—"}</b></div></div>` : ""}
    ${it.ghi_chu ? `<div class="note-chu">${esc(it.ghi_chu)}</div>` : ""}
    ${it.cho_lan_moi ? `<div class="note-st">Đã xong lần này${ngay ? ` · ${-diffDays(ngay) ? -diffDays(ngay) + " ngày trước" : "hôm nay"}` : ""}</div>` : ""}
  </div>`;
}
/* Nút ✓ nhanh (khối Quá hạn và Hôm nay): việc không tiền thì một chạm là xong (Hoàn tác 5 giây);
   việc có tiền, Trial, phí thẻ thì mở đúng hộp xác nhận. Sự kiện, ghi chú, mục đang lưu: không có nút. */
const coXongNhanh = (it) => !it._saving && !laSuKien(it) && !laGhi(it);
const canHoiXong = (it) => !!it.trial || it.mau === "the_phi" || it.nhom === "tc" || Number(it.chi_phi) > 0;
const cardNhanh = (it) => cardHTML(it, false, true);
/* Mục đang chạy hiệu ứng hoàn thành: chạm / vuốt lặp lại trong lúc đó không ghi thêm thao tác. */
const DANG_XONG = new Set();
/* el: phần tử vừa chạm (nút ✓, nút xử lý hoặc dòng vừa vuốt) để chạy hiệu ứng trên đúng dòng.
   daTruot: dòng đã trượt khỏi màn hình (vuốt phải) thì thu gọn ngay, không chờ gạch tên. */
function xongNhanh(id, el, daTruot) {
  const it = findItem(id);
  if (!it || !coXongNhanh(it) || DANG_XONG.has(id)) return;
  if (canHoiXong(it)) return ACT[mainAct(it)](id);
  DANG_XONG.add(id);
  // Dùng đúng luồng hộp Hoàn thành với giá trị mặc định (ngày lấy lúc bấm, tắt lặp là kết thúc).
  const lam = () => { DANG_XONG.delete(id); if (!findItem(id)) return; openDone(id); confirmDone(); };
  const row = el && el.closest && el.closest(".grow, .u-row");
  if (!row || !row.isConnected || matchMedia("(prefers-reduced-motion: reduce)").matches) return lam();
  // Ô tích đổi màu, tên gạch ngang, rồi dòng thu gọn; xong mới ghi thao tác (hoàn tác 5 giây ở toast).
  row.classList.add("xong-dang");
  const cho = daTruot ? 0 : 380;
  setTimeout(() => { row.style.height = row.offsetHeight + "px"; void row.offsetHeight; row.classList.add("thu"); row.style.height = "0px"; }, cho);
  setTimeout(lam, cho + 260);
}
/* Logo nhỏ cạnh tên (dòng có nút ✓ ở đầu thì logo nằm đây). Ảnh lỗi thì gỡ, ô rỗng tự ẩn. */
const logoNho = (it) => { const d = logoDomain(it); return d ? `<span class="logo-s">${logoImg(d, "xoa")}</span>` : ""; };
/* Tiến độ trả góp: "Kỳ 4/12" + 8 vạch. */
function kyHTML(it) {
  const t = Number(it.tong_ky), k = Math.min(t, Number(it.ky_hien_tai) || 1);
  if (!(t > 0)) return "";
  const on = Math.round((k / t) * Math.min(8, t));
  return `<span>Kỳ ${k}/${t}</span><span class="mini-prog" aria-hidden="true">${Array.from({ length: Math.min(8, t) }, (_, i) => `<b class="${i < on ? "on" : ""}"></b>`).join("")}</span>`;
}
/* Chu kỳ lặp ngắn gọn cho dòng: "Mỗi tháng", "3 tháng/lần". Lịch Âm đã có nhãn ÂL. */
const lapNgan = (it) => { const n = Number(it.chu_ky) || 0; return n > 0 && it.loai_lich !== "am" && UNIT[it.don_vi] ? (n === 1 ? `Mỗi ${UNIT[it.don_vi]}` : `${n} ${UNIT[it.don_vi]}/lần`) : ""; };
/* trongGhim: thẻ nằm trong khối Đã ghim thì bỏ chip "Ghim" (khỏi lặp). nhanh: hiện nút ✓ nhanh ở đầu dòng. */
function cardHTML(it, trongGhim, nhanh) {
  const id = esc(it.id), h = parseD(it.han), tre = kindCua(it) === "tre", n = h ? diffDays(h) : null;
  const xn = nhanh === true && coXongNhanh(it);
  const chips = [
    it.trial ? `<span class="cp trial">Trial</span>` : "",
    it.ghim_muc && trongGhim !== true ? `<span class="cp ghim">Ghim</span>` : "",
    it.khan_cap && !laSuKien(it) && !tre ? `<span class="cp-dot" title="Khẩn cấp"></span>` : "",
  ].join("");
  const sub = [
    !h ? `<span>Chưa có hạn</span>` : n === 0 && !snoozed(it) ? `<span class="gio-em">${it.gio_nhac ? esc(it.gio_nhac) : "Cả ngày"}</span>`
      : `<span>${dmNam(h)}${it.gio_nhac ? " " + esc(it.gio_nhac) : ""}</span>`,
    it.loai_lich === "am" && h ? `<span class="am">${amCua(h)} ÂL</span>` : "",
    it.tong_ky ? kyHTML(it) : lapNgan(it) ? `<span>${lapNgan(it)}</span>` : "",
    it.trial && tienMuc(it) ? `<span>nếu không hủy</span>` : "",
  ].join("");
  const bdg = n === 0 && !it._saving && !snoozed(it) ? "" : badgeHan(it);
  return `<div class="grow ${tre ? "tre" : ""} ${it._saving ? "saving" : ""}" ${it._saving ? "" : `data-act="open" data-id="${id}"`}>
    ${xn ? `<button class="xn" data-act="xongNhanh" data-id="${id}" aria-label="${canHoiXong(it) ? "Hoàn thành…" : "Xong"} ${esc(it.ten)}">${svgI("check")}</button>` : icoBox(it)}
    <div class="gmid"><div class="gtt">${xn ? logoNho(it) : ""}<span class="gten">${esc(it.ten)}</span>${chips}</div><div class="gsub">${sub}</div></div>
    <div class="gr">${tienMuc(it) ? `<span class="tien-r">${tienMuc(it)}</span>` : ""}${bdg}${!bdg && !tienMuc(it) && !it._saving ? chev() : ""}</div></div>`;
}
/* Nhãn nút xử lý ở khối Cần xử lý: đúng nghiệp vụ từng loại (nút vẫn đi qua xongNhanh: có tiền / Trial / phí thẻ thì hỏi xác nhận). */
const nutXuLy = (it) => (it.trial ? "Hủy / giữ" : NUT_MAU[it.mau] || (it.nhom === "sub" ? "Gia hạn" : it.nhom === "bd" ? "Đã làm" : Number(it.chi_phi) > 0 ? "Đã trả" : "Xong"));
function urgentRow(it) {
  const id = esc(it.id), n = -diffDays(parseD(it.han)), tien = tienMuc(it);
  return `<div class="u-row ${it._saving ? "saving" : ""}"><div class="u-info" ${it._saving ? "" : `data-act="open" data-id="${id}" role="button" tabindex="0"`}>
    <div class="u-name">${logoNho(it)}<span>${esc(it.ten)}</span>${it.trial ? `<span class="cp trial">Trial</span>` : ""}${it.ghim_muc ? `<span class="cp ghim">Ghim</span>` : ""}${it.khan_cap ? `<span class="cp khan">Khẩn</span>` : ""}</div>
    <div class="u-meta"><span class="u-late">Trễ ${n} ngày</span><span>${dmNam(parseD(it.han))}</span>${tien ? `<span class="tien">${tien}</span>` : ""}${it.loai_lich === "am" ? `<span class="am">${amCua(parseD(it.han))} ÂL</span>` : ""}${it.tong_ky ? kyHTML(it) : ""}</div></div>
    ${it._saving ? `<span class="bdg">${OPS.some((o) => o.state === "retry") ? "Chờ mạng…" : "Đang lưu…"}</span>` : coXongNhanh(it) ? `<button class="u-cta" data-act="xongNhanh" data-id="${id}" aria-label="${nutXuLy(it)}: ${esc(it.ten)}">${nutXuLy(it)}</button>` : ""}</div>`;
}

function monthlyOf(it) { const n = Number(it.chu_ky) || 0; return n > 0 ? vnd(it) / (n * MONTHS_PER[it.don_vi]) : 0; }
const paidSubs = (list) => list.filter((i) => i.nhom === "sub" && !i.trial && Number(i.chu_ky) > 0);

/* Đồng bộ chạy ngầm; chỉ hiện một viên nhỏ khi đang gửi hoặc có trục trặc (bấm vào để thử lại). */
function statusPill() {
  if (!daDangNhap()) return "";
  const myOps = opsCuaUid(userHienTai() && userHienTai().id);
  const retry = myOps.some((o) => o.state === "retry"), loi = myOps.filter((o) => o.state === "loi").length;
  if (loi) return `<button class="pill err" data-act="xemLoi">${loi} thao tác chưa lưu được</button>`;
  if (!navigator.onLine) return `<button class="pill err" data-act="caiDat">Ngoại tuyến${myOps.length ? " · " + myOps.length + " chờ gửi" : ""}</button>`;
  const cho = myOps.filter((o) => o.state !== "loi").length;
  if (S.err || retry) return `<button class="pill err" data-act="refresh">Chưa đồng bộ${cho ? " · " + cho + " chờ gửi" : ""} · thử lại</button>`;
  return "";
}
/* Thao tác máy chủ từ chối: xem lại nội dung, thử lại hoặc bỏ (bỏ phải xác nhận). */
const TEN_LENH = { add: "Thêm", edit: "Sửa", complete: "Hoàn thành", cancel: "Hủy / xóa", snooze: "Hoãn", chi_tieu: "Ghi khoản chi",
  luu_ghim: "Lưu ghim", xoa_ghim: "Xóa ghim", luu_mau: "Lưu mẫu", xoa_mau: "Xóa mẫu", dat_ty_gia: "Đặt tỷ giá",
  sua_lich_su: "Sửa lịch sử", xoa_lich_su: "Xóa khoản chi", mo_lai: "Mở lại mục" };
function tomTatLenh(op) {
  const p = op.params || {}, ds = [];
  const ng = parseD(p.ngay_thuc_hien || p.ngay);
  if (ng) ds.push("ngày " + dmy(ng));
  if (p.chi_phi !== undefined && p.chi_phi !== "") ds.push(Number(p.chi_phi).toLocaleString("vi-VN") + "đ");
  if (p.so_km) ds.push(kmTxt(p.so_km));
  if (p.ghi_chu) ds.push("“" + String(p.ghi_chu).slice(0, 80) + "”");
  return ds.join(" · ");
}
function moLoiDongBo() {
  const ds = opsCuaUid(userHienTai() && userHienTai().id).filter((o) => o.state === "loi");
  if (!ds.length) { closeSheet(); render(); return; }
  openSheet(`<h2>Chưa lưu được</h2><div class="sub-t">Máy chủ không nhận ${ds.length} thao tác dưới đây. Nội dung vẫn giữ trên máy này.</div>
    ${ds.map((o) => `<div class="gbox pd"><b>${esc(TEN_LENH[o.action] || o.action)} · ${esc(o.label || "")}</b>
      ${tomTatLenh(o) ? `<div class="hint">${esc(tomTatLenh(o))}</div>` : ""}
      <div class="hint c-rose">${esc(o.loi || "")}</div>
      <div class="nut-c"><button class="btn-s" data-act="thuLaiLoi" data-id="${esc(o.ma)}">Thử lại</button><button class="btn-s red" data-act="boLoi" data-id="${esc(o.ma)}">Bỏ thao tác</button></div></div>`).join("")}`);
}
/* Nút ↻ ở đầu trang; chấm nhỏ trên nút khi đang lưu hoặc đang tải. */
function nutLamMoi() {
  if (!daDangNhap()) return "";
  const myOps = opsCuaUid(userHienTai() && userHienTai().id);
  const ban = myOps.some((o) => o.state === "sending" || o.state === "retry") || S.loading;
  return `<button class="ibtn ${ban ? "busy" : ""}" data-act="lamMoi" aria-label="${ban ? "Đang đồng bộ" : "Làm mới"}">${svgI("sync")}</button>`;
}
/* Đầu trang: tối đa 2 nút tròn ↻ (chấm đồng bộ) và ⚙️ (mở Cài đặt). */
/* ===== v11 giao diện: khối nhóm, dòng, lịch nhỏ, bánh xe (bám bản thiết kế) ===== */
const chev = () => `<svg class="ic chev"><use href="#i-chev"/></svg>`;
const gh3 = (t, n, cls = "") => `<div class="gh3 ${cls}"><span>${t}${n != null ? `<span class="cnt">${n}</span>` : ""}</span></div>`;
const gbox = (html, cls = "") => `<div class="gbox ${cls}">${html}</div>`;
const KIND_ICON = { tre: "alert", gg: "cal", ev: "cal", tc: "card", goi: "wallet", khac: "clock" };
function kindCua(it, boTre) {
  const h = parseD(it.han);
  if (!boTre && h && !laGhi(it) && !laSuKien(it) && !snoozed(it) && diffDays(h) < 0) return "tre";
  if (laSuKien(it)) return "ev";
  if (it.nhom === "tc") return "tc";
  if (it.nhom === "sub" || it.trial) return "goi";
  return "khac";
}
function badgeHan(it) {
  if (it._saving) return `<span class="bdg">${OPS.some((o) => o.state === "retry") ? "Chờ mạng…" : "Đang lưu…"}</span>`;
  const h = parseD(it.han), sz = snoozed(it);
  if (sz) return `<span class="bdg">Hoãn ${dm(sz)}</span>`;
  if (!h) return "";
  const n = diffDays(h);
  if (n < 0) return `<span class="bdg tre">Trễ ${-n} ngày</span>`;
  if (n === 0) return `<span class="bdg nay">${it.gio_nhac ? esc(it.gio_nhac) : "Hôm nay"}</span>`;
  return `<span class="bdg${satHan(n)}">${conNgay(n)}</span>`;
}
/* Còn 1–3 ngày: nhãn cam (class "sat") để tách ngay việc sắp sát hạn. */
const satHan = (n) => (n >= 1 && n <= 3 ? " sat" : "");
/* Nhãn ngày còn lại: 1 ngày ghi "Ngày mai". */
const conNgay = (n) => (n === 1 ? "Ngày mai" : `Còn ${n} ngày`);
function ggRow(e, k) {
  const g = gioGG(e, k), d = parseD(k), n = diffDays(d);
  const bdg = n === 0 ? `<span class="bdg nay">${g ? esc(g) : "Hôm nay"}</span>` : n > 0 ? `<span class="bdg${satHan(n)}">${g ? esc(g) + " · " : ""}${conNgay(n)}</span>` : g ? `<span class="bdg">${esc(g)}</span>` : "";
  const den = g && e.ket_thuc.slice(0, 10) === k ? "đến " + (e.ket_thuc.slice(11, 16) === "23:59" ? "24:00" : esc(e.ket_thuc.slice(11, 16))) : "";
  return `<div class="grow cur-d"><div class="ico k-gg">${svgI("cal")}</div><div class="gmid"><div class="gtt"><span class="gten">${esc(e.ten)}</span><span class="cp gg">Google</span></div>
    <div class="gsub">${n === 0 ? `<span class="gio-em">${g ? esc(g) : "Cả ngày"}</span>${den ? `<span>${den}</span>` : ""}` : `<span>${dmNam(d)}</span>`}${e.dia_diem ? `<span>${esc(e.dia_diem)}</span>` : ""}</div></div><div class="gr">${n === 0 ? "" : bdg}</div></div>`;
}
const skRow = (e) => { const d = parseD(e.ngay), n = d ? diffDays(d) : 0;
  return `<div class="grow cur-d"><div class="ico k-ev">${svgI("cal")}</div><div class="gmid"><div class="gtt"><span class="gten">${esc(e.ten)}</span></div><div class="gsub">${n ? `<span>${d ? dmNam(d) : ""}</span>` : `<span class="gio-em">Cả ngày</span>`}<span>${esc(e.nguon || "Sự kiện")}</span></div></div>
    <div class="gr">${n ? `<span class="bdg${satHan(n)}">${conNgay(n)}</span>` : ""}</div></div>`; };

/* Lịch nhỏ trong form / hộp Hoàn thành. MC[ten] = { y, m, chon, max, pick(iso) } */
const MC = {};
function moMC(ten, chon, pick, max) { const d = parseD(chon) || today(); MC[ten] = { y: d.getFullYear(), m: d.getMonth(), chon, pick, max }; }
function miniCal(ten, tinh) {
  const c = MC[ten];
  if (!c) return "";
  const first = new Date(c.y, c.m, 1), off = (first.getDay() + 6) % 7, n = new Date(c.y, c.m + 1, 0).getDate(), t = iso(today());
  let o = "";
  for (let i = 0; i < off; i++) o += "<i></i>";
  for (let d = 1; d <= n; d++) {
    const k = `${c.y}-${pad(c.m + 1)}-${pad(d)}`, het = c.max && k > c.max;
    o += `<button class="${k === c.chon ? "on" : ""} ${k === t ? "nay" : ""}" ${het ? "disabled" : `data-act="mcPick" data-k="${ten}" data-v="${k}"`}>${d}</button>`;
  }
  return `<div class="mcal ${tinh ? "" : "vao"}" id="mc-${ten}"><div class="mc-top"><button class="nav-s" data-act="mcNav" data-k="${ten}" data-v="-1" aria-label="Tháng trước">‹</button><b>Tháng ${c.m + 1}/${c.y}</b><button class="nav-s" data-act="mcNav" data-k="${ten}" data-v="1" aria-label="Tháng sau">›</button></div>
    <div class="mc-wd">${WD_NGAN.slice(1).concat("CN").map((w) => `<span>${w}</span>`).join("")}</div><div class="mc-g">${o}</div></div>`;
}

/* Bánh xe kiểu iOS ngay trong form: cột 36px, dải chọn ở giữa, cuộn (snap) / chạm / kéo chuột. */
const WH_O = 36;
let KEO = null;
const BUOC_RAD = 0.36; // góc giữa hai dòng trên trống quay (~20°)
function wheelHTML(ten, cots, chu) {
  return `<div class="whl"><div class="whl-band"></div><div class="whl-cols ${chu ? "chu" : ""}" id="wh-${ten}">${cots.map((c, ci) => `<div class="whl-col" data-c="${ci}"><div class="whl-pad"></div>${c.ds.map(([, t], i) => `<div class="whl-it" data-i="${i}">${esc(t)}</div>`).join("")}<div class="whl-pad"></div></div>`).join("")}</div></div>`;
}
function ganBanh(ten, cots, doi) {
  const box = document.getElementById("wh-" + ten);
  if (!box) return;
  box.querySelectorAll(".whl-col").forEach((col, ci) => {
    const ds = cots[ci].ds, max = ds.length - 1;
    const els = [...col.querySelectorAll(".whl-it")];
    /* Trống quay: mỗi dòng nằm trên mặt một hình trụ, càng xa giữa càng nghiêng và mờ (như bánh xe giờ của iPhone). */
    const ve = (idx) => {
      const y = col.scrollTop / WH_O, R = WH_O / BUOC_RAD;
      for (let i = Math.max(0, Math.floor(y) - 6), n = Math.min(els.length - 1, Math.ceil(y) + 6); i <= n; i++) {
        const off = i - y, g = off * BUOC_RAD, el = els[i];
        if (Math.abs(g) >= 1.45) { el.style.opacity = 0; continue; }
        const dy = R * Math.sin(g) - off * WH_O, dz = R * Math.cos(g) - R;
        el.style.transform = `perspective(420px) translate3d(0,${dy.toFixed(2)}px,${dz.toFixed(2)}px) rotateX(${(-g).toFixed(4)}rad)`;
        el.style.opacity = Math.max(0.12, 1 - Math.abs(off) * 0.28).toFixed(3);
      }
      if (col._dau != null) for (let i = col._dau; i <= col._cuoi; i++) if (Math.abs(i - y) > 6.5 && els[i]) els[i].style.opacity = 0;
      col._dau = Math.max(0, Math.floor(y) - 6); col._cuoi = Math.min(els.length - 1, Math.ceil(y) + 6);
      els.forEach((el, i) => { const k = Math.abs(i - idx); const c = "whl-it" + (k === 0 ? " d0" : k === 1 ? " d1" : ""); if (el.className !== c) el.className = c; });
    };
    let cur = Math.max(0, Math.min(max, cots[ci].chon || 0));
    els.forEach((el) => { el.style.opacity = 0; });
    col.style.scrollSnapType = "none";
    col.scrollTop = cur * WH_O;
    requestAnimationFrame(() => { col.style.scrollSnapType = ""; });
    ve(cur);
    col.addEventListener("scroll", () => {
      if (col.scrollLeft) col.scrollLeft = 0;
      const i = Math.max(0, Math.min(max, Math.round(col.scrollTop / WH_O)));
      ve(i);
      if (i === cur) return;
      cur = i; cots[ci].chon = i;
      doi(cots.map((c) => c.ds[Math.max(0, Math.min(c.ds.length - 1, c.chon || 0))][0]));
    }, { passive: true });
    col.addEventListener("click", (e) => {
      if (col._keo) { col._keo = false; return; }
      const it = e.target.closest(".whl-it");
      if (it) col.scrollTo({ top: +it.dataset.i * WH_O, behavior: "smooth" });
    });
    col.addEventListener("mousedown", (e) => { KEO = { col, y0: e.clientY, s0: col.scrollTop, moved: false }; col.style.scrollSnapType = "none"; e.preventDefault(); });
  });
}
window.addEventListener("mousemove", (e) => { if (!KEO) return; const dy = e.clientY - KEO.y0; if (Math.abs(dy) > 4) KEO.moved = true; KEO.col.scrollTop = KEO.s0 - dy; });
window.addEventListener("mouseup", () => {
  if (!KEO) return;
  const c = KEO.col; c._keo = KEO.moved; KEO = null;
  c.style.scrollSnapType = "";
  c.scrollTo({ top: Math.round(c.scrollTop / WH_O) * WH_O, behavior: "smooth" });
});
document.addEventListener("wheel", (e) => { const c = e.target.closest && e.target.closest(".whl-col"); if (c && Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.preventDefault(); }, { passive: false });
const whlBox = (ten, tieuDe, cots, act, v, chu) => `<div class="whl-box vao"><div class="whl-h"><b id="wl-${ten}">${tieuDe}</b><button class="txt-b acc" data-act="${act}" data-v="${v}">Xong</button></div>${wheelHTML(ten, cots, chu)}</div>`;
/* Đầu trang V9: tiêu đề lớn (Hôm nay kèm mặt trời / mặt trăng theo sáng tối), dưới là thứ, ngày Dương · ngày Âm.
   Nút tròn: 🔍 (chỉ Hôm nay), ↻ (đồng bộ), ⚙️ (Cài đặt). home phải đúng true. */
function headerHTML(title, home) {
  const t = today(), laHome = home === true;
  const tim = laHome && daDangNhap() ? `<button class="ibtn ${S.timMo ? "on" : ""}" data-act="timMo" aria-label="Tìm kiếm" aria-pressed="${!!S.timMo}">${svgI("search")}</button>` : "";
  const nut = daDangNhap() ? `${tim}${nutLamMoi()}<button class="ibtn" data-act="caiDat" aria-label="Cài đặt">${svgI("gear")}</button>` : "";
  return `<header><div class="brand"><div class="title-line"><h1>${title}</h1>${laHome ? `<span class="day-mark" aria-hidden="true"></span>` : ""}</div>
    <small class="hello">${WD[t.getDay()]}, ${dmy(t)} · ${amCua(t)} ÂL</small></div>${statusPill()}<div class="h-nut">${nut}</div></header>`;
}

/*
 * Khối "Hôm nay": việc đến hạn hôm nay + sự kiện (tab Su_Kien) + lịch Google hôm nay, xếp theo giờ.
 * Việc và sự kiện cả ngày đứng đầu ("Cả ngày"), sau đó các sự kiện có giờ. Lịch Google chỉ xem, không có nút.
 */
const ggTrongNgay = (k) => S.gcal.filter((e) => e.bat_dau.slice(0, 10) <= k && e.ket_thuc.slice(0, 10) >= k);
const gioGG = (e, k) => (e.ca_ngay || e.bat_dau.slice(0, 10) < k ? "" : e.bat_dau.slice(11, 16));
/* Lịch hôm nay (chỉ xem): sự kiện trong tab Su_Kien + Lịch Google, xếp theo giờ. */
function lichHomNayHTML() {
  const k = iso(today()), now = new Date(), gioNay = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const sk = S.events.filter((e) => e.ngay === k), gg = ggTrongNgay(k);
  if (!sk.length && !gg.length) return "";
  const rows = [
    ...sk.map((e) => ({ gio: "", html: `<div class="td-row"><span class="td-t">Cả ngày</span><span class="td-n">${esc(e.ten)}<small>Sự kiện</small></span></div>` })),
    ...gg.map((e) => {
      const g = gioGG(e, k), het = g && e.ket_thuc.slice(0, 10) === k && e.ket_thuc.slice(11, 16) <= gioNay;
      return { gio: g, html: `<div class="td-row ${het ? "qua" : ""}"><span class="td-t">${esc(g) || "Cả ngày"}</span>
        <span class="td-n">${esc(e.ten)}<span class="gg-tag">Google</span><small>${g && e.ket_thuc.slice(0, 10) === k ? "đến " + (e.ket_thuc.slice(11, 16) === "23:59" ? "24:00" : esc(e.ket_thuc.slice(11, 16))) : ""}${e.dia_diem ? (g ? " · " : "") + esc(e.dia_diem) : ""}</small></span></div>` };
    }),
  ].sort((a, b) => (a.gio || "") < (b.gio || "") ? -1 : (a.gio || "") > (b.gio || "") ? 1 : 0);
  return `<div class="td"><h3><span>Lịch hôm nay</span><span>${rows.length}</span></h3>${rows.map((r) => r.html).join("")}</div>`;
}
function renderHome() {
  if (!daDangNhap()) return renderLogin();
  const dd = (i) => { const h = parseD(i.han); return h ? diffDays(h) : 99999; };
  // Sự kiện đã qua (máy chủ chưa kịp tự hoàn thành lúc 8:00) thì thôi hiện.
  const all = viewItems().filter((i) => !laGhi(i) && !(laSuKien(i) && dd(i) < 0));
  const q = boDau(S.q || "").trim(), loc = ["nhac", "su_kien"].includes(S.loc) ? S.loc : "all";
  const gio = (i) => String(i.gio_nhac || "99");
  const list = all.filter((i) => (loc === "all" || loaiMuc(i) === loc) && khopTim(i, q)).sort((a, b) => dd(a) - dd(b) || gio(a).localeCompare(gio(b)));
  const k = iso(today());
  // Quá hạn / Hôm nay giữ cả mục đã ghim (ghim thì lên đầu khối); Đã ghim chỉ còn mục chưa tới hạn hôm nay (và đang hoãn).
  const ghimTruoc = (a, b) => (b.ghim_muc ? 1 : 0) - (a.ghim_muc ? 1 : 0);
  const qh = list.filter((i) => !snoozed(i) && dd(i) < 0).sort(ghimTruoc);
  const nay = list.filter((i) => !snoozed(i) && dd(i) === 0).sort(ghimTruoc);
  const ghim = list.filter((i) => i.ghim_muc && !qh.includes(i) && !nay.includes(i));
  const sap = list.filter((i) => !i.ghim_muc && !snoozed(i) && dd(i) > 0);
  const hoan = list.filter((i) => !i.ghim_muc && snoozed(i) && !qh.includes(i));
  const coLich = loc !== "nhac" && !q;
  const sk = coLich ? S.events.filter((e) => e.ngay === k) : [];
  const gg = coLich ? ggTrongNgay(k).sort((a, b) => (gioGG(a, k) || "") < (gioGG(b, k) || "") ? -1 : 1) : [];
  const nNay = nay.length + sk.length + gg.length;
  const seg = `<div class="in-pills" role="group" aria-label="Lọc">${[["all", "Tất cả"], ["nhac", "Việc"], ["su_kien", "Sự kiện"]].map(([v, l]) => `<button class="in-pill ${loc === v ? "on" : ""}" data-act="loc" data-v="${v}" aria-pressed="${loc === v}">${l}</button>`).join("")}</div>`;
  // Hai ô tổng quan: tính trên toàn bộ mục (không theo bộ lọc / ô tìm).
  const qhTat = all.filter((i) => !snoozed(i) && dd(i) < 0).length;
  const nayTat = all.filter((i) => !snoozed(i) && dd(i) === 0).length + S.events.filter((e) => e.ngay === k).length + ggTrongNgay(k).length;
  const sc = sapChiKy(viewItems(), S.sapKy);
  const oTongQuan = `<div class="glance">
    <button class="gt ${qhTat ? "urgent" : "calm"}" data-act="toiQH"><span class="gt-label"><span>${qhTat ? "Ưu tiên" : "Trạng thái"}</span><i class="gt-dot"></i></span>
      <span class="gt-val">${qhTat ? `${qhTat} quá hạn` : "Đúng hạn"}</span><span class="gt-sub">${nayTat} mục hôm nay</span></button>
    <button class="gt cash" data-act="sapChi"><span class="gt-label"><span>Sắp chi · ${TEN_KY_SC[sc.ky]}</span>${svgI("arrow")}</span>
      <span class="gt-val">${money(sc.tong)}</span><span class="gt-sub">${sc.ds.length} khoản · Xem chi tiết</span></button></div>`;
  // Sắp tới: việc theo hạn, xen lịch Google và sự kiện (sinh nhật…) trong 14 ngày tới, như bản thiết kế.
  const sau = sap.filter((i) => dd(i) > 14); // hạn xa: gói năm, phí thường niên, ngày giỗ tháng sau…
  const sapDs = sap.filter((i) => dd(i) <= 14).map((i) => ({ d: dd(i), g: gio(i), h: cardHTML(i) }));
  if (coLich) {
    for (const e of S.gcal) { const k0 = e.bat_dau.slice(0, 10), n = diffDays(parseD(k0)); if (n > 0 && n <= 14) sapDs.push({ d: n, g: gioGG(e, k0) || "00", h: ggRow(e, k0) }); }
    for (const e of S.events) { const d = parseD(e.ngay), n = d ? diffDays(d) : -1; if (n > 0 && n <= 14) sapDs.push({ d: n, g: "00", h: skRow(e) }); }
  }
  sapDs.sort((a, b) => a.d - b.d || String(a.g).localeCompare(String(b.g)));
  // Ghi chú đã ghim (VD thay nhớt): dải vàng trên trang chủ, bấm để mở.
  const ghiGhim = q ? [] : viewItems().filter((i) => laGhi(i) && i.ghim_muc);
  const bannerGhi = ghiGhim.map((i) => { const nx = kmKeTiep(i), ng = parseD(i.ngay_moc);
    const mo = i.so_km != null ? `Gần nhất ${kmTxt(i.so_km)}${nx && !i.cho_lan_moi ? ` · Dự kiến ${kmTxt(nx)}` : ""}` : `${ng ? "Gần nhất " + dmy(ng) : ""}${i.ghi_chu ? (ng ? " · " : "") + i.ghi_chu.split("\n")[0] : ""}`;
    return `<button class="pin-bn" data-act="open" data-id="${esc(i.id)}"><span class="pin-i">${svgI("pin2")}</span><span class="pin-t"><b>${esc(i.ten)}</b><small>${esc(mo)}</small></span>${chev()}</button>`; }).join("");
  const ghimNhanh = q ? [] : viewGhim().filter((g) => g.ghim), nBanner = ghiGhim.length + ghimNhanh.length;
  const banner = bannerGhi + (ghimNhanh.map((g) => `<button class="pin-bn" data-act="ghim" data-id="${esc(g.id)}"><span class="pin-i">${svgI("pin2")}</span>
    <span class="pin-t"><b>${esc(tenGhim(g))}</b><small>${esc(g.loai === "ds" ? `${(g.ds || []).filter((d) => d.x).length}/${(g.ds || []).length} việc xong` : String(g.noi_dung || "").split("\n")[0])}</small></span>${chev()}</button>`).join(""));
  const trong = !list.length && !nNay;
  const timMo = !!(S.timMo || q);
  const nKq = list.length + sk.length + gg.length;
  // Hôm nay: việc theo giờ (cả ngày trước), sự kiện cả ngày, lịch Google theo giờ.
  const nayDs = [...nay.map(cardNhanh), ...sk.map(skRow), ...gg.map((e) => ggRow(e, k))].join("");
  const rongNay = `<div class="g-empty"><strong>${q || loc !== "all" ? "Hôm nay không có mục phù hợp" : "Không còn lịch hôm nay"}</strong>${q || loc !== "all" ? "Thử từ khóa hoặc bộ lọc khác." : "Bấm + để thêm việc."}</div>`;
  return headerHTML("Hôm nay", true) + `<div class="pg">
    ${pushBanner()}
    ${timMo ? `<div class="tim">${svgI("search")}<input id="q" type="search" value="${esc(S.q || "")}" placeholder="Tìm việc, gói định kỳ, sự kiện…" autocomplete="off" enterkeyhint="search"></div>` : ""}
    ${q ? `<div class="tim-kq"><span><b>${nKq}</b> kết quả</span><button class="txt-b acc" data-act="timMo">Đóng tìm kiếm</button></div>` : oTongQuan}
    ${qh.length ? `<div class="sec-bar qh-h" id="canXuLy"><span>Cần xử lý<span class="cnt">${qh.length}</span></span></div>${gbox(qh.map(urgentRow).join(""), "qh")}` : ""}
    ${trong && q ? "" : `<div class="sec-bar" id="homNay"><span>Hôm nay<span class="cnt">${nNay}</span></span>${seg}</div>` + gbox(nNay ? nayDs : rongNay)}
    ${trong && q ? `<div class="sec-bar"><span></span>${seg}</div>` : ""}
    ${banner}
    ${ghim.length ? gh3("Đã ghim", ghim.length) + gbox(ghim.map((i) => cardHTML(i, true)).join("")) : ""}
    ${sapDs.length ? gh3("Sắp tới", sapDs.length) + gbox(sapDs.map((x) => x.h).join("")) : ""}
    ${sau.length ? nhomHTML("Sau này", sau.length, "", () => sau.map(cardHTML).join(""), !!q) : ""}
    ${hoan.length ? nhomHTML("Đang hoãn", hoan.length, "", () => hoan.map(cardHTML).join(""), !!q) : ""}
    ${trong ? (S.loading && !S.syncedAt ? skeleton(4) : q || loc !== "all" ? `<div class="empty">${q ? `Không tìm thấy "${esc(S.q.trim())}".` : "Chưa có mục nào loại này."}</div>` : "") : ""}
  </div>`;
}
/* ===== Sắp chi (ô xanh ở Hôm nay) ===== */
/* Khoản có tiền, hạn từ hôm nay tới hết kỳ chọn (7 ngày / 30 ngày / hết tháng này). Lấy từ chiaSapChi nên cùng điều kiện với
   "Sắp chi · 30 ngày" ở Chi tiêu: bỏ sự kiện, ghi chú, việc 0đ; khoản quá hạn tính riêng, không cộng vào. USD quy theo tỷ giá. */
const TEN_KY_SC = { 7: "7 ngày", 30: "30 ngày", thang: "tháng này" };
function sapChiKy(all, ky) {
  ky = TEN_KY_SC[ky] ? String(ky) : "7";
  const { sap, quaHan } = chiaSapChi(all), t = today();
  const ds = sap.filter((i) => { const h = parseD(i.han); return ky === "thang" ? h.getMonth() === t.getMonth() && h.getFullYear() === t.getFullYear() : diffDays(h) <= Number(ky); })
    .sort((a, b) => String(a.han).localeCompare(String(b.han)));
  return { ky, ds, tong: ds.reduce((s, i) => s + vnd(i), 0), quaHan, tongQH: quaHan.reduce((s, i) => s + vnd(i), 0) };
}
function moSapChi() {
  const sc = sapChiKy(viewItems(), S.sapKy), usdThieu = sc.ds.some((i) => i.tien_te === "USD" && !S.tyGia);
  openSheet(`<div class="sh-top"><h3>Khoản sắp chi</h3><button class="txt-b acc" data-act="dongSheet">Đóng</button></div>
    <div class="scope" role="group" aria-label="Khoảng thời gian">${["7", "30", "thang"].map((v) => `<button class="${sc.ky === v ? "on" : ""}" data-act="sapKy" data-v="${v}" aria-pressed="${sc.ky === v}">${v === "thang" ? "Tháng này" : TEN_KY_SC[v]}</button>`).join("")}</div>
    <div class="balance">${money(sc.tong)}</div>
    <div class="mini">${sc.ds.length} khoản từ hôm nay${sc.quaHan.length ? ` · Chưa gồm ${sc.quaHan.length} khoản quá hạn (${money(sc.tongQH)})` : " · Không có khoản quá hạn"}${usdThieu ? " · Có gói USD chưa quy đổi: đặt tỷ giá trong Cài đặt" : ""}</div>
    ${sc.ds.map((i) => { const h = parseD(i.han), n = diffDays(h);
      return `<button class="fc-row" data-act="open" data-id="${esc(i.id)}"><small>${n === 0 ? "Hôm nay" : dm(h)}</small><strong>${esc(i.ten)}${i.trial ? `<span class="tag trial">Trial</span>` : ""}${i.khong_tinh_bc ? `<span class="tag">Trả nợ thẻ</span>` : ""}</strong><b>${tienMuc(i)}</b></button>`; }).join("")
      || `<div class="g-empty">Không có khoản nào trong ${TEN_KY_SC[sc.ky]}.</div>`}
    <button class="btn-s mt18" data-act="dongSheet">Xong</button>`);
}
/* Tab Ghi chú: ghi nhanh (ghim), thẻ mốc cứng (ngày, km, tiền). Không nhắc. */
function renderGhiChu() {
  const all = viewItems();
  const q = boDau(S.q2 || "").trim();
  const notes = all.filter((i) => laGhi(i) && khopTim(i, q)).sort((a, b) => String(b.ngay_moc || "").localeCompare(String(a.ngay_moc || "")));
  const ghim = viewGhim(), coGhim = ghim.some((g) => khopGhim(g, q));
  const coGi = notes.length || ghim.length;
  return headerHTML("Sổ tay") + `<div class="pg">
    ${coGi || q ? `<div class="tim">${svgI("search")}<input id="q2" type="search" value="${esc(S.q2 || "")}" placeholder="Tìm ghi chú, ghi nhanh…" autocomplete="off" enterkeyhint="search"></div>` : ""}
    ${ghimHTML(q)}
    ${notes.length ? `<div class="note-ds">${notes.map(noteCardHTML).join("")}</div>` : ""}
    ${ghimKhacHTML(q)}
    ${q && !notes.length && !coGhim ? `<div class="empty">Không tìm thấy "${esc(String(S.q2).trim())}".</div>` : ""}
    ${!coGi ? (S.loading && !S.syncedAt ? skeleton(3) : `<div class="empty">Chưa có ghi chú nào.<br>Bấm <b>+</b> rồi chọn Ghi chú.</div>`) : ""}</div>`;
}

/* Ghi chú ghim: chữ hoặc danh sách việc, ghim ở đầu trang (tab Ghim trong Sheet). Bấm ô vuông để đánh dấu xong. */
const GHIM_HIEN = 8;
const tenGhim = (g) => g.tieu_de || (g.loai === "ds" ? "Danh sách" : "Ghi nhanh");
/* Tìm trong ghi nhanh: tiêu đề, nội dung và từng dòng của danh sách (bỏ dấu). */
const khopGhim = (g, q) => !q || boDau(`${g.tieu_de || ""} ${g.noi_dung || ""} ${(g.ds || []).map((d) => d.t).join(" ")}`).includes(q);
function ghimHTML(q = "") {
  const ds = viewGhim().filter((g) => g.ghim && khopGhim(g, q));
  return ds.length ? `<div class="ghim-ds">${ds.map(ghimCard).join("")}</div>` : "";
}
function ghimCard(g) {
  const id = esc(g.id), dsv = g.ds || [], xong = dsv.filter((d) => d.x).length;
  const body = g.loai === "ds"
    ? `<div class="ck">${dsv.slice(0, GHIM_HIEN).map((d, i) => `<button class="ck-row ${d.x ? "x" : ""}" data-act="tick" data-id="${id}" data-v="${i}" aria-pressed="${d.x}"><span class="ck-box">${d.x ? "✓" : ""}</span><span>${esc(d.t)}</span></button>`).join("")}
      ${dsv.length > GHIM_HIEN ? `<button class="more" data-act="ghim" data-id="${id}">…và ${dsv.length - GHIM_HIEN} dòng nữa</button>` : ""}</div>`
    : `<div class="gh-chu" data-act="ghim" data-id="${id}">${esc(g.noi_dung)}</div>`;
  return `<div class="gh"><button class="gh-top" data-act="ghim" data-id="${id}"><b>${esc(tenGhim(g))}</b><span>${g.loai === "ds" && dsv.length ? `${xong}/${dsv.length} · ` : ""}Sửa</span></button>${body}</div>`;
}
/* Nhóm thu gọn sẵn: chỉ hiện tiêu đề "SAU NÀY · 8", bấm để mở. Đang tìm kiếm thì mở hết. */
const NHOM_GON = ["Sau này", "Đang hoãn"];
function nhomHTML(title, n, cls, body, dangTim) {
  if (!NHOM_GON.includes(title)) return gh3(title, n, cls || "") + gbox(body());
  const mo = dangTim || S.moNhom.has(title);
  return `<button class="gh3 mo-btn" data-act="moNhom" data-v="${title}" aria-expanded="${mo}"><span>${title}<span class="cnt">${n}</span></span><span class="mui ${mo ? "on" : ""}">${chev()}</span></button>${mo ? gbox(body()) : ""}`;
}
function ghimKhacHTML(q = "") {
  const ds = viewGhim().filter((g) => !g.ghim && khopGhim(g, q));
  if (!ds.length) return "";
  return nhomHTML("Ghi nhanh", ds.length, "", () => ds.map((g) => {
    const dong = g.loai === "ds" ? `${(g.ds || []).filter((d) => d.x).length}/${(g.ds || []).length} việc xong` : String(g.noi_dung || "").split("\n")[0];
    return `<button class="gh-row" data-act="ghim" data-id="${esc(g.id)}"><b>${esc(tenGhim(g))}</b><small>${esc(dong)}</small></button>`;
  }).join(""), !!q);
}
function tickGhim(id, i) {
  const g = viewGhim().find((x) => x.id === id);
  if (!g || !g.ds || !g.ds[i]) return;
  const moi = { id: g.id, tieu_de: g.tieu_de, loai: "ds", noi_dung: "", ds: g.ds.map((d, j) => (j === +i ? { ...d, x: !d.x } : { ...d })), ghim: g.ghim };
  // Bấm liền nhiều ô: gộp thành một lần gửi (lệnh cũ chưa gửi của cùng ghi chú bị thay bằng bản mới).
  OPS = OPS.filter((o) => !(o.action === "luu_ghim" && o.state === "wait" && o.params.ghim_moi.id === id));
  enqueue({ action: "luu_ghim", params: { ghim_moi: moi }, label: tenGhim(g) }, 800);
}
function openGhim(id) {
  const g = viewGhim().find((x) => x.id === id);
  if (!g) return;
  draft = { mode: "edit", loai: "ghim", id, orig: g, tieu_de: g.tieu_de || "", kieuGhim: g.loai, noi_dung: g.noi_dung || "",
    ds: (g.ds || []).map((d) => ({ ...d })), ghim: g.ghim !== false, err: "" };
  drawForm();
}
function drawGhim(d, add, loaiSeg, seg) {
  d.kieuGhim = d.kieuGhim || "chu";
  if (!d.ds || !d.ds.length) d.ds = [{ t: "", x: false }];
  if (d.ghim === undefined) d.ghim = true;
  const scroll = sheet.scrollTop;
  openSheet(`<h2>${add ? "Ghi nhanh" : "Sửa ghi nhanh"}</h2>
    <div class="sub-t">${add ? "Ghim lên đầu trang: mật khẩu wifi, danh sách đi chợ, việc cần mang theo…" : "Cập nhật " + esc(d.orig.cap_nhat || "")}</div>
    ${loaiSeg}
    <div class="field"><label>Tiêu đề</label><input data-f="tieu_de" value="${esc(d.tieu_de)}" placeholder="VD: Đi chợ cuối tuần" maxlength="120"></div>
    <div class="field"><label>Kiểu</label>${seg("kieuGhim", [["chu", "Chữ"], ["ds", "Danh sách việc"]])}</div>
    ${d.kieuGhim === "ds" ? `<div class="field"><label>Các việc (bấm ô vuông để đánh dấu xong)</label>
      ${d.ds.map((r, i) => `<div class="ck-e"><button class="ck-box ${r.x ? "on" : ""}" data-act="ckX" data-v="${i}" aria-label="Đánh dấu xong">${r.x ? "✓" : ""}</button>
        <input data-f="ds.${i}" value="${esc(r.t)}" placeholder="Việc ${i + 1}" maxlength="300" enterkeyhint="next"><button class="ck-del" data-act="ckDel" data-v="${i}" aria-label="Xóa dòng">✕</button></div>`).join("")}
      <button class="more" data-act="ckAdd">＋ Thêm dòng</button></div>`
    : `<div class="field"><label>Nội dung</label><textarea data-f="noi_dung" rows="6" maxlength="5000" placeholder="Viết gì cũng được">${esc(d.noi_dung)}</textarea></div>`}
    <div class="field"><label>Ghim lên đầu trang Sắp tới</label>${seg("ghim", [[true, "Có"], [false, "Không"]])}</div>
    ${d.err ? `<div class="err-t">${esc(d.err)}</div>` : ""}
    <button class="primary" data-act="saveForm">${add ? "Lưu" : "Lưu thay đổi"}</button>
    ${add ? "" : `<button class="danger" data-act="xoaGhim" data-id="${esc(d.id)}">Xóa ghi nhanh này</button>`}`);
  sheet.scrollTop = scroll;
}
function saveGhim(d, add, fail) {
  const ds = d.kieuGhim === "ds" ? d.ds.map((r) => ({ t: String(r.t || "").trim(), x: !!r.x })).filter((r) => r.t) : [];
  const g = { id: add ? newId() : d.id, tieu_de: String(d.tieu_de || "").trim(),
    loai: d.kieuGhim, noi_dung: d.kieuGhim === "chu" ? String(d.noi_dung || "").replace(/\s+$/, "") : "", ds, ghim: d.ghim !== false };
  if (!g.tieu_de && !g.noi_dung.trim() && !ds.length) return fail("Ghi nhanh đang trống.");
  closeSheet();
  if (!add) {
    const o = d.orig;
    if (JSON.stringify([o.tieu_de || "", o.loai, o.noi_dung || "", o.ds || [], o.ghim !== false]) === JSON.stringify([g.tieu_de, g.loai, g.noi_dung, g.ds, g.ghim])) return;
  }
  enqueue({ action: "luu_ghim", params: { ghim_moi: g }, label: tenGhim(g) }, 0);
  if (add) { S.tab = "home"; render(); }
  flush();
}
function xoaGhim(id) {
  const g = viewGhim().find((x) => x.id === id);
  if (!g) return;
  closeSheet();
  const op = enqueue({ action: "xoa_ghim", params: { id }, label: tenGhim(g) }, UNDO_MS);
  toast(`Đã xóa “${tenGhim(g)}”`, () => undoOp(op.ma));
}

function histBox(h, byId) {
  const it = byId[h.id];
  return it ? icoBox(it, h.nhom) : `<div class="ico ${esc(h.nhom)}">${emoIco(NHOM_ICON[h.nhom] || "📌")}</div>`;
}
/* Khung xương: n thẻ xám nhấp nháy, dùng khi chưa có dữ liệu nào trong máy. */
const skeleton = (n) => `<div class="section"><div class="gbox">${Array.from({ length: n }, (_, i) => `<div class="grow sk"><div class="ico"></div>
  <div class="gmid"><i class="${["w62", "w48", "w70", "w55"][i % 4]}"></i><i class="w38"></i></div><i class="nut"></i></div>`).join("")}</div></div>`;
/* Lịch sử: mở sẵn 2 tháng gần nhất, tháng cũ hơn thu gọn (bấm để mở), để trang nhẹ khi lịch sử dài. */
const THANG_MO = new Set(), THANG_DONG = new Set();
const KET_QUA = { tu_dong: "Tự hoàn thành", huy: "Đã hủy" };
function renderHistory(head = headerHTML("Lịch sử", "Mọi lần đã làm, kèm chi phí và ghi chú"), ds = viewHist(), trongKy = false) {
  if (!ds.length) return head + (S.histBusy || S.histOldBusy ? skeleton(5) : `<div class="empty">${trongKy ? "Không có lần nào trong kỳ này." : "Chưa có lần nào. Bấm “Đã xong” ở một mục để ghi lại."}</div>`);
  const byMonth = Object.create(null), byId = Object.fromEntries(S.items.map((i) => [i.id, i]));
  for (const h of ds) { const d = parseD(h.ngay); if (!d) continue; const k = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; (byMonth[k] = byMonth[k] || []).push(h); }
  return head + Object.keys(byMonth).sort().reverse().map((k, idx) => {
    const rows = byMonth[k], [y, m] = k.split("-");
    const total = rows.reduce((s, h) => s + (h.khong_tinh_bc ? 0 : Number(h.chi_phi) || 0), 0); // khớp "Đã chi" của Báo cáo
    const mo = idx < 2 ? !THANG_DONG.has(k) : THANG_MO.has(k);
    const tieuDe = `<button class="mon" data-act="thang" data-v="${k}" data-i="${idx}" aria-expanded="${mo}"><b>${mo ? "▾" : "▸"} Tháng ${+m}/${y}${mo ? "" : ` · ${rows.length} lần`}</b><span>${money(total)}</span></button>`;
    if (!mo) return `<div class="section">${tieuDe}</div>`;
    return `<div class="section">${tieuDe}<div class="ls-ds">${rows.map((h) => {
      const d = parseD(h.ngay), nx = parseD(h.han_ke_tiep), sua = suaDuocLS(h), bam = sua || moLaiDuocLS(h); // dòng Đã hủy / Tự hoàn thành: chỉ xem (và mở lại mục nếu mục đã đóng)
      return `<div class="list-row${bam ? " bam" : ""}"${bam ? ` data-act="suaLS" data-id="${esc(h.log_id)}" role="button" tabindex="0" aria-label="${sua ? "Sửa" : "Xem"} ${esc(h.ten)}"` : ""}>${histBox(h, byId)}
        <div class="minw0"><div class="name">${esc(h.ten)}</div>
        <div class="meta">${h._saving ? "Đang lưu · " : ""}${h.khong_tinh_bc ? "Không tính báo cáo · " : ""}${dm(d)}${KET_QUA[h.ket_qua] ? " · " + KET_QUA[h.ket_qua] : ""}${h.so_km != null ? " · " + kmTxt(h.so_km) : ""}${h.ghi_chu && h.ghi_chu !== "Đã hủy" ? " · " + esc(h.ghi_chu) : ""}${nx ? ` · lần tới ${dmy(nx)}` : ""}</div></div>
        <div class="r">${money(h.chi_phi)}</div></div>`;
    }).join("")}</div></div>`;
  }).join("");
}

/* ================= Báo cáo ================= */
/* Màu hạng mục: class .hm0–.hm14 trong app.css (CSP không cho style="…"). Hạng mục tự gõ thì chọn theo tổng mã ký tự. */
const HM_MAU = { "Xe máy": 1, "Ô tô": 6, "Nhà cửa": 0, "Gói định kỳ": 3, "Tài chính": 2, "Gia đình": 5, "Cá nhân": 4, "Sức khỏe": 7, "Khác": 8 };
const MAU_THEM = [9, 10, 11, 12, 13, 14];
const mauHM = (hm) => "hm" + (Object.hasOwn(HM_MAU, hm) ? HM_MAU[hm] : MAU_THEM[[...hm].reduce((s, c) => s + c.charCodeAt(0), 0) % MAU_THEM.length]);
/* Dòng "Đã hủy / Ngừng theo dõi" trong Lịch sử: không phải một lần làm, không tính vào số lần. */
const laDongHuy = (h) => !(Number(h.chi_phi) > 0) && h.so_km == null && !h.han_ke_tiep && /hủy|ngừng|bỏ ghi/i.test(h.ghi_chu || "");
const KY_BC = { thang: "Tháng", nam: "Năm" };
const tienGon = (n) => (n >= 1e6 ? (n / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "tr" : n >= 1e3 ? Math.round(n / 1e3) + "k" : String(Math.round(n)));
/* Kỳ báo cáo. lech: lùi bao nhiêu tháng / năm (0 = kỳ hiện tại, tính tới hôm nay; kỳ cũ thì trọn kỳ). */
function kyBaoCao(ky, lech = 0) {
  const t = today(), y = t.getFullYear(), m = t.getMonth();
  if (ky === "thang") {
    if (!lech) return { tu: new Date(y, m, 1), den: t, tuTruoc: new Date(y, m - 1, 1), denTruoc: addPeriod(t, -1, "thang"), soThang: 6, ten: "cùng kỳ tháng trước", nhan: "tháng này", dau: `Tháng ${m + 1}/${y}` };
    const tu = new Date(y, m - lech, 1), den = new Date(y, m - lech + 1, 0);
    return { tu, den, tuTruoc: new Date(y, m - lech - 1, 1), denTruoc: new Date(y, m - lech, 0), soThang: 6, ten: "tháng trước đó", nhan: `tháng ${tu.getMonth() + 1}/${tu.getFullYear()}`, dau: `Tháng ${tu.getMonth() + 1}/${tu.getFullYear()}` };
  }
  if (ky === "12t") { const tu = addDays(addPeriod(t, -12, "thang"), 1); return { tu, den: t, tuTruoc: addPeriod(tu, -12, "thang"), denTruoc: addDays(tu, -1), soThang: 12, ten: "12 tháng trước đó", nhan: "12 tháng" }; }
  if (!lech) return { tu: new Date(y, 0, 1), den: t, tuTruoc: new Date(y - 1, 0, 1), denTruoc: addPeriod(t, -12, "thang"), soThang: Math.max(m + 1, 6), ten: "cùng kỳ năm ngoái", nhan: "năm nay", dau: `Năm ${y}` };
  const Y = y - lech;
  return { tu: new Date(Y, 0, 1), den: new Date(Y, 11, 31), tuTruoc: new Date(Y - 1, 0, 1), denTruoc: new Date(Y - 1, 11, 31), soThang: 12, ten: `năm ${Y - 1}`, nhan: `năm ${Y}`, dau: `Năm ${Y}` };
}
function dongBaoCao() {
  const byId = Object.fromEntries(S.items.map((i) => [i.id, i]));
  // Dòng "không tính báo cáo" (VD trả nợ thẻ: tiền đã tính lúc quẹt) vẫn tính lần làm, đúng hạn; chỉ không cộng tiền.
  return viewHist().map((h) => ({ ...h, d: parseD(h.ngay), tien: h.khong_tinh_bc ? 0 : Number(h.chi_phi) || 0, hm: h.hang_muc || hangMuc(byId[h.id] || h) })).filter((h) => h.d);
}
/* SAPCHI-BAT-DAU */
/* Chia việc có tiền thành "30 ngày tới" (0 ≤ còn ≤ 30 ngày) và "quá hạn chưa trả" (< 0). Bỏ sự kiện, ghi chú, việc 0đ. */
function chiaSapChi(all) {
  const sap = [], quaHan = [];
  for (const i of all) {
    const h = parseD(i.han);
    if (!h || laSuKien(i) || laGhi(i) || !(Number(i.chi_phi) > 0)) continue;
    const con = diffDays(h);
    if (con < 0) quaHan.push(i);
    else if (con <= 30) sap.push(i);
  }
  return { sap, quaHan };
}
/* SAPCHI-HET */
/* Chọn kỳ (Tháng / Năm) và lùi / tiến kỳ: dùng chung cho Tổng quan và Lịch sử của Báo cáo. */
const kyNavHTML = (ky, lechBC, K) => `<div class="seg3 c2">${Object.entries(KY_BC).map(([k, v]) => `<button class="${ky === k ? "on" : ""}" data-act="kyBC" data-v="${k}">${v}</button>`).join("")}</div>
    ${K.dau ? `<div class="gbox bc-nav"><button class="nav-b" data-act="bcLech" data-v="1" aria-label="Kỳ trước">‹</button><b>${K.dau}${S.histOldBusy ? " · đang tải…" : ""}</b><button class="nav-b" data-act="bcLech" data-v="-1" aria-label="Kỳ sau" ${lechBC ? "" : "disabled"}>›</button></div>` : ""}`;
const thanhBC = (xem) => `<div class="seg3 c2 bc-xem">${[["tong", "Tổng quan"], ["ls", "Lịch sử"]].map(([k, v]) => `<button class="${xem === k ? "on" : ""}" data-act="bcXem" data-v="${k}">${v}</button>`).join("")}</div>`;
/* Báo cáo → Lịch sử: các lần đã làm và khoản chi trong kỳ đang chọn; chạm một dòng để sửa. */
function renderLichSuBC() {
  const ky = KY_BC[S.kyBC] ? S.kyBC : "thang", lechBC = S.bcLech || 0, K = kyBaoCao(ky, lechBC);
  if (S.histDu && iso(K.tu) < S.histDu && !S.histOldBusy) setTimeout(() => taiLichSuCu(K.tu), 0);
  const tuS = iso(K.tu), denS = iso(K.den);
  const ds = viewHist().filter((h) => h.ngay >= tuS && h.ngay <= denS);
  return headerHTML("Chi tiêu") + `<div class="pg">${thanhBC("ls")}${kyNavHTML(ky, lechBC, K)}
    <div class="hint">Chạm một dòng để sửa số tiền, ghi chú. Khoản chi ghi riêng thì sửa được cả ngày, tên và xóa được.</div></div>`
    + renderHistory("", ds, true);
}
function renderCost() {
  if (S.bcXem === "ls") return renderLichSuBC();
  const all = viewItems();
  const subs = paidSubs(all).map((i) => ({ ...i, m: monthlyOf(i) })).sort((a, b) => b.m - a.m);
  const monthly = subs.reduce((s, i) => s + i.m, 0);
  const trials = all.filter((i) => i.trial);
  const ky = KY_BC[S.kyBC] ? S.kyBC : "thang", lechBC = S.bcLech || 0, K = kyBaoCao(ky, lechBC), rows = dongBaoCao();
  // Cần Lịch sử từ đầu kỳ so sánh hoặc từ cột tháng đầu tiên của biểu đồ, lấy ngày sớm hơn.
  const canTu = new Date(Math.min(K.tuTruoc, new Date(K.den.getFullYear(), K.den.getMonth() - K.soThang + 1, 1)));
  if (S.histDu && iso(canTu) < S.histDu && !S.histOldBusy) setTimeout(() => taiLichSuCu(canTu), 0);
  const trong = (h, a, b) => h.d >= a && h.d <= b;
  const kyNay = rows.filter((h) => trong(h, K.tu, K.den)), kyTruoc = rows.filter((h) => trong(h, K.tuTruoc, K.denTruoc));
  const tong = kyNay.reduce((s, h) => s + h.tien, 0), tongTruoc = kyTruoc.reduce((s, h) => s + h.tien, 0);
  // Lịch sử trong máy chưa phủ hết kỳ đang xem: không đưa số so sánh dễ hiểu nhầm.
  const thieuLS = !!S.histDu && iso(canTu) < S.histDu;
  const lech = tongTruoc && !thieuLS ? Math.round((tong - tongTruoc) / tongTruoc * 100) : null;
  // Sắp chi: việc có tiền, hạn từ hôm nay tới 30 ngày tới; việc đã quá hạn mà chưa xong tính riêng (không tính ngày kỷ niệm, ghi chú).
  const { sap, quaHan } = chiaSapChi(all);
  const tongSap = sap.reduce((s, i) => s + vnd(i), 0), tongQuaHan = quaHan.reduce((s, i) => s + vnd(i), 0);
  const thieuTyGia = !S.tyGia && all.some((i) => i.tien_te === "USD" && Number(i.chi_phi) > 0);
  const boQua = viewHist().filter((h) => h.khong_tinh_bc && parseD(h.ngay) >= K.tu && parseD(h.ngay) <= K.den).length;

  // Cột theo tháng, chồng theo hạng mục.
  const cuoiKy = K.den, cot = [];
  for (let k = K.soThang - 1; k >= 0; k--) {
    const d = new Date(cuoiKy.getFullYear(), cuoiKy.getMonth() - k, 1);
    const r = rows.filter((h) => h.d.getFullYear() === d.getFullYear() && h.d.getMonth() === d.getMonth());
    const theoHM = Object.create(null); // tên hạng mục do người dùng gõ: không kế thừa constructor, __proto__…
    for (const h of r) theoHM[h.hm] = (theoHM[h.hm] || 0) + h.tien;
    cot.push({ d, tong: r.reduce((s, h) => s + h.tien, 0), theoHM });
  }
  const max = Math.max(1, ...cot.map((c) => c.tong));
  const hmKy = Object.create(null);
  // Số trong ngoặc = số khoản có chi tiền, khớp danh sách hiện ra khi bấm vào hạng mục (lần làm không tốn tiền xem ở Lịch sử).
  for (const h of kyNay) { const x = (hmKy[h.hm] ||= { tien: 0, lan: 0 }); x.tien += h.tien; if (h.tien > 0) x.lan++; }
  const hmList = Object.entries(hmKy).filter(([, x]) => x.tien > 0).sort((a, b) => b[1].tien - a[1].tien);
  const hmCot = [...new Set(cot.flatMap((c) => Object.keys(c.theoHM).filter((k) => c.theoHM[k] > 0)))];

  const huyKy = kyNay.filter((h) => h.nhom === "sub" && laDongHuy(h)).length;
  const sapHTML = sap.length ? `<small>${sap.length} khoản${trials.some((x) => sap.includes(x)) ? ", gồm dùng thử nếu quên hủy" : ""}${sap.some((x) => x.khong_tinh_bc) ? ", gồm trả nợ thẻ" : ""}</small>` : "<small>Không có khoản nào</small>";
  const hang = (rows) => gbox(rows.join(""));
  // Cột xu hướng (SVG, không cần style="…"): tháng cuối kỳ đậm; kỳ Tháng thì chạm cột để xem tháng đó.
  const W = 40, H0 = 74, cao = 56;
  const trend = `<svg class="trend" viewBox="0 0 ${cot.length * W} 96" role="img" aria-label="Chi theo tháng">${cot.map((c, i) => {
    const h = c.tong ? Math.max(4, Math.round(c.tong / max * cao)) : 3, on = i === cot.length - 1, lech = lechBC + cot.length - 1 - i;
    return `<g ${ky === "thang" ? `data-act="bcCot" data-v="${lech}"` : ""}><title>T${c.d.getMonth() + 1}: ${money(c.tong)}</title><rect x="${i * W}" y="0" width="${W}" height="96" fill="transparent"/>
      <rect class="tr-cot ${on ? "on" : ""}" x="${i * W + 8}" y="${H0 - h}" width="24" height="${h}" rx="5"/>${c.tong ? `<text class="so" x="${i * W + 20}" y="${H0 - h - 4}" text-anchor="middle">${tienGon(c.tong)}</text>` : ""}
      <text class="${on ? "on" : ""}" x="${i * W + 20}" y="90" text-anchor="middle">T${c.d.getMonth() + 1}</text></g>`; }).join("")}</svg>`;
  // Vòng cơ cấu theo hạng mục: chạm cung hoặc dòng chú thích để lọc, hiện sổ chi tiết của hạng mục đó.
  const R = 52, C = 2 * Math.PI * R;
  let daQua = 0;
  const cung = hmList.map(([hm, x]) => {
    const phan = x.tien / tong, dai = Math.max(2, phan * C - (hmList.length > 1 ? 3 : 0));
    const el = `<circle class="mau ${mauHM(hm)} ${S.hmMo && S.hmMo !== hm ? "mo" : ""}" cx="66" cy="66" r="${R}" stroke-width="${S.hmMo === hm ? 16 : 13}" stroke-dasharray="${dai.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-daQua).toFixed(2)}" data-act="bcHm" data-v="${esc(hm)}"/>`;
    daQua += phan * C;
    return el;
  }).join("");
  const hmChon = S.hmMo && hmKy[S.hmMo] ? S.hmMo : null;
  const dsChon = hmChon ? kyNay.filter((h) => h.hm === hmChon && h.tien > 0).sort((a, b) => b.d - a.d) : [];
  return headerHTML("Chi tiêu") + `<div class="pg">${thanhBC("tong")}
    ${kyNavHTML(ky, lechBC, K)}
    <div class="stat2">
      <div class="gbox st"><small>Đã chi · ${ky === "thang" ? "T" + (K.tu.getMonth() + 1) : K.nhan}</small><div class="n acc">${money(tong)}</div>
        <small>${thieuLS ? (S.histOldBusy ? "Đang tải lịch sử…" : "Chưa tải đủ lịch sử kỳ này") : lech === null ? "Chưa có kỳ trước" : `<b class="${lech > 0 ? "up" : "down"}">${lech > 0 ? "+" : ""}${lech}% kỳ trước</b>`}</small>${boQua ? `<small>Không tính ${boQua} lần trả nợ thẻ</small>` : ""}</div>
      <div class="gbox st cash"><small>Sắp chi · 30 ngày</small><div class="n">${money(tongSap)}</div>${sapHTML}${quaHan.length ? `<small class="st-qh">Quá hạn chưa trả: <b>${money(tongQuaHan)}</b> (${quaHan.length} khoản)</small>` : ""}</div>
    </div>
    <div class="gbox pd bc-box"><div class="bc-t">Cơ cấu chi tiêu${hmChon ? `<button class="in-pill on" data-act="bcHm" data-v="${esc(hmChon)}">Bỏ lọc</button>` : `<span>${hmList.length ? "Chạm để lọc" : ""}</span>`}</div>
    ${hmList.length ? `<div class="donut-stage"><div class="donut-wrap"><svg viewBox="0 0 132 132" aria-hidden="true"><circle class="nen" cx="66" cy="66" r="${R}" stroke-width="13"/>${cung}</svg>
        <div class="donut-center"><small>${esc(hmChon || "Đã chi")}</small><strong>${tienGon(hmChon ? hmKy[hmChon].tien : tong)}</strong></div></div>
      <div class="donut-legend">${hmList.map(([hm, x]) => `<button class="leg-btn ${hmChon === hm ? "on" : ""}" data-act="bcHm" data-v="${esc(hm)}" aria-pressed="${hmChon === hm}">
        <span class="leg-l"><i class="${mauHM(hm)}"></i><span>${esc(hm)}</span></span><span class="leg-pct">${tienGon(x.tien)} · ${Math.round(x.tien / tong * 100)}%</span></button>`).join("")}</div></div>
      ${hmChon ? `<div class="leg-ds"><div class="bc-t mt10"><span>${esc(hmChon)} · ${hmKy[hmChon].lan} khoản</span><b>${money(hmKy[hmChon].tien)}</b></div>
        ${dsChon.map((h) => `<div class="dr"><span>${dm(h.d)} · ${esc(h.ten)}${h.so_km != null ? ` (${kmTxt(h.so_km)})` : ""}${h.ghi_chu ? `<small>${esc(h.ghi_chu)}</small>` : ""}</span><b>${money(h.tien)}</b></div>`).join("")}</div>` : ""}`
    : `<div class="hint tc">Không có khoản chi trong kỳ này</div>`}</div>
    <div class="gbox pd bc-box"><div class="bc-t">Xu hướng ${cot.length} tháng<span>${ky === "thang" ? "Chạm cột để đổi tháng" : ""}</span></div>
      ${hmCot.length ? trend : `<div class="hint">Chưa có khoản chi nào được ghi.</div>`}
    </div>
    <div class="gbox pd bc-box bc-goi"><div class="bc-t"><span>Gói định kỳ quy về tháng</span><b class="acc">${money(monthly)}/tháng</b></div>
      <div class="bc-r">${trials.length ? `<button class="bc-tr" data-act="bcTrial" aria-expanded="${!!S.trialMo}">Dùng thử sắp trừ tiền: <b class="amb">${trials.length} gói</b><span class="mui ${S.trialMo ? "on" : ""}">${chev()}</span></button>` : `<span>Dùng thử sắp trừ tiền: <b class="amb">0 gói</b></span>`}<span>Đã hủy: <b>${huyKy} gói</b></span></div>
      ${trials.length && S.trialMo ? `<div class="drill">${[...trials].sort((a, b) => String(a.han).localeCompare(String(b.han))).map((i) => { const h = parseD(i.han), n = h ? diffDays(h) : null, link = /^https?:\/\//i.test(i.link_huy || "") ? i.link_huy : "";
        return `<div class="dr"><span>${esc(i.ten)}<small>Hết thử ${h ? dm(h) : "—"}${n === null ? "" : n < 0 ? ` · đã qua ${-n} ngày` : n === 0 ? " · hôm nay" : ` · còn ${n} ngày`}${link ? ` · <a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Trang hủy</a>` : ""}</small></span><b>${tienMuc(i) ? tienMuc(i) : "—"}</b></div>`; }).join("")}</div>` : ""}
      ${thieuTyGia ? `<div class="hint c-warn">Có gói tính bằng USD chưa quy đổi: đặt tỷ giá trong Thiết lập.</div>` : ""}</div>
  </div>`;
}

/* ================= Màn Đăng nhập & Cài đặt ================= */
function syncAuthInputs() {
  const em = $("#authEmail");
  if (em) AUTH_UI.email = em.value.trim();
}

/* Nhãn môi trường: bản thử (không trỏ dự án production) hiện chữ DEV để khỏi nhầm. */
const laProd = () => SUPABASE_URL.startsWith("https://wrppaljpstqfrbbkfuyz."); // so khớp với tiền tố, không phải nguyên địa chỉ, để bản sao thử đổi địa chỉ vẫn hiện nhãn DEV
const nhanMoiTruong = () => (laProd() ? "" : ' <span class="dev-tag">DEV</span>');
const buocDangNhap = () => AUTH_UI.buoc || (load("ch2_co_mk", "") ? "matkhau" : "ma");

function authKhung(moTa, than) {
  const msg = AUTH_UI.msg ? `<div class="auth-msg ${AUTH_UI.err ? "err" : ""}">${esc(AUTH_UI.msg)}</div>` : "";
  return `<div class="auth-wrap">
    <div class="auth-hd"><h1>Canh Hạn${nhanMoiTruong()}</h1><p>${moTa}</p></div>
    ${msg}
    ${than}
    <p class="s-foot mt18">Chỉ dành cho thành viên được mời · Dữ liệu của mỗi người độc lập.</p>
  </div>`;
}
const authLink = (act, chu) => `<button class="txt-b acc auth-link" data-act="${act}" ${AUTH_UI.busy ? "disabled" : ""}>${chu}</button>`;
const oEmail = (dis) => `<div class="field"><label>Email</label>
  <input id="authEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(AUTH_UI.email || load("ch2_co_mk", ""))}" placeholder="ten@email.com" ${dis}></div>`;

/* iPhone/iPad mở bằng Safari: app ở Màn hình chính có bộ nhớ riêng, đăng nhập ở Safari không dùng được trong app → chỉ hướng dẫn cài. */
function renderCaiApp() {
  return authKhung("Trên iPhone, Canh Hạn chạy như một ứng dụng từ Màn hình chính. Đăng nhập trong ứng dụng, không đăng nhập ở Safari.",
    `<div class="auth-card"><ol class="cai-app">
      <li>Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên) ở thanh dưới Safari.</li>
      <li>Chọn <b>Thêm vào MH chính</b>, rồi bấm <b>Thêm</b>.</li>
      <li>Mở <b>Canh Hạn</b> từ biểu tượng mới trên Màn hình chính và đăng nhập bằng email ở đó.</li>
    </ol>
    <p class="hint mt10 mb0">Đã bấm link trong email mời thì email đã được xác nhận, giờ chỉ cần cài và mở ứng dụng.</p></div>`);
}

function renderDatMatKhau() {
  const u = userHienTai();
  const dis = AUTH_UI.busy ? "disabled" : "";
  const quen = load("ch2_quen_mk", "") === (u && u.id);
  return authKhung(quen ? "Đặt mật khẩu mới cho tài khoản của bạn." : "Bước cuối: đặt mật khẩu để lần sau đăng nhập bằng email và mật khẩu.",
    `<div class="auth-card">
      <input type="email" autocomplete="username" value="${esc((u && u.email) || "")}" hidden readonly>
      <div class="field"><label>Tài khoản</label><div class="auth-email">${esc((u && u.email) || "")}</div></div>
      <div class="field"><label>Mật khẩu mới</label><input id="datMk1" type="password" autocomplete="new-password" placeholder="Ít nhất ${MAT_KHAU_TOI_THIEU} ký tự" ${dis}></div>
      <div class="field"><label>Nhập lại mật khẩu</label><input id="datMk2" type="password" autocomplete="new-password" placeholder="Nhập lại để chắc chắn" ${dis}></div>
      <button class="primary" data-act="authDatMk" ${dis}>${AUTH_UI.busy ? "Đang lưu…" : "Lưu mật khẩu và vào app"}</button>
      ${authLink("logout", "Đăng xuất")}
    </div>`);
}

function renderLogin() {
  if (daDangNhap()) return renderDatMatKhau();
  if (isIOS && !isStandalone()) return renderCaiApp();
  const dis = AUTH_UI.busy ? "disabled" : "";
  const buoc = buocDangNhap();
  if (buoc === "matkhau") {
    return authKhung("Đăng nhập bằng email và mật khẩu.",
      `<div class="auth-card">${oEmail(dis)}
        <div class="field"><label>Mật khẩu</label><input id="authPass" type="password" autocomplete="current-password" placeholder="Nhập mật khẩu" ${dis}></div>
        <button class="primary" data-act="authPass" ${dis}>${AUTH_UI.busy ? "Đang đăng nhập…" : "Đăng nhập"}</button>
        ${authLink("authQuen", "Quên mật khẩu?")}
      </div>`);
  }
  if (buoc === "nhapma") {
    return authKhung(`Mã 6 số đã gửi tới <b>${esc(AUTH_UI.email)}</b>. Mã có hiệu lực trong ${OTP_PHUT} phút.`,
      `<div class="auth-card">
        <div class="field"><label>Mã xác nhận 6 số</label>
          <input id="authOtp" class="otp-in" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="000000" ${dis}></div>
        <button class="primary" data-act="authVerifyOtp" ${dis}>${AUTH_UI.busy ? "Đang kiểm tra…" : "Xác nhận"}</button>
        <button class="ghost" data-act="authSendOtp" ${dis}>Gửi lại mã mới</button>
        <p class="hint mt8 mb0 tc">Gửi mã mới thì mã cũ không dùng được nữa.</p>
        ${authLink("authDoiEmail", "Đổi email")}
      </div>`);
  }
  return authKhung(AUTH_UI.quen ? "Quên mật khẩu: nhập email để nhận mã 6 số, rồi đặt mật khẩu mới." : "Lần đầu đăng nhập: nhập email đã được mời để nhận mã 6 số.",
    `<div class="auth-card">${oEmail(dis)}
      <button class="primary" data-act="authSendOtp" ${dis}>${AUTH_UI.busy ? "Đang gửi…" : "Gửi mã 6 số"}</button>
      ${AUTH_UI.quen ? authLink("authVeMatKhau", "Quay lại đăng nhập") : authLink("authVeMatKhau", "Đã có mật khẩu? Đăng nhập")}
    </div>`);
}

function datBuoc(buoc, them = {}) {
  syncAuthInputs();
  Object.assign(AUTH_UI, { buoc, msg: "", err: false }, them);
  veAuth();
  const o = buoc === "nhapma" ? "#authOtp" : buoc === "matkhau" ? (AUTH_UI.email ? "#authPass" : "#authEmail") : "#authEmail";
  setTimeout(() => $(o)?.focus(), 80);
}

function sauKhiDangNhap(phien) {
  const cu = load("ch2_cache", null);
  if (cu && cu.uid && cu.uid !== phien.user.id) {
    localStorage.removeItem("ch2_cache");
    localStorage.removeItem("ch2_hist");
    HIST = [];
    Object.assign(S, {
      items: [], events: [], mau: [], gcal: [], gcalLuc: "", ghim: [],
      icalFeeds: [], coPhimTat: false, coTelegram: false,
      ver: "", histVer: "", histDu: "", syncedAt: 0, histAt: 0, histStale: true, daDongBo: false,
    });
  }
  Object.assign(AUTH_UI, { buoc: "", quen: false, busy: false, msg: "", err: false });
  S.err = "";
  S.tab = "home";
  lastHTML = "";
  render();
  refresh(true);
  flush();
  checkPush();
  if (canDatMatKhau()) setTimeout(() => $("#datMk1")?.focus(), 80);
}

/* Vẽ lại màn đăng nhập kể cả khi con trỏ đang ở ô nhập (bấm Enter): bỏ focus trước, nếu không render() sẽ bỏ qua. */
function veAuth() { const a = document.activeElement; if (a && a.blur && a.tagName === "INPUT") a.blur(); lastHTML = ""; render(); }
function loiAuth(m) { AUTH_UI.busy = false; AUTH_UI.err = true; AUTH_UI.msg = m; veAuth(); }

async function thucHienDangNhapMatKhau() {
  syncAuthInputs();
  const email = AUTH_UI.email;
  const pass = ($("#authPass") && $("#authPass").value) || "";
  if (!email || !email.includes("@")) return loiAuth("Hãy nhập địa chỉ email hợp lệ.");
  if (!pass) return loiAuth("Hãy nhập mật khẩu.");
  AUTH_UI.busy = true; AUTH_UI.err = false; AUTH_UI.msg = ""; lastHTML = ""; render();
  try {
    const phien = await dangNhapMatKhau(email, pass);
    save("ch2_co_mk", phien.user.email || email);
    sauKhiDangNhap(phien);
  } catch (e) { loiAuth(e.message); }
}

async function thucHienGuiOtp() {
  syncAuthInputs();
  const email = AUTH_UI.email;
  if (!email || !email.includes("@")) return loiAuth("Hãy nhập địa chỉ email hợp lệ.");
  AUTH_UI.busy = true; AUTH_UI.err = false; AUTH_UI.msg = ""; lastHTML = ""; render();
  try {
    await guiMaOtp(email);
    AUTH_UI.busy = false;
    datBuoc("nhapma");
  } catch (e) { loiAuth(e.message); }
}

async function thucHienXacMinhOtp() {
  const email = AUTH_UI.email;
  const code = String(($("#authOtp") && $("#authOtp").value) || "").replace(/\s+/g, "");
  if (!/^\d{6,8}$/.test(code)) return loiAuth("Hãy nhập đủ mã 6 số trong email.");
  AUTH_UI.busy = true; AUTH_UI.err = false; AUTH_UI.msg = ""; lastHTML = ""; render();
  try {
    const phien = await xacMinhOtp(email, code);
    if (AUTH_UI.quen) save("ch2_quen_mk", phien.user.id);
    sauKhiDangNhap(phien);
  } catch (e) { loiAuth(e.message); }
}

async function thucHienDatMatKhauDau() {
  if (AUTH_UI.busy) return;
  const e1 = $("#datMk1"), e2 = $("#datMk2");
  const mk1 = String((e1 && e1.value) || ""), mk2 = String((e2 && e2.value) || "");
  const loi = mk1.length < MAT_KHAU_TOI_THIEU ? `Mật khẩu cần ít nhất ${MAT_KHAU_TOI_THIEU} ký tự.`
    : mk1 !== mk2 ? "Hai lần nhập mật khẩu không khớp." : "";
  if (loi) return loiAuth(loi);
  AUTH_UI.busy = true; AUTH_UI.err = false; AUTH_UI.msg = ""; lastHTML = ""; render();
  try {
    await doiMatKhau(mk1);
    Object.assign(AUTH_UI, { buoc: "", quen: false, busy: false, msg: "", err: false });
    S.tab = "home"; lastHTML = ""; render();
    toast("Đã lưu mật khẩu. Lần sau đăng nhập bằng email và mật khẩu.");
  } catch (e) {
    if (e.auth) { AUTH_UI.busy = false; return; }
    loiAuth(e.message);
  }
}

function renderSettings() {
  if (!daDangNhap()) return renderLogin();
  return headerHTML("Cài đặt", "Thông báo, đồng bộ, tài khoản") + `<div class="pad">${caiDatHTML()}</div>`;
}
function caiDatHTML() {
  const u = userHienTai();
  const pending = opsCuaUid(u && u.id).length;
  const t = S.syncedAt ? new Date(S.syncedAt) : null;
  const P = pushState();
  const soFeed = (S.icalFeeds || []).length;
  const coLoiFeed = (S.icalFeeds || []).some((f) => f && f.last_error);
  const nhanFeed = coLoiFeed
    ? '<span class="off-t">Có lỗi</span>'
    : soFeed
      ? `<span class="on-t">${soFeed} lịch</span>`
      : "Chưa gắn";
  const row = (ic, mau, ten, phai, duoi = "", act = "") => `<div class="srow ${act ? "tap" : ""}" ${act}><span class="sico ${mau}">${svgI(ic)}</span><div class="smid"><b>${ten}</b>${duoi ? `<small>${duoi}</small>` : ""}</div><div class="sr">${phai}</div></div>`;
  const mo = (b) => `<span class="mui ${b ? "on" : ""}">${chev()}</span>`;
  const ptChiTiet = S.ptMo ? `<div class="s-more fold-body">
    <div class="fl-w mb8">
      <button class="btn-p sm wa" data-act="ptTao">${S.coPhimTat ? "Đổi khóa mới" : "Tạo khóa"}</button>
      ${S.coPhimTat ? `<button class="btn-s red wa" data-act="ptXoa">Xóa khóa</button>` : ""}
      <button class="btn-s wa" data-act="copyUrl">Chép URL</button>
    </div>
    ${S.ptMsg ? `<div class="hint mb6">${esc(S.ptMsg)}</div>` : ""}
    <div class="hint">Cách tạo trong app <b>Phím tắt (Shortcuts)</b> trên iPhone:</div>
    <ol class="pt-steps">
      <li>Bấm <b>${S.coPhimTat ? "Đổi khóa mới" : "Tạo khóa"}</b> ở trên để lấy khóa riêng (chỉ hiện một lần).</li>
      <li>Thêm hành động <b>Lấy nội dung URL</b>, chọn phương thức <b>POST</b>.</li>
      <li>URL: <b>${esc(PUSH_URL + "/chi-tieu")}</b></li>
      <li>Phần thân chọn <b>JSON</b> (tùy chọn thêm <code>ngay</code> dạng YYYY-MM-DD, <code>so_km</code>):</li>
      <li>Tùy chọn thêm <code>ma_lenh</code>: mã riêng cho mỗi khoản, ví dụ <b>Ngày hiện tại</b> định dạng tùy chỉnh <code>yyyyMMddHHmmss</code>. Máy chủ gặp lại đúng mã đó thì không ghi lần nữa. Chạy lại Phím tắt sẽ tạo mã mới nên vẫn ghi thêm một khoản.</li>
    </ol>
    <div class="code-box">{ "key": "&lt;khóa&gt;", "ten": "Đổ xăng", "chi_phi": 70000 }</div>
  </div>` : "";
  const tgChiTiet = S.tgMo ? `<div class="s-more fold-body">
    <p class="hint mt0 mb8">Nhận thêm tin nhắc cho việc quan trọng (tài chính, dùng thử, quá hạn, khẩn cấp, ngày giỗ) qua bot Telegram riêng của tài khoản bạn.</p>
    <div class="fl-w">
      <button class="btn-p sm wa" data-act="tgLienKet">${S.coTelegram ? "Liên kết lại" : "Liên kết Telegram"}</button>
      ${S.coTelegram ? `<button class="btn-s wa" data-act="tgTest">Gửi thử</button><button class="btn-s red wa" data-act="tgHuy">Hủy liên kết</button>` : ""}
    </div>
    ${S.tgMsg ? `<div id="tgMsg" class="hint mt8">${esc(S.tgMsg)}</div>` : `<div id="tgMsg" class="hint"></div>`}
  </div>` : "";
  return `
    ${gbox(row("moon", "s-indigo", "Giao diện", "", cheDoTheme() === "system" ? `Theo cài đặt iPhone · đang ${laToi() ? "tối" : "sáng"}` : "")
      + `<div class="s-act"><div class="seg f1" role="radiogroup" aria-label="Giao diện">${[["light", "Sáng"], ["dark", "Tối"], ["system", "Hệ thống"]].map(([v, l]) => `<button class="${cheDoTheme() === v ? "on" : ""}" data-act="theme" data-v="${v}" role="radio" aria-checked="${cheDoTheme() === v}">${l}</button>`).join("")}</div></div>`
      + row("globe", "s-sky", "Tỷ giá 1 USD", `<input id="tyGia" class="in-s" type="number" inputmode="numeric" value="${S.tyGia || ""}" placeholder="VNĐ"><button class="txt-b acc" data-act="tyGia">Lưu</button>`, "Quy giá gói USD trong Báo cáo · để trống rồi Lưu để xóa"))}
    ${gh3("Thông báo")}
    ${gbox(row("bell", "s-teal", "Thông báo đẩy iPhone", `<span class="${P.on ? "on-t" : P.blocked ? "off-t" : ""}">${P.on ? "Đang bật" : P.blocked ? "Bị chặn" : "Đang tắt"}</span>`,
        "8:00 nhắc việc cả ngày và quá hạn; việc có giờ chỉ nhắc đúng mốc đã chọn; 20:00 nhắc lại việc hôm nay chưa xong; Khẩn cấp nhắc lại mỗi 2 giờ (8:00–21:00).")
      + `<div class="s-act">${P.why ? `<p class="hint c-warn">${P.why}</p>` : ""}
        ${P.on ? `<button class="btn-s" data-act="pushTest">Gửi thử</button><button class="btn-s red" data-act="pushOff">Tắt trên máy này</button>` : S.pushBusy ? `<button class="btn-p sm" disabled>Đang bật…</button>` : P.can ? `<button class="btn-p sm" data-act="pushOn">Bật thông báo</button>` : ""}
        <div id="pushMsg" class="hint">${esc(S.pushMsg || "")}</div></div>`
      + row("clock", "s-amber", "Điểm tin sáng 08:00", `<button class="iosw ${S.diemTin ? "on" : ""}" data-act="diemTin" role="switch" aria-checked="${!!S.diemTin}" aria-label="Điểm tin sáng 08:00"><i></i></button>`,
        S.diemTin ? "8:00 gửi một tin tóm tắt: số việc quá hạn, việc cả ngày, các lịch hẹn có giờ" : "Bật để 8:00 chỉ nhận một tin tóm tắt cả ngày")
      + row("send", "s-sky", "Kênh dự phòng Telegram", `${S.coTelegram ? '<span class="on-t">Đã liên kết</span>' : "Chưa liên kết"}${mo(S.tgMo)}`, "Nhắc dự phòng qua bot Telegram cá nhân", `data-act="tgMo" aria-expanded="${!!S.tgMo}"`)
      + tgChiTiet)}
    ${gh3("Tiện ích & Sao lưu")}
    ${gbox(row("cal", "s-blue", "Lịch Google", `${nhanFeed}${chev()}`, "Xem sự kiện và sinh nhật từ Google Calendar ngay trong Canh Hạn", 'data-act="lichGG"')
      + row("spark", "s-amber", "Phím tắt iPhone", `${S.coPhimTat ? '<span class="on-t">Đã có khóa</span>' : "Chưa có khóa"}${mo(S.ptMo)}`, "Ghi chi tiêu nhanh bằng Siri hoặc nút trên Màn hình chính", `data-act="ptMo" aria-expanded="${!!S.ptMo}"`)
      + ptChiTiet
      + row("download", "s-em", "Xuất toàn bộ (.json)", chev(), "Tải đầy đủ mục, lịch sử, ghi chú, mẫu, sự kiện và cài đặt", 'data-act="backup"')
      + row("upload", "s-indigo", "Nhập từ file sao lưu", chev(), "Khôi phục từ file xuất Canh Hạn (v11 hoặc v12)", 'data-act="chonFileNhap"')
      + `<div id="bkMsg" class="hint bk-msg">${esc(S.bkMsg || "")}</div>`
      + row("sync", "s-teal", "Đồng bộ máy chủ", pending ? `${pending} chờ gửi` : '<span class="on-t">Đã lưu hết</span>', `Tự lấy dữ liệu mới khi mở app và khi có mạng lại.${t ? ` Lần cuối ${pad(t.getHours())}:${pad(t.getMinutes())} ${dm(t)}.` : ""}`)
      + `<div class="s-act">${pending ? `<button class="btn-s" data-act="flushNow">Gửi lại ngay</button>` : ""}<button class="btn-s" data-act="refresh">Tải lại bây giờ</button></div>`)}
    ${gh3("Tài khoản")}
    ${gbox(row("user", "s-slate", esc((u && u.email) || "Đã đăng nhập"), '<span class="on-t">Đang hoạt động</span>', "Lưu trên máy chủ Canh Hạn")
      + row("lock", "s-indigo", "Đổi mật khẩu", chev(), "Cần nhập mật khẩu hiện tại", 'data-act="matKhau"')
      + `<div class="s-act"><button class="btn-s red" data-act="logout">Đăng xuất trên máy này</button><button class="btn-s" data-act="logoutAll">Đăng xuất mọi máy</button></div>`)}
    <p class="s-foot" data-act="perf">Canh Hạn${nhanMoiTruong()} · Lưu trên máy chủ Canh Hạn.</p>`;
}
/* Bảng số đo tốc độ mở app (ẩn): chạm 5 lần trong 4 giây vào dòng chữ cuối Thiết lập. */
let perfCham = [];
function chamPerf() {
  const t = Date.now();
  perfCham = [...perfCham.filter((x) => t - x < 4000), t];
  if (perfCham.length >= 5) { perfCham = []; moBangPerf(); }
}
const giuaSo = (a) => { const b = a.filter((x) => x != null).sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] : null; };
function dongPerf(e) {
  const m = e.m || {}, k = (a, b) => (m[a] != null && m[b] != null ? m[b] - m[a] : null);
  const tu = (x) => (x == null ? null : e.kieu === "mo" ? x : x - e.bd); // Mở mới: tính từ lúc tải trang; Quay lại: từ lúc app hiện lên
  return {
    luc: new Date(e.luc).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) + " " + dm(new Date(e.luc)),
    kieu: e.kieu === "mo" ? "Mở mới" : "Quay lại", nghi: e.nghi,
    html: e.nav ? e.nav.re : null, js: tu(m.js), hien: tu(m.paint1),
    token: k("token0", "token1"), tq: k("tq0", "tq1"), xong: tu(m.ve2),
    ve: `${e.render.n}/${e.render.ve}/${e.render.ms}`, doc: `${e.load.n}/${e.load.ms}`,
    push: k("push0", "push1"), csp: e.csp, sw: e.sw ? "có" : "không", cache: e.coCache != null ? `${e.coCache} mục, ${e.cacheTuoi ?? "?"}′` : "",
  };
}
function moBangPerf() {
  const ds = load("ch2_perf", []), dong = ds.map(dongPerf), mo = dong.filter((d) => d.kieu === "Mở mới");
  const o = (v, d = "–") => (v == null || v === "" ? d : v);
  const cot = [["luc", "Lúc"], ["kieu", "Kiểu"], ["nghi", "Nghỉ (giây)"], ["html", "Có HTML (ms)"], ["js", "Chạy xong JS"], ["hien", "Hiện, bấm được"], ["token", "Làm mới phiên"], ["tq", "tong_quan"], ["xong", "Có dữ liệu mới"], ["ve", "render lần/vẽ/ms"], ["doc", "đọc máy lần/ms"], ["push", "checkPush"], ["csp", "CSP chặn"], ["sw", "SW"], ["cache", "Bản lưu"]];
  const SO = ["nghi", "html", "js", "hien", "token", "tq", "xong", "push"];
  const bang = `<table class="perf"><tr><th></th>${mo.length ? `<th>Trung vị<br>${mo.length} lần mở mới</th>` : ""}${dong.map((d) => `<th>${esc(d.luc)}<br>${esc(d.kieu)}</th>`).join("")}</tr>`
    + cot.slice(2).map(([c, t]) => `<tr><th>${t}</th>${mo.length ? `<td><b>${esc(o(SO.includes(c) ? giuaSo(mo.map((d) => d[c])) : ""))}</b></td>` : ""}${dong.map((d) => `<td>${esc(o(d[c]))}</td>`).join("")}</tr>`).join("") + "</table>";
  openSheet(`<div class="sh-top"><h3>Tốc độ mở app</h3><button class="txt-b acc" data-act="dongSheet">Xong</button></div>
    <div class="hint mt0">Mốc tính bằng ms từ lúc trang bắt đầu tải (Quay lại: từ lúc app hiện lên). "Hiện, bấm được" là khung hình đầu tiên có dữ liệu đã lưu. Thời gian iPhone khởi động app trước khi tải trang không đo được.</div>
    <div class="ox">${ds.length ? bang : '<div class="hint">Chưa có số đo. Đóng hẳn app rồi mở lại.</div>'}</div>
    <div class="g-nut"><button class="btn-s" data-act="perfXoa">Xóa số đo</button><button class="btn-p" data-act="perfChep">Sao chép</button></div>`);
}
/* ⚙️: Cài đặt trong bảng trượt. Đang mở thì render() vẽ lại theo trạng thái (trừ lúc đang gõ). */
function veCaiDat() {
  if (!daDangNhap()) { S.tab = "settings"; return render(); }
  const scroll = sheet.classList.contains("on") && S.caiDatMo ? sheet.scrollTop : 0;
  openSheet(`<div class="sh-top"><h3>Thiết lập</h3><button class="txt-b acc" data-act="dongSheet">Xong</button></div>${caiDatHTML()}`);
  S.caiDatMo = true;
  sheet.scrollTop = scroll;
}

let lastHTML = "";
/* Thay nội dung #view bằng html mới nhưng giữ nguyên nút ô nhập `o` (cùng id): ở mỗi tầng từ #view xuống ô nhập,
   bỏ các nút anh em cũ, chèn các nút anh em mới vào trước / sau nhánh đang giữ. Cấu trúc khác nhau thì trả false (vẽ lại cả trang). */
function veGiuO(view, html, o) {
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  const moi = tpl.content.getElementById(o.id);
  if (!moi) return false;
  const duongCu = [], duongMoi = [];
  for (let x = o; x && x !== view; x = x.parentNode) duongCu.unshift(x);
  for (let x = moi; x && x !== tpl.content; x = x.parentNode) duongMoi.unshift(x);
  if (duongCu.length !== duongMoi.length || duongCu.some((x, i) => x.tagName !== duongMoi[i].tagName)) return false;
  let chaCu = view, chaMoi = tpl.content;
  for (let i = 0; i < duongCu.length; i++) {
    const giu = duongCu[i], thay = duongMoi[i];
    if (i < duongCu.length - 1) for (const a of [...thay.attributes]) if (giu.getAttribute(a.name) !== a.value) giu.setAttribute(a.name, a.value);
    for (const c of [...chaCu.childNodes]) if (c !== giu) c.remove();
    const truoc = [], sau = [];
    let qua = false;
    for (const c of [...chaMoi.childNodes]) { if (c === thay) qua = true; else (qua ? sau : truoc).push(c); }
    giu.before(...truoc);
    giu.after(...sau);
    chaCu = giu; chaMoi = thay;
  }
  return true;
}
/* Hiệu ứng trượt + mờ 180ms, chỉ khi đổi tab hoặc mở một khối (không chạy mỗi lần vẽ lại). */
function hienVao(el) { if (!el) return; el.classList.remove("vao"); void el.offsetWidth; el.classList.add("vao"); }
function render() {
  const t0 = performance.now();
  PERF.render.n++;
  try { veTrangChinh(); } finally { PERF.render.ms += performance.now() - t0; }
}
function veTrangChinh() {
  const logged = daDangNhap() && !canDatMatKhau(); // chưa đặt mật khẩu thì vẫn ở màn đăng nhập
  const nav = $("#dock");
  if (nav) nav.style.display = logged ? "" : "none";
  const tabKey = logged ? S.tab : daDangNhap() ? "datmk" : "login-" + buocDangNhap();
  const fn = !logged
    ? renderLogin
    : ({ home: renderHome, lich: renderLich, ghichu: renderGhiChu, history: renderHistory, cost: renderCost, settings: renderSettings }[S.tab] || renderHome);
  const view = $("#view");
  // Không vẽ lại màn Đăng nhập / Cài đặt khi đang gõ vào ô input để khỏi mất chữ hoặc đóng bàn phím.
  if ((/^(login|datmk)/.test(tabKey) || tabKey === "settings") && view.dataset.tab === tabKey && view.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
  // Đang ghép dấu trong ô tìm: không vẽ (vẽ lại giữa chừng làm bộ gõ mất chữ); ghép xong sẽ tự vẽ.
  if (dangGhep && dangGoTim()) return;
  const q = dangGoTim() && view.contains(document.activeElement) ? document.activeElement : null;
  const caret = q ? q.selectionStart : 0;
  const html = fn();
  // Không có gì đổi thì không vẽ lại (đồng bộ ngầm gọi render rất nhiều lần).
  const doiTab = view.dataset.tab && view.dataset.tab !== tabKey;
  if (html !== lastHTML || view.dataset.tab !== tabKey) {
    // Đang gõ ô tìm: chỉ thay phần xung quanh, giữ nguyên ô nhập (không mất tiêu điểm, bàn phím iPhone không đóng).
    if (!(q && view.dataset.tab === tabKey && veGiuO(view, html, q))) view.innerHTML = html;
    lastHTML = html;
    PERF.render.ve++;
  }
  if (doiTab) hienVao(view);
  view.dataset.tab = tabKey;
  // Phải vẽ lại cả trang trong lúc gõ: đặt lại tiêu điểm và con trỏ vào ô mới.
  if (q && !view.contains(q)) { const n = document.getElementById(q.id); if (n) { n.focus(); n.setSelectionRange(caret, caret); } }
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("on", logged && t.dataset.v === S.tab));
  capNhatBadge();
  if (logged && S.caiDatMo && sheet.classList.contains("on") && !(sheet.contains(document.activeElement) && document.activeElement.tagName === "INPUT")) veCaiDat();
  if (logged) { if (CHO_MO) setTimeout(moChoMo, 0); } // mở Chi tiết từ thông báo khi dữ liệu đã có
}

/* Số trên biểu tượng app: việc đến hạn hoặc quá hạn (không tính đang hoãn và ngày kỷ niệm). */
let badgeCu = -1;
function capNhatBadge() {
  if (!("setAppBadge" in navigator) || !daDangNhap()) return;
  const t = iso(today());
  const n = viewItems().filter((it) => it.han && it.han <= t && !snoozed(it) && loaiMuc(it) === "nhac").length;
  if (n === badgeCu) return;
  badgeCu = n;
  (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}

/* Tìm kiếm: bỏ dấu, không phân biệt hoa thường ("thay nhot" vẫn ra "Thay nhớt"). */
const boDau = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const khopTim = (it, q) => !q || boDau(`${it.ten} ${it.ghi_chu || ""}`).includes(q);
/* Ô tìm: cập nhật S ngay, vẽ lại sau 150 ms kể từ phím cuối. Đang ghép dấu (bộ gõ tiếng Việt, IME) thì chờ ghép xong mới vẽ. */
const O_TIM = { q: "q", q2: "q2" };
let henTim = 0, dangGhep = false;
const dangGoTim = () => { const a = document.activeElement; return !!(a && O_TIM[a.id]); };
function henVeTim() { clearTimeout(henTim); henTim = setTimeout(() => { if (!dangGhep) render(); }, 150); }
document.addEventListener("input", (e) => {
  const k = O_TIM[e.target.id];
  if (!k) return;
  S[k] = e.target.value;
  if (!e.isComposing && !dangGhep) henVeTim();
});
document.addEventListener("compositionstart", (e) => { if (O_TIM[e.target.id]) dangGhep = true; });
document.addEventListener("compositionend", (e) => { if (!O_TIM[e.target.id]) return; dangGhep = false; S[O_TIM[e.target.id]] = e.target.value; henVeTim(); });
// Ô ngày (dateBox): chọn xong thì nhãn dd/mm/yyyy đổi theo. Máy tính có chuột: bấm vào ô là mở luôn bộ chọn ngày (iPhone tự mở).
for (const ev of ["input", "change"]) document.addEventListener(ev, (e) => { if (e.target.type === "date") dtSync(e.target); }, true);
document.addEventListener("click", (e) => {
  const el = e.target;
  if (el.type === "date" && el.parentElement && el.parentElement.classList.contains("dt") && el.showPicker && matchMedia("(hover: hover)").matches) { try { el.showPicker(); } catch (err) { /* iPhone tự mở */ } }
});
// Gõ hạng mục bằng tay: xong ô thì biểu tượng đổi theo (nếu có biểu tượng cho hạng mục đó).
document.addEventListener("change", (e) => {
  if (!draft || !sheet.contains(e.target)) return;
  if (e.target.dataset && e.target.dataset.f === "hang_muc") { syncDraft(); theoHangMuc(); drawForm(); }
  else if (e.target.dataset && e.target.dataset.f === "ngay_am") { syncDraft(); drawForm(); } // hiện ngay ngày Dương
  else if (e.target.id === "aNhanh") apNhanh(e.target.value);
});
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "aNhanh" && !e.isComposing) { e.preventDefault(); e.target.blur(); } });

/* Ô chọn (select) trong form: Lặp lại, Nhắc sớm, Nhóm, Tính kỳ sau, Hạng mục. */
const CHG = { lap: (v) => chonLap(v), nhac: (v) => chonNhac(v), nhom: (v) => setDraft("nhom", v), kieu: (v) => setDraft("kieu", v), hm: (v) => setDraft("hang_muc", v) };
document.addEventListener("change", (e) => {
  const a = e.target.dataset && e.target.dataset.chg;
  if (a && CHG[a] && draft) return CHG[a](e.target.value);
  if (draft && (e.target.id === "amNg" || e.target.id === "amTh")) { syncDraft(); drawForm(); }
});

/* ================= Sheet & toast ================= */
const sheet = $("#sheet"), sheetBg = $("#sheetBg");
let tamBiMatCopy = ""; // giữ tạm khóa Phím tắt hoặc lệnh Telegram trong lúc hộp đang mở; xóa sạch ngay khi đóng/đổi hộp
let keHoachNhap = null;
const ICAL_UI = { mo: false, busy: false, msg: "", err: false };
function openSheet(html) { tamBiMatCopy = ""; ICAL_UI.mo = false; S.caiDatMo = false; sheet.innerHTML = `<div class="grip"></div>` + html; sheet.classList.add("on"); sheetBg.classList.add("on"); }
function closeSheet() { tamBiMatCopy = ""; keHoachNhap = null; ICAL_UI.mo = false; S.caiDatMo = false; sheet.classList.remove("on"); sheetBg.classList.remove("on"); }
/* Form đang có thay đổi (so với lúc mở) thì chạm nền không đóng ngay mà hỏi trước. Nút Hủy vẫn đóng thẳng. */
const BO_SO_FORM = ["err", "mo", "tplNhom", "orig", "__goc"];
const chuoiDraft = (d) => JSON.stringify(Object.keys(d).filter((k) => !BO_SO_FORM.includes(k)).sort().map((k) => [k, d[k]]));
function chupGocForm() { if (draft && draft.__goc === undefined && sheet.querySelector('[data-act="saveForm"]')) { syncDraft(); draft.__goc = chuoiDraft(draft); } }
function formDaDoi() {
  if (!draft || draft.__goc === undefined || !sheet.classList.contains("on") || !sheet.querySelector('[data-act="saveForm"]')) return false;
  syncDraft();
  return chuoiDraft(draft) !== draft.__goc;
}
sheetBg.onclick = () => { if ((formDaDoi() || lsDaDoi()) && !confirm("Bỏ thay đổi?")) return; closeSheet(); };

let undoFn = null, toastTimer, toastCho = null;
/* Toast thường không đè toast đang có nút Hoàn tác: chờ toast đó tắt rồi mới hiện. */
function toast(text, undo, nut = "Hoàn tác", ms) {
  if (!undo && undoFn && $("#toast").classList.contains("on")) { toastCho = [text, nut, ms]; return; }
  $("#toastTick").classList.remove("on");
  $("#toastText").textContent = text;
  $("#toastUndo").style.display = undo ? "" : "none";
  $("#toastUndo").textContent = nut;
  undoFn = undo || null;
  const t = $("#toast");
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hetToast, ms || (undo ? 5000 : 3500));
}
function hetToast() {
  $("#toast").classList.remove("on"); undoFn = null;
  if (toastCho) { const [t, n, m] = toastCho; toastCho = null; toast(t, null, n, m); }
}
/* Toast có dấu tích nảy lên: dùng khi bấm Xong. */
function toastXong(text, undo) { toast(text, undo); hienTick(); }
function hienTick() { const k = $("#toastTick"); k.classList.remove("on"); void k.offsetWidth; k.classList.add("on"); }
$("#toastUndo").onclick = () => { const fn = undoFn; undoFn = null; toastCho = null; clearTimeout(toastTimer); $("#toast").classList.remove("on"); if (fn) fn(); };

const findItem = (id) => viewItems().find((i) => i.id === id);
const UNDO_MS = 5000;
