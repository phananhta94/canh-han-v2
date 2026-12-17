"use strict";
/* Thao tác trên mục: xong, hoãn, hủy, chi tiết, Lịch Âm, lịch tháng. Thứ tự nạp: nen.js → giao-dien.js → thao-tac.js → nhap-lieu.js → khoi-dong.js (dùng chung phạm vi toàn cục). */
(globalThis.CH_BAN = globalThis.CH_BAN || []).push("canh-han-v2-7"); // dấu bản: phải trùng data-ban của index.html và VERSION của sw.js
/* ================= Đã xong / Giữ gói ================= */
let doneCtx = null;
/*
 * Sửa / xóa một dòng Lịch sử (khóa theo log_id).
 * Khoản chi ghi riêng (id CHI_…, không gắn mục): sửa ngày, tên, tiền, hạng mục, km, ghi chú, cờ báo cáo; xóa được (Hoàn tác 5 giây).
 * Dòng sinh từ việc đã làm: chỉ sửa tiền, ghi chú, km, cờ báo cáo; không đổi ngày, không xóa (máy chủ cũng chặn).
 */
const laChiLe = (h) => !h.item_id && String(h.id || "").startsWith("CHI_");
const suaDuocLS = (h) => !!h.log_id && !h._saving && !KET_QUA[h.ket_qua] && !laDongHuy(h);
/* Dòng sinh từ một mục mà mục đó không còn trong Việc & Hạn: đã xong hẳn, đã hủy (hoặc đã xóa: báo khi bấm). */
const moLaiDuocLS = (h) => !!h.log_id && !h._saving && !!h.item_id && !findItem(h.item_id);
const nutMoLaiLS = (h) => moLaiDuocLS(h) ? `<button class="btn-s" data-act="moLaiLS" data-id="${esc(h.item_id)}">Mở lại mục</button>` : "";
let suaLSCtx = null;
function moSuaLS(logId) {
  const h = viewHist().find((x) => x.log_id === logId);
  if (!h) return;
  if (!suaDuocLS(h)) {
    if (!moLaiDuocLS(h)) return;
    suaLSCtx = null;
    openSheet(`<div class="sh-top"><h3>${esc(h.ten)}</h3></div>
      <div class="gbox pd"><div class="hint mt0">${dmy(parseD(h.ngay))}${KET_QUA[h.ket_qua] ? " · " + KET_QUA[h.ket_qua] : ""}${h.ghi_chu && h.ghi_chu !== "Đã hủy" ? " · " + esc(h.ghi_chu) : ""}<br>Mục này đã đóng, không còn trong Việc &amp; Hạn. Mở lại để theo dõi tiếp với hạn mới.</div><div class="err-t" id="lsLoi"></div></div>
      <div class="g-nut"><button class="btn-s" data-act="dongSheet">Đóng</button>${nutMoLaiLS(h)}</div>`);
    return;
  }
  const le = laChiLe(h), hm = h.hang_muc || hangMuc(findItem(h.id) || h);
  const coKm = le || h.so_km != null || HM_XE.includes(hm);
  suaLSCtx = { h, le, hm, bc: !!h.khong_tinh_bc };
  openSheet(`<div class="sh-top"><h3>${le ? "Sửa khoản chi" : "Sửa lần đã làm"}</h3></div>
    <div class="gbox pd">
      ${le ? `<label class="lb">Tên khoản chi</label><input id="lsTen" maxlength="300" value="${esc(h.ten)}">
        <div class="g2f"><div><label class="lb">Ngày</label>${dateBox('id="lsNgay"', h.ngay)}</div>
          <div><label class="lb">Hạng mục</label><select id="lsHm">${[...new Set([...HANG_MUC, hm])].map((x) => `<option ${x === hm ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div></div>`
      : `<div class="hint mt0"><b>${esc(h.ten)}</b> · ${dmy(parseD(h.ngay))}<br>Sinh từ việc đã làm: không đổi được ngày, không xóa.</div>`}
      <div class="g2f"><div><label class="lb">Số tiền (VNĐ)</label><input type="number" id="lsTien" inputmode="numeric" min="0" value="${Number(h.chi_phi) || ""}" placeholder="0"></div>
        ${coKm ? `<div><label class="lb">Số km</label><input type="number" id="lsKm" inputmode="numeric" min="0" value="${h.so_km ?? ""}" placeholder="Không bắt buộc"></div>` : ""}</div>
      <label class="lb">Ghi chú</label><input id="lsNote" maxlength="1000" value="${esc(h.ghi_chu || "")}">
      <div class="sw-r mt12"><div><b>Không tính vào Đã chi</b><small>Cho khoản trả nợ thẻ: tiền đã tính lúc quẹt thẻ</small></div>
        <button class="iosw ${suaLSCtx.bc ? "on" : ""}" data-act="lsBc" role="switch" aria-checked="${suaLSCtx.bc}" aria-label="Không tính vào Đã chi"><i></i></button></div>
      <div class="err-t" id="lsLoi"></div>
      ${moLaiDuocLS(h) ? `<div class="hint">Mục này đã đóng, không còn trong Việc &amp; Hạn.</div><button class="btn-s mt8" data-act="moLaiLS" data-id="${esc(h.item_id)}">Mở lại mục</button>` : ""}
    </div>
    <div class="g-nut">${le ? `<button class="btn-s red" data-act="xoaLS">Xóa</button>` : ""}<button class="btn-s" data-act="dongSheet">Đóng</button><button class="btn-p" data-act="luuLS">Lưu</button></div>`);
}
function doiBcLS(el) {
  const c = suaLSCtx;
  if (!c) return;
  c.bc = !c.bc;
  el.classList.toggle("on", c.bc);
  el.setAttribute("aria-checked", String(c.bc));
}
/* So với dòng gốc, chỉ gửi trường đã đổi. Trả null nếu dữ liệu sai (đã báo lỗi trong hộp). */
function thayDoiLS(c, gt) {
  const h = c.h, loi = (m) => { const e = $("#lsLoi"); if (e) e.textContent = m; return null; };
  const tienS = String(gt.tien ?? "").trim(), tien = tienS === "" ? 0 : Number(tienS);
  if (!isFinite(tien) || tien < 0) return loi("Số tiền không hợp lệ.");
  const moi = { chi_phi: tien, ghi_chu: String(gt.note ?? "").trim(), khong_tinh_bc: !!gt.bc };
  if (moi.ghi_chu.length > 1000) return loi("Ghi chú dài quá 1000 ký tự.");
  if (gt.km !== undefined) {
    const km = soKm(gt.km);
    if (String(gt.km).trim() !== "" && km === null) return loi("Số km không hợp lệ.");
    moi.so_km = km;
  }
  if (c.le) {
    moi.ten = String(gt.ten ?? "").trim();
    if (!moi.ten) return loi("Hãy nhập tên khoản chi.");
    if (!parseD(gt.ngay)) return loi("Hãy chọn ngày.");
    moi.ngay = gt.ngay;
    moi.hang_muc = String(gt.hm || "");
  }
  const cu = { chi_phi: Number(h.chi_phi) || 0, ghi_chu: h.ghi_chu || "", khong_tinh_bc: !!h.khong_tinh_bc, so_km: h.so_km ?? null, ten: h.ten, ngay: h.ngay, hang_muc: c.hm };
  const ch = {};
  for (const k in moi) if (moi[k] !== cu[k]) ch[k] = moi[k];
  if ("hang_muc" in ch) ch.nhom = nhomTheoHangMuc(ch.hang_muc);
  return ch;
}
const docGtLS = (c) => { const v = (id) => { const e = $("#" + id); return e ? e.value : undefined; };
  return { tien: v("lsTien"), note: v("lsNote"), km: v("lsKm"), ten: v("lsTen"), ngay: v("lsNgay"), hm: v("lsHm"), bc: c.bc }; };
/* Hộp sửa Lịch sử đang mở và đã gõ khác (kể cả gõ sai): chạm nền phải hỏi trước. */
function lsDaDoi() {
  const c = suaLSCtx;
  if (!c || !sheet.classList.contains("on") || !sheet.querySelector('[data-act="luuLS"]')) return false;
  const ch = thayDoiLS(c, docGtLS(c));
  return !ch || Object.keys(ch).length > 0;
}
function luuSuaLS() {
  const c = suaLSCtx;
  if (!c) return;
  const ch = thayDoiLS(c, docGtLS(c));
  if (!ch) return;
  closeSheet();
  suaLSCtx = null;
  if (!Object.keys(ch).length) return;
  enqueue({ action: "sua_lich_su", params: { log_id: c.h.log_id, ...ch }, preview: ch, label: c.h.ten }, 0);
  flush();
}
function xoaLS() {
  const c = suaLSCtx;
  if (!c || !c.le) return;
  if (!confirm(`Xóa khoản chi “${c.h.ten}” (${money(c.h.chi_phi)}, ${dmy(parseD(c.h.ngay))})?`)) return;
  closeSheet();
  suaLSCtx = null;
  const op = enqueue({ action: "xoa_lich_su", params: { log_id: c.h.log_id }, preview: null, label: c.h.ten }, UNDO_MS);
  toast(`Đã xóa “${c.h.ten}”`, () => undoOp(op.ma));
}

/* Mở lại mục đã đóng (xong hẳn / đã hủy) từ một dòng Lịch sử: app chỉ giữ mục đang chạy, nên tải
   danh sách mục đã đóng khi bấm; mở lại bằng edit_item (trang_thai chay + hạn mới). */
let daDong = null, dangTaiDaDong = false;
async function moLaiLS(itemId, el) {
  if (dangTaiDaDong || !itemId) return;
  if (lsDaDoi() && !confirm("Bỏ các thay đổi chưa lưu ở dòng này?")) return;
  const loi = (m) => { const e = $("#lsLoi"); if (e) e.textContent = m; };
  dangTaiDaDong = true;
  if (el) { el.disabled = true; el.textContent = "Đang tải…"; }
  try {
    const r = await rpc("ds_muc_da_dong", { p_limit: 200 });
    daDong = (r && r.items) || [];
  } catch (e) {
    loi(e && e.network ? "Mất kết nối: chưa mở lại được." : "Lỗi: " + ((e && e.message) || ""));
    return;
  } finally {
    dangTaiDaDong = false;
    if (el && el.isConnected) { el.disabled = false; el.textContent = "Mở lại mục"; }
  }
  if (findItem(itemId)) { closeSheet(); return; } // đã mở lại ở nơi khác trong lúc tải
  if (!daDong.some((x) => x.id === itemId)) { loi("Không tìm thấy mục này: có thể đã bị xóa hẳn, không mở lại được."); return; }
  suaLSCtx = null;
  moLaiMuc(itemId);
}
function moLaiMuc(id) {
  const it = (daDong || []).find((x) => x.id === id);
  if (!it) return;
  if (laGhi(it)) { guiMoLai(it, null); return; }
  const t0 = iso(today()), macDinh = it.han && it.han >= t0 ? it.han : t0;
  openSheet(`<div class="sh-top"><h3>Mở lại: ${esc(it.ten)}</h3></div>
    <div class="gbox pd"><label class="lb">Hạn mới</label>${dateBox('id="mlHan"', macDinh)}
      <div class="hint">Mục trở lại danh sách Việc &amp; Hạn với hạn này; lặp và nhắc giữ như cũ.</div><div class="err-t" id="mlLoi"></div></div>
    <div class="g-nut"><button class="btn-s" data-act="dongSheet">Hủy</button><button class="btn-p" data-act="xnMoLai" data-id="${esc(it.id)}">Mở lại</button></div>`);
}
function xnMoLai(id) {
  const it = (daDong || []).find((x) => x.id === id), el = $("#mlHan");
  if (!it || !el) return;
  if (!parseD(el.value)) { const l = $("#mlLoi"); if (l) l.textContent = "Hãy chọn ngày."; return; }
  guiMoLai(it, el.value);
}
function guiMoLai(it, han) {
  const goc = { ...it };
  delete goc.dong_luc;
  closeSheet();
  enqueue({ action: "mo_lai", itemId: it.id, params: { id: it.id, han, goc }, preview: { ...goc, trang_thai: "chay", han: han || goc.han }, label: it.ten }, 0);
  toast(`Đã mở lại “${it.ten}”${han ? " · hạn " + dmy(parseD(han)) : ""}`);
  flush();
}

function openDone(id) {
  const it = findItem(id);
  if (!it) return;
  const t0 = iso(today());
  // Trả góp: hiện Kỳ x/y; đang ở kỳ cuối thì Xác nhận là trả xong, mục đóng lại.
  const tong = Number(it.tong_ky) || 0, ky = Number(it.ky_hien_tai) || 1, kyCuoi = tong > 0 && ky >= tong;
  const once = !(Number(it.chu_ky) > 0);
  doneCtx = { it, nextDirty: false, kyCuoi, once, lenLich: !kyCuoi && lenLichMacDinh(it), gio: it.gio_nhac || "", mo: null, err: "" };
  const tieu = it.trial ? "Giữ gói trả tiền" : it.nhom === "sub" ? "Gia hạn gói" : it.nhom === "tc" ? "Thanh toán" : "Hoàn thành";
  openSheet(`<div class="sh-top"><h3>${tieu}: ${esc(it.ten)}</h3></div>
    <div class="gbox pd">
      <div class="g2f"><div><label class="lb">Ngày thực hiện</label><div id="dNgay"></div></div>
        <div><label class="lb">${it.tien_te === "USD" ? "Số VNĐ thực trừ" : "Số tiền thực tế (VNĐ)"}</label><input type="number" id="dCost" value="${vnd(it) || ""}" placeholder="0" inputmode="numeric"></div></div>
      <div id="dNgayCal"></div>
      ${it.tien_te === "USD" ? `<div class="hint mt0 mb10">Giá gói ${tienMuc(it)}${S.tyGia ? `, đã đổi theo 1 USD = ${money(S.tyGia)}` : ""}. Sửa thành số tiền ngân hàng thật sự trừ; giá USD của gói giữ nguyên.</div>` : ""}
      ${/Xe|Ô tô/.test(hangMuc(it)) ? `<input type="number" inputmode="numeric" id="dKm" placeholder="Số km lúc làm (tùy chọn), VD 13100">` : ""}
      <input id="dNote" placeholder="Ghi chú (tùy chọn), VD: tiệm Hùng">
    </div>
    <div class="gbox pd" id="dLich"></div>
    <div class="g-nut"><button class="btn-s" data-act="dongSheet">Đóng</button><button class="btn-p" data-act="confirmDone">Xác nhận</button></div>
    <input type="hidden" id="dDate" value="${t0}"><input type="hidden" id="dNext" value="">`);
  if (!once) updateNext();
  veXong();
}
/* Vẽ lại phần động của hộp Hoàn thành (ngày làm, công tắc lặp, mốc kỳ sau, giờ) mà không xóa số tiền / ghi chú đang gõ. */
function veXong() {
  const c = doneCtx, it = c.it, tong = Number(it.tong_ky) || 0, ky = Number(it.ky_hien_tai) || 1;
  $("#dNgay").innerHTML = `<button class="pill2 ${c.mo === "ngay" ? "on" : ""}" data-act="dMo" data-v="ngay">${svgI("cal")}<span>${dmy(parseD($("#dDate").value) || today())}</span></button>`;
  $("#dNgayCal").innerHTML = c.mo === "ngay" ? miniCal("dNgay") : "";
  const rule = it.trial ? `Hết dùng thử: từ nay nhắc gia hạn ${repeatText({ ...it, trial: false })}.`
    : it.loai_lich === "am" ? `Lặp theo lịch Âm: ${repeatText(it)}.`
    : it.kieu === "lich" ? "Lặp cố định: giữ đúng ngày trong tháng, dù bạn làm sớm hay trễ."
    : `Lặp theo lần làm: tính ${it.chu_ky} ${UNIT[it.don_vi]} từ ngày bạn làm xong.`;
  const coSw = !(it.trial || c.kyCuoi), nx = parseD($("#dNext").value);
  const tieuDe = c.kyCuoi ? "Đã đến kỳ cuối — Kết thúc trả góp" : "Lặp lại kỳ sau?";
  const phu = c.kyCuoi ? `Kỳ ${ky}/${tong}: xác nhận là trả xong, mục được đóng.`
    : c.once ? "Mục này chưa có lặp lại · Bật nếu muốn hẹn kỳ tiếp"
    : `Đã tự cộng theo chu kỳ (${repeatText(it)})${tong ? ` · Kỳ ${ky + 1}/${tong}` : ""}`;
  const cots = c.mo === "gio" ? cotGio(c.gio) : null;
  $("#dLich").innerHTML = `<div class="sw-r"><div><b>${tieuDe}</b><small>${phu}</small></div>${coSw ? `<button class="iosw ${c.lenLich ? "on" : ""}" data-act="lenLich" role="switch" aria-checked="${c.lenLich}" aria-label="Lặp lại kỳ sau"><i></i></button>` : ""}</div>
    ${c.lenLich && !c.kyCuoi ? `<div class="lb mt12">Mốc kỳ tiếp theo ${c.once ? "(bắt buộc chọn)" : "(bấm để sửa)"}</div>
      <div class="g2f m0"><button class="pill2 ${c.mo === "next" ? "on" : ""} ${c.err ? "loi" : ""} ${nx ? "" : "ph"}" data-act="dMo" data-v="next">${svgI("cal")}<span>${nx ? dmy(nx) : "Chọn ngày *"}</span></button>
        <button class="pill2 ${c.mo === "gio" ? "on" : ""} ${c.gio ? "" : "ph"}" data-act="dMo" data-v="gio">${svgI("clock")}<span id="dGioLbl">${c.gio ? esc(c.gio) : "Giờ"}</span>${c.gio ? `<span class="px" data-act="dGioX" aria-label="Bỏ giờ">✕</span>` : ""}</button></div>
      ${c.mo === "next" ? miniCal("dNext") : ""}
      ${cots ? whlBox("dGio", "Giờ : Phút", cots, "dMo", "gio") : ""}
      ${c.err ? `<div class="err-t">${esc(c.err)}</div>` : ""}
      ${c.once ? "" : `<div class="hint">${rule}</div>`}`
    : coSw && !c.once ? `<div class="hint">Tắt: ghi lần này rồi <b>đóng mục</b>, không nhắc nữa.</div>` : ""}`;
  if (cots) ganBanh("dGio", cots, ([h, m]) => { c.gio = `${pad(h)}:${pad(m)}`; const l = $("#dGioLbl"); if (l) l.textContent = c.gio; });
}
const cotGio = (g) => { const [h, m] = (chuanGio(g) || "09:00").split(":").map(Number); return [{ ds: dsSo(0, 23, pad), chon: h }, { ds: dsSo(0, 59, pad), chon: m }]; };
/*
 * Công tắc "Lên lịch lần kế tiếp" trong hộp Xong: bật sẵn với gói, tài chính, gia đình (lặp cố định);
 * tắt sẵn với Bảo dưỡng, Cá nhân và việc làm một lần (bấm Xong là xong gọn).
 */
/* v11: có lặp thì bật sẵn (kể cả Bảo dưỡng, Cá nhân); làm một lần thì tắt sẵn, bật lên phải chọn ngày. */
// Âm lịch luôn được máy chủ coi là lặp (năm/tháng Âm) nên bật sẵn, kể cả khi chu_ky = 0.
const lenLichMacDinh = (it) => !!it.trial || Number(it.chu_ky) > 0 || it.loai_lich === "am";
function doiLenLich() {
  doneCtx.lenLich = !doneCtx.lenLich;
  doneCtx.err = "";
  if (!doneCtx.lenLich) doneCtx.mo = doneCtx.mo === "ngay" ? "ngay" : null;
  veXong();
}
function updateNext() {
  if (doneCtx.nextDirty) return;
  const it = doneCtx.it, done = $("#dDate").value || iso(today());
  let d = nextDate(it, done);
  if (!d && it.loai_lich === "am" && done === iso(today())) d = parseD(it.goi_y_ke_tiep);
  $("#dNext").value = d ? iso(d) : "";
}
function confirmDone() {
  const it = doneCtx.it, t0 = iso(today());
  const done = $("#dDate").value || t0;
  const cost = $("#dCost").value;
  const params = { id: it.id, ghi_chu: $("#dNote").value.trim() };
  if (done !== t0) params.ngay_thuc_hien = done;
  if (cost !== "") params.chi_phi = Number(cost) || 0;
  const kmDone = $("#dKm") ? soKm($("#dKm").value) : null;
  if (kmDone != null) params.so_km = kmDone;
  const nxInput = $("#dNext");
  const once = !(Number(it.chu_ky) > 0), lenLich = doneCtx.lenLich;
  const nx = nxInput && nxInput.value ? nxInput.value : null;
  if (lenLich && once && !nx) {
    // Bật lên mà chưa có ngày: báo lỗi và mở luôn ô chọn ngày.
    doneCtx.err = "Chọn ngày cho kỳ tiếp theo, hoặc tắt Lặp lại kỳ sau.";
    doneCtx.mo = null;
    moXong("next");
    return;
  }
  if (lenLich && nx) {
    params.han_ke_tiep = nx;
    if (doneCtx.nextDirty) params.han_tu_chon = true;
  }
  // Giờ kỳ sau: gửi chung trong lệnh complete (hoàn tác một lần là trả lại hết).
  if (lenLich && doneCtx.gio !== (it.gio_nhac || "")) params.gio_nhac = doneCtx.gio;
  // Tắt "Lặp lại kỳ sau" = kết thúc thật. Gửi ket_thuc cả với mục một lần (Âm lịch / Dùng thử chu_ky 0),
  // nếu không chuyenLenhRpc sẽ tự tính kỳ sau và tạo lại mục. Kỳ cuối trả góp máy chủ tự đóng.
  if (!lenLich) { delete params.han_ke_tiep; delete params.han_tu_chon; if (!doneCtx.kyCuoi) params.ket_thuc = true; }
  const doiGia = params.chi_phi !== undefined && it.tien_te !== "USD"; // mục USD giữ giá USD
  const kySau = Number(it.tong_ky) > 0 ? { ky_hien_tai: (Number(it.ky_hien_tai) || 1) + 1 } : {};
  const preview = !lenLich ? { close: true } : { han: nx, hoan_den: null, trial: false, ...kySau, ...("gio_nhac" in params ? { gio_nhac: params.gio_nhac || null } : {}), ...(doiGia ? { chi_phi: params.chi_phi } : {}) };
  const op = enqueue({ action: "complete", itemId: it.id, params, preview, label: it.ten }, UNDO_MS);
  closeSheet();
  toastXong(!lenLich ? `Đã xong “${it.ten}”${doneCtx.kyCuoi ? " · trả xong" : once ? "" : " · đã đóng mục"}` : `Đã lưu · lần tới ${nx ? dmy(parseD(nx)) : "tự tính"}${params.gio_nhac ? " " + params.gio_nhac : ""}`, () => undoOp(op.ma));
}
/* Mở / đóng bộ chọn trong hộp Hoàn thành: ngày làm, mốc kỳ sau (lịch nhỏ), giờ (bánh xe). */
function moXong(v) {
  const c = doneCtx, t0 = iso(today());
  c.mo = c.mo === v ? null : v;
  if (c.mo === "ngay") moMC("dNgay", $("#dDate").value || t0, (k) => { $("#dDate").value = k; c.mo = null; if (!c.once) updateNext(); veXong(); }, t0);
  if (c.mo === "next") moMC("dNext", $("#dNext").value, (k) => { $("#dNext").value = k; c.nextDirty = true; c.err = ""; c.mo = null; veXong(); });
  if (c.mo === "gio" && !c.gio) c.gio = chuanGio(c.it.gio_nhac) || "09:00";
  veXong();
}
function doiGioXong() {
  moGio(doneCtx.gio, (g) => { doneCtx.gio = g; const b = $("#dGio"); b.textContent = g; b.classList.remove("ph"); });
}

/* Báo cáo: bấm một hạng mục để xem từng khoản trong kỳ. */
function openHM(hm) {
  const K = kyBaoCao(KY_BC[S.kyBC] ? S.kyBC : "thang", S.bcLech || 0);
  const r = dongBaoCao().filter((h) => h.hm === hm && h.d >= K.tu && h.d <= K.den && h.tien > 0).sort((a, b) => b.d - a.d);
  openSheet(`<h2>${esc(hm)}</h2><div class="sub-t">${K.nhan[0].toUpperCase() + K.nhan.slice(1)} · ${r.length} khoản · ${money(r.reduce((s, h) => s + h.tien, 0))}</div>
    ${r.map((h) => `<div class="cal-row"><div class="f1">${esc(h.ten)}<small>${dmy(h.d)}${h.so_km != null ? " · " + kmTxt(h.so_km) : ""}${h.ghi_chu ? " · " + esc(h.ghi_chu) : ""}</small></div><b>${money(h.tien)}</b></div>`).join("")}
    <p class="hint">Sai hạng mục? Mở mục đó, bấm Sửa và chọn lại hạng mục.</p>`);
}

/* ================= Ghi chú: Xong lần này / Tạo cho lần mới ================= */
/* Xong: chỉ chốt lần này (ngày, tiền, km lúc làm) vào Lịch sử. Thẻ chuyển sang chờ "Tạo cho lần mới". */
let renewCtx = null;
function openRenew(id) {
  const it = findItem(id);
  if (!it) return;
  const t0 = iso(today()), nx = kmKeTiep(it), xe = it.so_km != null || it.khoang_km != null || HM_XE.includes(String(it.hang_muc || "").trim());
  renewCtx = { it, mo: null, tao: soKm(it.khoang_km) > 0, gap: it.khoang_km ?? "" };
  openSheet(`<div class="sh-top"><h3>Hoàn thành: ${esc(it.ten)}</h3></div>
    <div class="gbox pd">
      <label class="lb">Ngày thực hiện</label><div id="rNgay"></div>
      <div class="g2f mt10">${xe ? `<div><label class="lb">Số KM lúc làm</label><input type="number" inputmode="numeric" id="rKm" placeholder="${nx ? "Dự kiến ~" + nx : "VD: 11500"}"></div>` : ""}
        <div ${xe ? "" : 'class="full"'}><label class="lb">Số tiền (VNĐ)</label><input type="number" inputmode="numeric" id="rCost" value="${Number(it.chi_phi) || ""}" placeholder="0"></div></div>
      <input id="rNote" placeholder="Ghi chú (tùy chọn), VD: tiệm Hùng, nhớt Motul">
    </div>
    ${xe ? `<div class="gbox pd" id="rLan"></div>` : ""}
    <div class="g-nut"><button class="btn-s" data-act="dongSheet">Đóng</button><button class="btn-p" data-act="confirmRenew" data-id="${esc(id)}">Lưu</button></div>
    <input type="hidden" id="rDate" value="${t0}">`);
  veRenew();
  if ($("#rKm")) $("#rKm").oninput = mocKm;
}
function veRenew() {
  const c = renewCtx;
  $("#rNgay").innerHTML = `<button class="pill2 ${c.mo ? "on" : ""}" data-act="rMo">${svgI("cal")}<span>${dmy(parseD($("#rDate").value) || today())}</span></button>${c.mo ? miniCal("rNgay") : ""}`;
  const lan = $("#rLan");
  if (!lan) return;
  lan.innerHTML = `<div class="sw-r"><div><b>Tạo kỳ định kỳ tiếp theo</b><small>${c.tao ? "Lần mới được tạo luôn theo khoảng km bên dưới" : "Tắt: thẻ chờ “Tạo lần mới”"}</small></div><button class="iosw ${c.tao ? "on" : ""}" data-act="rTao" role="switch" aria-checked="${c.tao}" aria-label="Tạo kỳ tiếp theo"><i></i></button></div>
    ${c.tao ? `<div class="g2f mt12 mb0"><div><label class="lb">Khoảng cách kỳ sau (+KM)</label><input type="number" inputmode="numeric" id="rGap" value="${esc(c.gap)}" placeholder="VD: 1500"></div>
      <div><label class="lb">Mốc kế tiếp</label><div class="pill2 ph" id="rMoc"></div></div></div>` : ""}`;
  if ($("#rGap")) $("#rGap").oninput = () => { c.gap = $("#rGap").value; mocKm(); };
  mocKm();
}
function mocKm() {
  const m = $("#rMoc");
  if (!m) return;
  const it = renewCtx.it, k = soKm($("#rKm") && $("#rKm").value), g = soKm($("#rGap") && $("#rGap").value), goc = k != null ? k : soKm(it.so_km);
  m.textContent = goc != null && g ? kmTxt(goc + g) : "—";
}
function confirmRenew(id) {
  const it = findItem(id);
  if (!it) return closeSheet();
  const done = $("#rDate").value || iso(today());
  const params = { id, ngay_thuc_hien: done, chi_phi: Number($("#rCost").value) || 0 };
  const k = $("#rKm") ? soKm($("#rKm").value) : null, note = $("#rNote").value.trim();
  if (k != null) params.so_km = k;
  if (note) params.ghi_chu = note;
  const gap = $("#rGap") ? soKm($("#rGap").value) : null;
  if (gap != null && gap > 0) { params.tao_lan_moi = true; params.khoang_km = gap; }
  const preview = { ngay_moc: done, chi_phi: params.chi_phi, cho_lan_moi: !params.tao_lan_moi, ...(k != null ? { so_km: k } : {}), ...(params.tao_lan_moi ? { khoang_km: gap } : {}) };
  const op = enqueue({ action: "complete", itemId: id, params, preview, label: it.ten }, UNDO_MS);
  closeSheet();
  toastXong(`Đã xong “${it.ten}” lần này`, () => undoOp(op.ma));
}
/* Tạo cho lần mới: điền sẵn số tiền cũ và mốc km = km lần này + khoảng cách cũ. */
function openLanMoi(id) {
  const it = findItem(id);
  if (!it) return;
  const nx = kmKeTiep(it), coKm = it.so_km != null;
  openSheet(`<h2>Tạo cho lần mới</h2><div class="sub-t">${esc(it.ten)}${it.ngay_moc ? ` · vừa làm ${dmy(parseD(it.ngay_moc))}${coKm ? ", " + kmTxt(it.so_km) : ""}` : ""}</div>
    <div class="row">
      ${coKm ? `<div class="field"><label>Lần tới ở (km)</label><input type="number" inputmode="numeric" id="nKm" value="${nx ?? ""}" placeholder="VD: ${(Number(it.so_km) || 0) + 1500}"></div>` : ""}
      <div class="field"><label>Chi phí dự kiến (VNĐ)</label><input type="number" inputmode="numeric" id="nCost" value="${Number(it.chi_phi) || ""}" placeholder="0"></div>
    </div>
    ${coKm ? `<div class="hint" id="nGap"></div>` : ""}
    <button class="primary" data-act="luuLanMoi" data-id="${esc(id)}">Lưu lần mới</button>`);
  const upd = () => { const k = soKm($("#nKm").value); $("#nGap").textContent = k != null && k > it.so_km ? `Cách lần này ${kmTxt(k - it.so_km)}.` : "Số km lần tới phải lớn hơn " + kmTxt(it.so_km) + "."; };
  if (coKm) { upd(); $("#nKm").oninput = upd; }
}
function luuLanMoi(id) {
  const it = findItem(id);
  if (!it) return closeSheet();
  const ch = { id, cho_lan_moi: false, chi_phi: Number($("#nCost").value) || 0 };
  if ($("#nKm")) {
    const k = soKm($("#nKm").value);
    if (k != null && !(k > Number(it.so_km))) return toast("Số km lần tới phải lớn hơn số km lần này.");
    ch.khoang_km = k != null ? k - Number(it.so_km) : "";
  }
  const preview = { cho_lan_moi: false, chi_phi: ch.chi_phi, ...("khoang_km" in ch ? { khoang_km: ch.khoang_km === "" ? null : ch.khoang_km } : {}) };
  enqueue({ action: "edit", itemId: id, params: ch, preview, label: it.ten }, 0);
  closeSheet();
  toast(`Đã tạo lần mới cho “${it.ten}”${ch.khoang_km ? " · ~" + kmTxt(Number(it.so_km) + ch.khoang_km) : ""}`);
  flush();
}

function luuTyGia() {
  const v = Math.round(Number($("#tyGia").value) || 0);
  if (v && (v < 1000 || v > 1000000)) return toast("Tỷ giá phải trong khoảng 1.000–1.000.000");
  S.tyGia = v || null;
  saveCache();
  enqueue({ action: "dat_ty_gia", params: { ty_gia: v || "" }, preview: null, label: "tỷ giá" }, 0);
  toast(v ? `Đã lưu 1 USD = ${money(v)}` : "Đã xóa tỷ giá");
  render();
  flush();
}

/* ================= Hủy trial / ngừng theo dõi ================= */
function openCancel(id, trialMode) {
  const it = findItem(id);
  if (!it) return;
  const url = safeUrl(it.link_huy);
  openSheet(`<h2>${trialMode ? "Đã hủy trial?" : laGhi(it) ? "Bỏ ghi chú này?" : "Ngừng theo dõi?"}</h2><div class="sub-t">${esc(it.ten)}</div>
    <p class="hint fs14 mt0 mb12">${trialMode ? "Đánh dấu đã hủy đăng ký: mục này đóng lại và không nhắc nữa." : laGhi(it) ? "Thẻ ghi chú biến khỏi màn hình chính. Các lần đã ghi vẫn nằm trong Lịch sử và Báo cáo." : "Mục này chuyển sang “Đã hủy”, không nhắc nữa. Lịch sử vẫn được giữ."}</p>
    ${url ? `<a class="ghost a-nut" href="${esc(url)}" target="_blank" rel="noopener">Mở trang hủy ↗</a>` : ""}
    <div class="field"><label>Ghi chú (tùy chọn)</label><input id="cNote" placeholder="${trialMode ? "VD: không cần nữa" : ""}"></div>
    <button class="primary nen-bad" data-act="confirmCancel" data-id="${esc(id)}">${trialMode ? "Đã hủy xong" : laGhi(it) ? "Bỏ ghi chú" : "Ngừng theo dõi"}</button>`);
}
function confirmCancel(id) {
  const it = findItem(id);
  if (!it) return closeSheet();
  const note = (($("#cNote") && $("#cNote").value) || "").trim();
  const op = enqueue({ action: "cancel", itemId: id, params: { id, ghi_chu: note || (it.trial ? "Đã hủy trial" : "Ngừng theo dõi") }, preview: {}, label: it.ten }, UNDO_MS);
  closeSheet();
  toast(`Đã đóng “${it.ten}”`, () => undoOp(op.ma));
}

/* ================= Trial: hủy hay giữ ================= */
function openTrial(id) {
  const it = findItem(id);
  if (!it) return;
  const han = parseD(it.han), url = safeUrl(it.link_huy);
  openSheet(`<h2>${esc(it.ten)}</h2>
    <div class="sub-t">${han ? `Hết dùng thử và bắt đầu trừ tiền <b>${dayLabel(han)}</b>` : "Đang dùng thử"}${it.chi_phi ? ` · ${tienMuc(it)}/tháng` : ""}</div>
    <div class="choice">
      ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener"><b>Mở trang hủy ↗</b><small>Hủy trên trang của dịch vụ, rồi quay lại bấm “Tôi đã hủy”.</small></a>` : ""}
      <button class="bad" data-act="cancelTrial" data-id="${esc(id)}"><b>Tôi đã hủy</b><small>Đóng mục này, không nhắc nữa.</small></button>
      <button class="ok" data-act="done" data-id="${esc(id)}"><b>Giữ, trả tiền tiếp</b><small>Chuyển thành gói trả tiền, nhắc gia hạn mỗi tháng.</small></button>
    </div>`);
}

/* ================= Thẻ tín dụng: phí thường niên ================= */
function openFee(id) {
  const it = findItem(id);
  if (!it) return;
  const han = parseD(it.han), url = safeUrl(it.link_huy), nx = nextDate(it, iso(today()));
  openSheet(`<h2>${esc(it.ten)}</h2>
    <div class="sub-t">Phí thường niên${it.chi_phi ? " " + tienMuc(it) : ""}${han ? ` · hạn ${dayLabel(han)}` : ""}</div>
    <div class="choice">
      <button class="ok" data-act="done" data-id="${esc(id)}"><b>Đã đóng phí</b><small>Ghi số tiền vào Lịch sử${nx ? `, hạn chuyển sang ${dmy(nx)}` : ""}.</small></button>
      <button class="ok" data-act="mienPhi" data-id="${esc(id)}"><b>Đã xin miễn phí</b><small>Ghi 0đ (được miễn)${nx ? `, hạn chuyển sang ${dmy(nx)}` : ""}.</small></button>
      ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener"><b>Mở trang ngân hàng ↗</b><small>Xem phí hoặc gửi yêu cầu miễn phí.</small></a>` : ""}
    </div>`);
}
function confirmFree(id) {
  const it = findItem(id);
  if (!it) return closeSheet();
  const nx = nextDate(it, iso(today()));
  const params = { id, chi_phi: 0, ghi_chu: "Được miễn phí thường niên" };
  const preview = nx ? { han: iso(nx), hoan_den: null } : { close: true };
  const op = enqueue({ action: "complete", itemId: id, params, preview, label: it.ten }, UNDO_MS);
  closeSheet();
  toast(`Đã ghi miễn phí · hạn tới ${nx ? dmy(nx) : "tự tính"}`, () => undoOp(op.ma));
}

/* ================= Hoãn ================= */
function snooze(id) {
  const it = findItem(id);
  if (!it) return;
  const until = addDays(today(), 2);
  closeSheet();
  const op = enqueue({ action: "snooze", itemId: id, params: { id, so_ngay: 2 }, preview: { hoan_den: iso(until) }, label: it.ten }, UNDO_MS);
  toast(`Đã hoãn · nhắc lại ${WD[until.getDay()]} ${dm(until)}`, () => undoOp(op.ma));
}

/* ================= Chi tiết & sửa ================= */
/* ============ Lịch Âm (chép nguyên từ AmLich.gs, thuật toán Hồ Ngọc Đức, UTC+7) ============ */
var AL_TZ = 7;

/* ---------------- Thuật toán lịch Âm ---------------- */

function al_jdFromDate(dd, mm, yy) {
  var a = Math.floor((14 - mm) / 12);
  var y = yy + 4800 - a;
  var m = mm + 12 * a - 3;
  var jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
  if (jd < 2299161) jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
  return jd;
}

function al_jdToDate(jd) {
  var a, b, c;
  if (jd > 2299160) {
    a = jd + 32044;
    b = Math.floor((4 * a + 3) / 146097);
    c = a - Math.floor((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  var d = Math.floor((4 * c + 3) / 1461);
  var e = c - Math.floor((1461 * d) / 4);
  var m = Math.floor((5 * e + 2) / 153);
  var day = e - Math.floor((153 * m + 2) / 5) + 1;
  var month = m + 3 - 12 * Math.floor(m / 10);
  var year = b * 100 + d - 4800 + Math.floor(m / 10);
  return [day, month, year];
}

function al_newMoon(k) {
  var T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = Math.PI / 180;
  var Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 = Jd1 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  var M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  var Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  var F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  var C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  var deltat;
  if (T < -11) deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
  else deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Jd1 + C1 - deltat;
}

function al_sunLongitude(jdn) {
  var T = (jdn - 2451545.0) / 36525, T2 = T * T, dr = Math.PI / 180;
  var M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  var L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  var DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
  var L = (L0 + DL) * dr;
  return L - Math.PI * 2 * Math.floor(L / (Math.PI * 2));
}

function al_getSunLongitude(dayNumber, tz) {
  return Math.floor(al_sunLongitude(dayNumber - 0.5 - tz / 24) / Math.PI * 6);
}

function al_getNewMoonDay(k, tz) {
  return Math.floor(al_newMoon(k) + 0.5 + tz / 24);
}

function al_getLunarMonth11(yy, tz) {
  var off = al_jdFromDate(31, 12, yy) - 2415021;
  var k = Math.floor(off / 29.530588853);
  var nm = al_getNewMoonDay(k, tz);
  if (al_getSunLongitude(nm, tz) >= 9) nm = al_getNewMoonDay(k - 1, tz);
  return nm;
}

function al_getLeapMonthOffset(a11, tz) {
  var k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  var last, i = 1;
  var arc = al_getSunLongitude(al_getNewMoonDay(k + i, tz), tz);
  do {
    last = arc;
    i++;
    arc = al_getSunLongitude(al_getNewMoonDay(k + i, tz), tz);
  } while (arc != last && i < 14);
  return i - 1;
}

/** Dương → Âm. Trả về {ngay, thang, nam, nhuan}. */
function solarToLunar(dd, mm, yy) {
  var tz = AL_TZ;
  var dayNumber = al_jdFromDate(dd, mm, yy);
  var k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
  var monthStart = al_getNewMoonDay(k + 1, tz);
  if (monthStart > dayNumber) monthStart = al_getNewMoonDay(k, tz);
  var a11 = al_getLunarMonth11(yy, tz);
  var b11 = a11;
  var lunarYear;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = al_getLunarMonth11(yy - 1, tz);
  } else {
    lunarYear = yy + 1;
    b11 = al_getLunarMonth11(yy + 1, tz);
  }
  var lunarDay = dayNumber - monthStart + 1;
  var diff = Math.floor((monthStart - a11) / 29);
  var lunarLeap = false;
  var lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    var leapMonthDiff = al_getLeapMonthOffset(a11, tz);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff == leapMonthDiff) lunarLeap = true;
    }
  }
  if (lunarMonth > 12) lunarMonth = lunarMonth - 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return { ngay: lunarDay, thang: lunarMonth, nam: lunarYear, nhuan: lunarLeap };
}

/** Âm → Dương. Trả về Date (0h giờ địa phương), hoặc null nếu năm đó không có tháng nhuận được hỏi. */
function lunarToSolar(ngay, thang, nam, nhuan) {
  var tz = AL_TZ, a11, b11;
  if (thang < 11) {
    a11 = al_getLunarMonth11(nam - 1, tz);
    b11 = al_getLunarMonth11(nam, tz);
  } else {
    a11 = al_getLunarMonth11(nam, tz);
    b11 = al_getLunarMonth11(nam + 1, tz);
  }
  var k = Math.floor(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  var off = thang - 11;
  if (off < 0) off += 12;
  if (b11 - a11 > 365) {
    var leapOff = al_getLeapMonthOffset(a11, tz);
    var leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (nhuan && thang != leapMonth) return null;
    if (nhuan || off >= leapOff) off += 1;
  } else if (nhuan) {
    return null;
  }
  var monthStart = al_getNewMoonDay(k + off, tz);
  var monthLen = al_getNewMoonDay(k + off + 1, tz) - monthStart;
  var d = al_jdToDate(monthStart + Math.min(ngay, monthLen) - 1); // ngày 30 ở tháng thiếu → ngày 29
  return new Date(d[2], d[1] - 1, d[0]);
}

/* ============ Lịch tháng: chấm màu cho ngày có việc / sự kiện ============ */
let CAL = null;
/** "15/11" hoặc "15/11N" → {ngay, thang, nhuan}; sai dạng thì null. */
function docNgayAm(s) {
  const t = String(s || "").replace(/ /g, "").toUpperCase(), nhuan = t.endsWith("N");
  const [ngay, thang] = (nhuan ? t.slice(0, -1) : t).split("/").map(Number);
  return ngay >= 1 && ngay <= 30 && thang >= 1 && thang <= 12 ? { ngay, thang, nhuan } : null;
}
/** Ngày Âm của mọi ngày trong khoảng, dạng {"2026-12-04": {ngay, thang, nam, nhuan}}. */
function lichAm(from, to) {
  const out = {};
  for (let d = from; d <= to; d = addDays(d, 1)) out[iso(d)] = solarToLunar(d.getDate(), d.getMonth() + 1, d.getFullYear());
  return out;
}
/**
 * Mọi lần đến hạn của các việc trong khoảng [from, to]. Lần tới là `han`; các kỳ sau được vẽ thêm ("dự kiến"):
 * Dương lịch cộng dần chu kỳ, Âm lịch dò theo ngày Âm (mỗi năm hoặc mỗi tháng).
 */
function calOccurrences(from, to, am) {
  const out = [];
  for (const it of viewItems()) {
    let d = parseD(it.han);
    if (!d) continue;
    const n = Number(it.chu_ky) || 0, lap = n > 0 && it.loai_lich !== "am" && !it.trial;
    const conKy = Number(it.tong_ky) > 0 ? Number(it.tong_ky) - (Number(it.ky_hien_tai) || 1) + 1 : 400;
    for (let k = 0; d && d <= to && k < Math.min(400, conKy); k++) {
      if (d >= from) out.push({ d, it, du_kien: k > 0 });
      if (!lap) break;
      d = nextDate({ ...it, han: iso(d), tong_ky: null }, iso(d));
    }
    const na = it.loai_lich === "am" && n > 0 ? docNgayAm(it.ngay_am) : null;
    if (!na) continue;
    const han = parseD(it.han);
    for (const [k, L] of Object.entries(am)) {
      const x = parseD(k);
      if (x <= han) continue;
      // Ngày 30 mà tháng Âm thiếu thì dùng ngày 29 (giống backend).
      const khop = L.ngay === na.ngay || (na.ngay === 30 && L.ngay === 29 && am[iso(addDays(x, 1))]?.ngay === 1);
      if (!khop) continue;
      // "15/11N": tháng 11 nhuận nếu năm đó có, không thì tháng 11 thường. "15/11": chỉ tháng thường.
      const dungThang = L.thang === na.thang && (L.nhuan ? na.nhuan : !na.nhuan || !lunarToSolar(na.ngay, na.thang, L.nam, true));
      if (it.don_vi !== "nam" || dungThang) out.push({ d: x, it, du_kien: true });
    }
  }
  for (const e of S.events) { const d = parseD(e.ngay); if (d && d >= from && d <= to) out.push({ d, ev: e }); }
  // Lần đã xong / tự hoàn thành / đã hủy (Lịch sử): hiện mờ, có dấu ✓ hoặc gạch ngang. Khoản chi lẻ không hiện.
  const tuS = iso(from), denS = iso(to);
  for (const h of S.history) if (h.ngay >= tuS && h.ngay <= denS && !String(h.id).startsWith("CHI_")) out.push({ d: parseD(h.ngay), h: { ...h, ket_qua: h.ket_qua || (laDongHuy(h) ? "huy" : "xong") } });
  for (const x of SK_QUA) if (x.ngay >= tuS && x.ngay <= denS && !S.history.some((h) => h.id === x.id && h.ngay === x.ngay)) out.push({ d: parseD(x.ngay), h: { ...x, chi_phi: 0, ket_qua: "tu_dong" } });
  // Lịch Google: sự kiện nhiều ngày thì chấm ở mọi ngày nó kéo dài.
  for (const e of S.gcal) {
    const a = parseD(e.bat_dau), b = parseD(e.ket_thuc) || a;
    for (let d = a; d && d <= b && d <= to; d = addDays(d, 1)) if (d >= from) out.push({ d, gg: e });
  }
  return out;
}
function initCal() {
  const t = today();
  CAL = { y: t.getFullYear(), m: t.getMonth(), sel: iso(t) };
}
function calMove(step) {
  const d = new Date(CAL.y, CAL.m + step, 1), t = today();
  CAL.y = d.getFullYear(); CAL.m = d.getMonth();
  CAL.sel = CAL.y === t.getFullYear() && CAL.m === t.getMonth() ? iso(t) : iso(d);
  render();
}
function calColor(o) {
  if (o.gg) return "gg";
  if (o.h) return "done";
  return "viec";
}
function renderLich() {
  if (!CAL) initCal();
  return headerHTML("Lịch") + `<div class="pg">${calHTML()}</div>`;
}
function calHTML() {
  const first = new Date(CAL.y, CAL.m, 1), start = addDays(first, -((first.getDay() + 6) % 7)); // tuần bắt đầu Thứ Hai
  const end = addDays(start, 41), t = iso(today());
  const am = lichAm(start, end), occ = calOccurrences(start, end, am), byDay = {};
  for (const o of occ) (byDay[iso(o.d)] ||= []).push(o);
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i), k = iso(d), list = byDay[k] || [];
    if (i === 35 && d.getMonth() !== CAL.m) break; // bỏ hàng thứ 6 nếu toàn ngày tháng sau
    if (d.getMonth() !== CAL.m) { cells.push(`<div class="cal-rong"></div>`); continue; } // ngày tháng trước/sau: để trống như bản thiết kế
    const colors = [...new Set(list.map(calColor))].slice(0, 3), L = am[k], ram = L.ngay === 1 || L.ngay === 15;
    const amTxt = ram ? `${L.ngay}/${L.thang}${L.nhuan ? "N" : ""}` : L.ngay;
    cells.push(`<button data-act="calDay" data-v="${k}" class="${d.getMonth() !== CAL.m ? "out" : ""} ${k < t ? "past" : ""} ${k === t ? "today" : ""} ${k === CAL.sel ? "sel" : ""}">
      <span>${d.getDate()}</span><small class="am ${ram ? "ram" : ""}">${amTxt}</small><span class="dots">${colors.map((c) => `<i class="dot-${c}"></i>`).join("")}</span></button>`);
  }
  const sel = parseD(CAL.sel);
  const thuTu = (o) => (o.h ? 4 : o.gg ? 2 + (gioGG(o.gg, CAL.sel) ? 1 : 0) : o.ev ? 1 : 0);
  const dayList = (byDay[CAL.sel] || []).sort((a, b) => thuTu(a) - thuTu(b) || (a.gg && b.gg ? (gioGG(a.gg, CAL.sel) < gioGG(b.gg, CAL.sel) ? -1 : 1) : 0));
  const row = (o) => {
    if (o.h) {
      const huy = o.h.ket_qua === "huy";
      return `<div class="grow mo"><div class="ico k-xong">${svgI(huy ? "x" : "check")}</div><div class="gmid"><div class="gtt"><span class="gten ${huy ? "gach" : ""}">${esc(o.h.ten)}</span></div>
        <div class="gsub"><span>${huy ? "Đã hủy" : o.h.ket_qua === "tu_dong" ? "Tự hoàn thành" : "Đã xong"}</span>${Number(o.h.chi_phi) > 0 ? `<span class="tien">${money(o.h.chi_phi)}</span>` : ""}</div></div>
        <div class="gr"><span class="bdg ${huy ? "huy" : "xong"}">${huy ? "Đã hủy" : "Đã xong"}</span></div></div>`;
    }
    if (o.gg) return ggRow(o.gg, CAL.sel);
    if (o.ev) return `<div class="grow cur-d"><div class="ico k-ev">${svgI("cal")}</div><div class="gmid"><div class="gtt"><span class="gten">${esc(o.ev.ten)}</span></div><div class="gsub"><span>Sự kiện từ lịch</span></div></div></div>`;
    const it = o.it, n = diffDays(o.d), tre = !o.du_kien && n < 0;
    const b = o.du_kien ? `<span class="bdg">Dự kiến</span>` : n < 0 ? `<span class="bdg tre">Trễ ${-n} ngày</span>` : n === 0 ? `<span class="bdg nay">${it.gio_nhac ? esc(it.gio_nhac) : "Hôm nay"}</span>` : `<span class="bdg${satHan(n)}">${conNgay(n)}</span>`;
    const sub = [it.gio_nhac ? `<span>${esc(it.gio_nhac)}</span>` : "", it.loai_lich === "am" ? `<span class="am">${amCua(o.d)} ÂL</span>` : "",
      tienMuc(it) ? `<span class="tien">${tienMuc(it)}</span>` : "", `<span>${o.du_kien ? "Lần lặp sau" : laSuKien(it) ? "Sự kiện" : "Lời nhắc"}</span>`].join("");
    return `<div class="grow ${tre ? "tre" : ""}" data-act="calOpen" data-id="${esc(it.id)}">${icoBox(it)}<div class="gmid"><div class="gtt"><span class="gten">${esc(it.ten)}</span></div><div class="gsub">${sub}</div></div><div class="gr">${b}${chev()}</div></div>`;
  };
  return `<div class="gbox lich"><div class="cal-nav"><button class="nav-b" data-act="calMove" data-v="-1" aria-label="Tháng trước">‹</button>
      <b>Tháng ${CAL.m + 1} / ${CAL.y}</b><button class="nav-b" data-act="calMove" data-v="1" aria-label="Tháng sau">›</button></div>
    <div class="cal-grid">${["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((w) => `<div class="wd">${w}</div>`).join("")}${cells.join("")}</div>
    <div class="cal-legend"><span><i class="dot-viec"></i>Việc</span><span><i class="dot-gg"></i>Google</span><span><i class="dot-done"></i>Đã xong/Hủy</span></div></div>
    ${gh3(`Ngày ${dmy(sel)} · ${amCua(sel)} ÂL`)}
    ${gbox(dayList.length ? dayList.map(row).join("") : `<div class="g-empty">Không có việc nào.</div>`)}`;
}

const kvRow = (k, v) => (v ? `<div class="kv"><span>${k}</span><b>${v}</b></div>` : "");
function trangThai(it) {
  const h = parseD(it.han), sz = snoozed(it);
  if (sz) return `Đang hoãn tới ${dmy(sz)}`;
  if (!h) return "Chưa có hạn";
  const n = diffDays(h);
  return n < 0 ? `<span class="c-tre">Quá hạn ${-n} ngày</span>` : n === 0 ? "Đến hạn hôm nay" : `Còn ${n} ngày`;
}
/* MO-TB-BAT-DAU
 * Bấm thông báo đẩy của một mục → mở thẳng Chi tiết mục đó (v11.2).
 * App đang đóng: service worker mở ./?open=<id>; app đang chạy/nền: nhận tin OPEN_ITEM.
 * Dữ liệu chưa có (cache trống) thì chờ: render() gọi moChoMo() sau mỗi lần vẽ. Chỉ báo "không còn" sau khi
 * đã đồng bộ được với Sheet trong lần mở app này (S.daDongBo), không kết luận từ cache cũ.
 */
let CHO_MO = (() => { try { return new URLSearchParams(location.search).get("open") || ""; } catch { return ""; } })();
function xoaOpenUrl() {
  try {
    const u = new URL(location.href);
    if (!u.searchParams.has("open")) return;
    u.searchParams.delete("open");
    history.replaceState(history.state, "", u.pathname + (u.search || "") + u.hash);
  } catch { /* trình duyệt cũ */ }
}
function moMucTuThongBao(id) { CHO_MO = String(id || ""); moChoMo(); }
function moChoMo() {
  if (!CHO_MO) return false;
  const id = CHO_MO;
  if (!findItem(id)) {
    if (S.daDongBo && !S.loading) { CHO_MO = ""; xoaOpenUrl(); toast("Mục này không còn trong danh sách"); }
    return false;
  }
  CHO_MO = "";
  xoaOpenUrl();
  if (S.tab !== "home") ACT.tab(null, "home");
  openDetail(id);
  return true;
}
/* MO-TB-HET */
function openDetail(id) {
  const it = findItem(id);
  if (!it) return;
  const han = parseD(it.han), url = safeUrl(it.link_huy), i = esc(id);
  if (!S.histAt) loadHistory(false);
  const hist = viewHist().filter((h) => h.id === id).slice(0, 8);
  const histHTML = hist.length ? gh3("Các lần gần đây") + gbox(hist.map((h) => `<div class="kv"><span>${dmy(parseD(h.ngay))}${h.so_km != null ? " · " + kmTxt(h.so_km) : ""}</span><b>${money(h.chi_phi)}${h.tien_goc ? " (" + esc(h.tien_goc) + ")" : ""}${h.khong_tinh_bc ? " · không tính báo cáo" : ""}${h.ghi_chu ? `<small>${esc(h.ghi_chu)}</small>` : ""}</b></div>`).join("")) : "";
  const tong = Number(it.tong_ky) || 0, ky = Number(it.ky_hien_tai) || 1;
  const pill = [laGhi(it) ? "Ghi chú" : laSuKien(it) ? "Sự kiện" : "Lời nhắc", it.trial ? "Dùng thử" : "", tong ? `Kỳ ${ky}/${tong}` : ""].filter(Boolean).join(" · ");
  const top = `<div class="sh-top"><div class="sh-tt"><span class="kpill ${laSuKien(it) ? "ev" : ""}">${pill}</span><h3>${esc(it.ten)}</h3></div><button class="txt-b" data-act="dongSheet">Đóng</button></div>`;
  if (laGhi(it)) {
    const ngay = parseD(it.ngay_moc), nx = kmKeTiep(it);
    return openSheet(top + gbox(`
      ${kvRow("Trạng thái", it.cho_lan_moi ? "Đã xong lần này · chờ tạo lần mới" : "Đang theo dõi · không nhắc")}
      ${kvRow("Lần gần nhất", ngay ? dayLabel(ngay) : "—")}
      ${kvRow("Hạng mục", esc(hangMuc(it)))}
      ${it.so_km != null ? kvRow("KM", kmTxt(it.so_km) + (nx && !it.cho_lan_moi ? ` → ~${kmTxt(nx)}` : "")) : ""}
      ${kvRow("Số tiền", money(it.chi_phi))}
      ${it.ghi_chu ? kvRow("Ghi chú", esc(it.ghi_chu)) : ""}`) + histHTML + `
      <div class="nut-c"><button class="btn-p" data-act="${actGhi(it)}" data-id="${i}">${it.cho_lan_moi ? "Tạo cho lần mới" : "Hoàn thành lần thay này"}</button></div>
      ${nutChiTiet(it)}`);
  }
  const nhac = it.moc_nhac ? `Mốc nhắc: khi còn ${esc(it.moc_nhac)} ngày${it.gio_nhac ? ` · đúng giờ ${esc(it.gio_nhac)}` : ""}`
    : it.gio_nhac ? nhacTomTat(phutTruocApp(it), true)
    : nhacTomTat(ngayNhacSang({ ...it, moc_nhac: "" })[0] || 0, false);
  let chinh;
  if (laSuKien(it)) chinh = `<p class="hint c">Sự kiện: qua ngày tự hoàn thành${Number(it.chu_ky) > 0 ? " và chuyển sang lần sau" : ""}, không cần bấm gì.</p>`;
  else {
    const nhan = mainLabel(it) === "Xong" ? (it.nhom === "tc" ? "Đã thanh toán" : "Hoàn thành") : mainLabel(it);
    const phu = [it.nhom === "sub" && !it.trial ? `<button class="btn-s" data-act="cancelItem" data-id="${i}">Hủy gói</button>` : "",
      snoozed(it) || it.trial ? "" : `<button class="btn-s" data-act="snooze" data-id="${i}">Hoãn 2 ngày</button>`].filter(Boolean);
    chinh = `<div class="nut-c"><button class="btn-p" data-act="${mainAct(it)}" data-id="${i}">${nhan}</button>${phu.length ? `<div class="${phu.length > 1 ? "g2" : ""}">${phu.join("")}</div>` : ""}</div>`;
  }
  openSheet(top + gbox(`
    ${kvRow("Trạng thái", trangThai(it))}
    ${kvRow(it.trial ? "Trừ tiền" : "Thời gian", han ? dayLabel(han) + (it.gio_nhac ? " · " + esc(it.gio_nhac) : "") : "—")}
    ${it.loai_lich === "am" && han ? kvRow("Âm lịch", amCua(han) + " ÂL") : ""}
    ${kvRow("Lặp lại", repeatText(it) + (tong ? ` · Kỳ ${ky}/${tong}` : ""))}
    ${kvRow("Cảnh báo", nhac + (seNhacTxt(it, loaiMuc(it)) ? `<small class="se-nhac">${esc(seNhacTxt(it, loaiMuc(it)))}</small>` : ""))}
    ${kvRow("Hạng mục", esc(hangMuc(it)))}
    ${kvRow("Số tiền", (tienMuc(it) || "0đ") + (it.tien_te === "USD" && S.tyGia && it.chi_phi ? ` ≈ ${money(vnd(it))}` : "") + (it.khong_tinh_bc ? "<small>Không tính vào Đã chi</small>" : ""))}
    ${it.kieu_tru ? kvRow("Trả tiền", KIEU_TRU[it.kieu_tru]) : ""}
    ${it.ghi_chu ? kvRow("Ghi chú", esc(it.ghi_chu)) : ""}
    ${url ? kvRow(it.nhom === "tc" ? "Ngân hàng" : "Trang hủy", `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(url.replace(/^https?:\/\//, "").slice(0, 32))} ↗</a>`) : ""}`) + histHTML + chinh + nutChiTiet(it));
}

/* Hàng nút cuối Chi tiết: Sửa · Ghim · Xóa. Xóa không hỏi lại, có 5 giây hoàn tác. */
const nutChiTiet = (it) => `<div class="g3"><button class="btn-s" data-act="edit" data-id="${esc(it.id)}">Sửa</button>
    <button class="btn-s" data-act="ghimMuc" data-id="${esc(it.id)}">${it.ghim_muc ? "Bỏ ghim" : "Ghim lên"}</button>
    <button class="btn-s red" data-act="xoaMuc" data-id="${esc(it.id)}">Xóa</button></div>`;
function xoaMuc(id) {
  const it = findItem(id);
  if (!it) return closeSheet();
  const op = enqueue({ action: "cancel", itemId: id, params: { id, ghi_chu: "Đã xóa" }, preview: {}, label: it.ten }, UNDO_MS);
  closeSheet();
  toast(`Đã xóa “${it.ten}”`, () => undoOp(op.ma));
}
function ghimMuc(id) {
  const it = findItem(id);
  if (!it) return closeSheet();
  const v = !it.ghim_muc;
  enqueue({ action: "edit", itemId: id, params: { id, ghim_muc: v }, preview: { ghim_muc: v }, label: it.ten }, 0);
  closeSheet();
  toast(v ? `Đã ghim “${it.ten}”` : `Đã bỏ ghim “${it.ten}”`);
  flush();
}
