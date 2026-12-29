import { e, fmt_num, date, safe, sum, date_id, authIconPlaceholder, logoutButton } from '../../lib/utils/legacy-view-helpers.js';
import { summaryHeadFragment } from './summary-head-fragment.js';
export function renderSummaryHead(model){
const { d, user, success, error, edit, isAdmin, msg, imports, total, per, pg, rows, totals, monthDays, calendarDays, monthLabel, importId, previousImportId, currentImport, detailRows, chartOpen, chartClasses, chartEmpty, spkRecordsByDate, pics, sectionOptions, sectionAdminCatalog, editingPicCode, chartIdentities, calendarPayload, today } = model;
let out='';
    out += "\n<!doctype html>\n<html lang=\"id\">\n<head>\n<meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Summary Monitoring SPK \u00b7 ";
    out += String(e(monthLabel));
    out += summaryHeadFragment;
    if (isAdmin) {
        out += "<a class=\"side-nav-link\" href=\"/?page=import\" aria-label=\"Upload Data\" data-tooltip-title=\"Upload Data\" data-tooltip-description=\"Unggah file Header dan Analisa untuk memperbarui data monitoring.\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5\"/><path d=\"M5 14.5v4A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-4\"/></svg><span class=\"side-nav-label\">Upload Data</span></a>\n  <a class=\"side-nav-link\" href=\"/?page=section_admins\" aria-label=\"Nama Admin per Bagian\" data-tooltip-title=\"PIC per Bagian\" data-tooltip-description=\"Kelola kode identitas, bagian, dan nama penanggung jawab.\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"3.5\"/><path d=\"M4.5 20a7.5 7.5 0 0 1 15 0\"/></svg><span class=\"side-nav-label\">Admin per Bagian</span></a>\n  ";
    }
    out += "\n </nav>\n</aside>\n<main class=\"main\">\n<header class=\"app-header\"><a class=\"app-brand\" href=\"/?page=summary\" aria-label=\"Monitoring Surat Perintah Kerja - Dashboard\"><img class=\"app-brand-logo\" src=\"assets/logo-ggf.png\" alt=\"Logo Great Giant Foods\"><span class=\"app-brand-copy\"><span class=\"app-brand-title\">Monitoring Surat Perintah Kerja</span><span class=\"app-brand-subtitle\">Sistem Informasi Manajemen Estate PG 1</span></span></a><nav class=\"app-actions\" aria-label=\"Akses cepat\">";
    if (isAdmin) {
        out += "<a class=\"app-action\" href=\"/?page=portal\" title=\"Portal\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3.5 3.5h6v6h-6z M14.5 3.5h6v6h-6z M3.5 14.5h6v6h-6z M14.5 14.5h6v6h-6z\"/></svg><span>Portal</span></a><form class=\"app-logout-form\" method=\"POST\" action=\"/?page=logout\">";
        out += String("");
        out += logoutButton() + "</form>";
    } else {
        out += "<a class=\"app-action\" href=\"/?page=portal\" title=\"Portal\"><span>Portal</span></a>";
        out += "<a class=\"app-action primary\" href=\"/?page=login\" title=\"Login Admin\">" + '<svg class="auth-action-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"></svg>' + "<span>Login Admin</span></a>";
    }
    out += "</nav></header>\n <section class=\"kpi-grid\" aria-label=\"Ringkasan SPK\"><article class=\"kpi\"><div class=\"kpi-label\">Total SPK</div><div class=\"kpi-value\">";
return out;
}