import { e, fmt_num, date, safe, sum, date_id, authIconPlaceholder, logoutButton } from '../../lib/utils/legacy-view-helpers.js';
export function renderOpenDetails(model){
const { d, user, success, error, edit, isAdmin, msg, imports, total, per, pg, rows, totals, monthDays, calendarDays, monthLabel, importId, previousImportId, currentImport, detailRows, chartOpen, chartClasses, chartEmpty, spkRecordsByDate, pics, sectionOptions, sectionAdminCatalog, editingPicCode, chartIdentities, calendarPayload, today } = model;
let out='';
    out += String(fmt_num(detailRows.length));
    out += "</span></h2><div class=\"panel-caption\" id=\"openDetailCaption\" hidden>Seluruh SPK OPEN dari periode import terpilih</div></div><button class=\"btn btn-outline-success reset-open-detail\" type=\"button\" id=\"resetOpenDetail\" hidden disabled aria-hidden=\"true\" tabindex=\"-1\">Reset Filter</button></div><div class=\"panel-body\"><div class=\"matrix-wrap open-detail-table-wrap\" id=\"openDetailWrap\">";
    out += "<div class=\"day-empty\" id=\"openDetailEmpty\" hidden>Tidak ada SPK OPEN pada tanggal yang dipilih</div><table class=\"detail-table open-detail-table\"><thead><tr><th>No</th><th>No. SPK</th><th>Tanggal SPK</th><th>Durasi</th><th>Status</th></tr></thead><tbody>";
        for (const [i, item] of detailRows.entries()) {
            out += "<tr data-spk-date=\"";
            out += String(e(item['tgl_spk'] ?? ''));
            out += "\" data-spk-created-by=\"";
            out += String(e(String(item['created_by'] ?? '').trim()));
            out += "\" data-no-workflow=\"";
            out += String(!['tgl.buat lkh','tgl.buat lkb','tgl.buat lhr','tgl.buat lho','tgl.buat nbt'].some(key => item[key] != null && item[key] !== ''));
            out += "\"><td class=\"no\">";
            out += String((i + 1));
            out += "</td><td>";
            out += String(e(item['spk_no']));
            out += "</td><td class=\"date\">";
            out += String(!!item['tgl_spk'] ? date(item['tgl_spk']) : '-');
            out += "</td><td class=\"duration\">";
            out += String(item['duration'] === null ? '-' : fmt_num(item['duration']) + ' hari');
            out += "</td><td><span class=\"status-badge\">OPEN</span></td></tr>";
        }
        out += "</tbody></table>";
return out;
}