import { e, fmt_num, date, safe, sum, date_id, authIconPlaceholder, logoutButton } from '../../lib/utils/legacy-view-helpers.js';
export function renderActivityMatrix(model){
const { d, user, success, error, edit, isAdmin, msg, imports, total, per, pg, rows, totals, monthDays, calendarDays, monthLabel, importId, previousImportId, currentImport, detailRows, chartOpen, chartClasses, chartEmpty, spkRecordsByDate, pics, sectionOptions, sectionAdminCatalog, editingPicCode, chartIdentities, calendarPayload, today } = model;
let out='';
    out += String(monthDays);
    out += "\"><colgroup><col class=\"number-column\" style=\"width:4%\"><col style=\"width:12%\"><col style=\"width:11%\"><col style=\"width:6%\">";
    for (let d = 1; d <= monthDays; d++) {
        out += "<col class=\"day-column\" style=\"width:calc(61% / ";
        out += String(monthDays);
        out += ")\">\n";
    }
    out += "<col style=\"width:6%\"></colgroup><thead><tr><th class=\"identity number-col\" scope=\"col\">No</th><th class=\"identity name-col\" scope=\"col\">Nama</th><th class=\"identity part-col\">Bagian</th><th class=\"identity open-col\">SPK Open</th>";
    for (let d = 1; d <= monthDays; d++) {
        const meta = calendarDays[d], special = meta.holiday ? "holiday" : meta.is_weekend ? "weekend" : "", isCurrentDay = meta.date === today;
        out += "<th class=\"day-head-cell ";
        out += String(special);
        out += " ";
        out += String((meta['weekday'] === 7 ? 'sunday' : ''));
        out += " ";
        out += String(isCurrentDay ? 'today' : '');
        out += "\" scope=\"col\"><button type=\"button\" class=\"day-head\" data-date=\"";
        out += String(e(meta['date']));
        out += "\" aria-label=\"Detail SPK tanggal ";
        out += String(e(date_id(meta['date'])));
        out += "";
        out += String(meta['is_weekend'] ? ', hari Minggu' : '');
        out += "";
        out += String(meta['holiday'] ? ', hari libur ' + meta['holiday'] : '');
        out += "\" data-matrix-tooltip=\"Klik untuk melihat detail SPK \u00b7 ";
        out += String(e(date_id(meta['date'])));
        out += "\"><span>";
        out += String(d);
        out += "</span>";
        if (meta['holiday']) {
            out += "<small>LIBUR</small>";
        } else if (meta['is_weekend']) {
            out += "<small>LIBUR</small>";
        }
        out += "</button></th>";
    }
    out += "<th class=\"total-head\" scope=\"col\">Total SPK</th></tr></thead><tbody>";
    for (const row of rows) {
        const rowOld = Object.values(row.daily_open_age).reduce((a, b) => a + b.over_7_days, 0);
        out += "<tr data-created-by=\"";
        out += String(e(row['nama'] === 'Tanpa Created By' ? '__empty__' : row['created_by']));
        out += "\" data-section=\"";
        out += String(e(row['bagian']));
        out += "\" data-open=\"";
        out += String(row['open']);
        out += "\" data-total=\"";
        out += String(row['total']);
        out += "\" data-old=\"";
        out += String(rowOld);
        out += "\"><td class=\"row-number\"></td><td class=\"name spk-nama-cell\" title=\"";
        out += String(e(row['nama']));
        out += "\"><button type=\"button\" class=\"pic-detail-trigger\" data-pic=\"";
        out += String(e(row['created_by']));
        out += "\">";
        out += String(e(row['nama']));
        out += "</button></td><td class=\"part spk-bagian-cell\" title=\"";
        out += String(e(row['bagian']));
        out += "\">";
        out += String(e(row['bagian']));
        out += "</td><td class=\"open\">";
        out += String(fmt_num(row['open']));
        out += "</td>";
        for (let d = 1; d <= monthDays; d++) {
            const meta = calendarDays[d], special = meta.holiday ? "holiday" : meta.is_weekend ? "weekend" : "", isCurrentDay = meta.date === today; const v = Number(row.daily[d]), age = row.daily_open_age[d], dayCategory = Math.max(...Object.values(age)) > 0 ? Object.keys(age).sort((a, b) => age[b] - age[a])[0] : "";
            out += "<td class=\"daily ";
            out += String(isCurrentDay ? 'today' : '');
            out += "\"><button type=\"button\" data-created-by=\"";
            out += String(e(row['nama'] === 'Tanpa Created By' ? '__empty__' : row['created_by']));
            out += "\" class=\"day-cell-btn ";
            out += String(v > 0 && dayCategory !== '' ? 'category-' + dayCategory + ' has-value' : (v > 0 ? 'has-value' : ''));
            out += " ";
            out += String(meta['is_weekend'] ? 'nonworking' : '');
            out += "\" data-date=\"";
            out += String(e(meta['date']));
            out += "\" aria-label=\"";
            out += String(e(row['nama']));
            out += ", ";
            out += String(e(date_id(meta['date'])));
            out += ", ";
            out += String(e(v > 0 ? fmt_num(v) + ' SPK' : 'tidak ada SPK'));
            out += "";
            out += String(!!meta['is_weekend'] ? ', hari Minggu' : '');
            out += "\" data-matrix-tooltip=\"Klik untuk melihat detail SPK \u00b7 ";
            out += String(e(date_id(meta['date'])));
            out += " \u00b7 ";
            out += String(e(v > 0 ? fmt_num(v) + ' SPK' : 'Tidak ada SPK'));
            out += "\">";
            out += String(v > 0 ? fmt_num(v) : '-');
            out += "</button></td>";
        }
        out += "<td class=\"total\">";
        out += String(fmt_num(row['total']));
        out += "</td></tr>";
    }
    out += "</tbody><tfoot><tr><td class=\"matrix-total-label\" colspan=\"3\">Jumlah</td><td class=\"open\">";
    out += String(fmt_num(totals['open']));
    out += "</td>";
    for (let d = 1; d <= monthDays; d++) {
        out += "<td class=\"daily total-day\" data-day=\"";
        out += String(d);
        out += "\">" + String(fmt_num(totals.daily[d])) + "</td>";
    }
    out += "<td class=\"total\">";
    out += String(fmt_num(totals['total_spk']));
    out += "</td></tr></tfoot></table><div class=\"matrix-empty\" id=\"matrixEmpty\" hidden>Tidak ada petugas yang cocok.</div></div></div></section><style>.paired-cards>.detail-panel>.panel-body{overflow:visible}.open-detail-table-wrap{max-height:332px;overflow-y:auto;overflow-x:auto;scrollbar-width:thin;scrollbar-color:#c4d3cd transparent;border:1px solid var(--line);border-radius:8px}.open-detail-table-wrap::-webkit-scrollbar{width:6px}.open-detail-table-wrap::-webkit-scrollbar-button{display:none}.open-detail-table-wrap::-webkit-scrollbar-thumb{background:#c4d3cd;border-radius:10px}.open-detail-table-wrap::-webkit-scrollbar-track{background:transparent;border-radius:10px}.detail-panel .panel-body{padding-bottom:10px}.open-detail-table{border:0;border-radius:0 0 8px 8px}.open-detail-table th,.open-detail-table td{box-sizing:border-box;height:30px;min-height:30px;padding-top:5px;padding-bottom:5px;line-height:18px}.open-detail-table thead th{position:sticky;top:0;z-index:3}.reset-open-detail{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;min-height:32px;padding:0 12px;border-radius:8px;font-size:12px;font-weight:500;line-height:1;transition:color .16s ease,background-color .16s ease,border-color .16s ease,box-shadow .16s ease}.reset-open-detail .lucide-icon-slot,.reset-open-detail svg{flex:0 0 14px;width:14px;height:14px}</style>\n <div class=\"paired-cards\"><section class=\"panel detail-panel\" id=\"openSpkDetail\" style=\"scroll-margin-top:112px\"><div class=\"panel-head\"><div><h2 class=\"panel-title\">Detail SPK OPEN <span class=\"badge rounded-pill text-bg-success ms-1\" id=\"openDetailCount\">";
return out;
}