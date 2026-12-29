import { e, fmt_num, safe, sum, date_id, authIconPlaceholder, logoutButton } from '../../lib/utils/legacy-view-helpers.js';
export function renderSummaryControls(model){
const { d, user, success, error, edit, isAdmin, msg, imports, total, per, pg, rows, totals, monthDays, calendarDays, monthLabel, importId, previousImportId, currentImport, detailRows, chartOpen, chartClasses, chartEmpty, spkRecordsByDate, pics, sectionOptions, sectionAdminCatalog, editingPicCode, chartIdentities, calendarPayload, today } = model;
let out='';
    out += String(fmt_num(totals['total_spk']));
    out += "</div><div class=\"kpi-note\">Seluruh data pada periode terpilih</div></article><article class=\"kpi open\"><div class=\"kpi-label\">SPK Open</div><div class=\"kpi-value\">";
    out += String(fmt_num(totals['open']));
    out += "</div><div class=\"kpi-note\">Masih dalam proses</div></article><article class=\"kpi closed\"><div class=\"kpi-label\">SPK Close</div><div class=\"kpi-value\">";
    out += String(fmt_num(totals['closed']));
    out += "</div><div class=\"kpi-note\">Sudah selesai</div></article><article class=\"kpi percent\"><div class=\"kpi-label\">Persentase Open</div><div class=\"kpi-value\">";
    out += String(fmt_num(totals['pct_open'], 1));
    out += "<span style=\"font-size:14px\">%</span></div><div class=\"kpi-note\">Dari total SPK periode ini</div></article><article class=\"kpi lead-time\"><div class=\"kpi-label\">Lead Time SPK</div><div class=\"kpi-value\">";
    out += Number.isFinite(totals['lead_time_spk']) ? String(fmt_num(totals['lead_time_spk'], 1)) : "—";
    out += "<span class=\"kpi-unit\"> hari</span></div><div class=\"kpi-note\">Rata-rata durasi SPK OPEN</div></article></section>\n <section class=\"panel\" aria-labelledby=\"matrixTitle\"><div class=\"matrix-banner\"><strong id=\"matrixTitle\">Monitoring SPK Estate PG1</strong><span class=\"matrix-update\">Update <time>";
    out += totals.reference_date ? e(totals.reference_date.split('-').reverse().join('/')) : '-';
    out += "</time></span></div>\n <div class=\"matrix-tools\"><div class=\"matrix-filter-group\"><input id=\"matrixSearch\" type=\"search\" placeholder=\"Cari nama petugas\" aria-label=\"Cari nama petugas\"><select id=\"matrixSection\" aria-label=\"Filter bagian\"><option value=\"\">Semua bagian</option>";
    for (const section of [...new Set(rows.map(r => r.bagian).filter(Boolean))].sort()) {
        out += "<option value=\"";
        out += String(e(section));
        out += "\">";
        out += String(e(section));
        out += "</option>";
    }
    out += "</select><select id=\"matrixSort\" aria-label=\"Urutkan petugas\"><option value=\"open\">SPK open terbanyak</option><option value=\"total\">Total terbanyak</option><option value=\"old\">SPK terlama</option><option value=\"name\">Nama A\u2013Z</option></select></div><span class=\"matrix-count\" id=\"matrixCount\"></span></div>\n <div class=\"panel-body\"><div class=\"matrix-wrap activity-matrix\" id=\"activityMatrix\"><table class=\"excel-table\" style=\"--day-count:";
return out;
}
