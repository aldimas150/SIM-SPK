import { e, fmt_num, date, safe, sum, date_id, authIconPlaceholder, logoutButton } from '../../lib/utils/legacy-view-helpers.js';
export function section_admins(ctx) {
    let { data: d = {}, user, success, error, edit = "" } = ctx; let isAdmin = !!user, msg, { imports = [], total = 0, per = 10, pg = 1, rows = [], totals = {}, monthDays = 0, calendarDays = {}, monthLabel = "", importId = 0, previousImportId = null, currentImport = {}, detailRows = [], chartOpen = {}, chartClasses = {}, chartEmpty = {}, spkRecordsByDate = {}, pics = [], sections: sectionOptions = [] } = d; let sectionAdminCatalog = pics, editingPicCode = edit.toUpperCase(), chartIdentities = rows.map(r => r.created_by), calendarPayload = Object.fromEntries(Object.values(calendarDays).map(m => [m.date, { weekend: m.is_weekend, holiday: m.holiday, records: spkRecordsByDate[m.date] || [] }])), out = ""; const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
    out += "<!doctype html>\n<html lang=\"id\">\n<head>\n<meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Nama Admin per Bagian \u00b7 SIM-SPK</title>\n<link href=\"https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css\" rel=\"stylesheet\">\n<link href=\"assets/css/theme.css\" rel=\"stylesheet\"><link href=\"assets/css/app-shell.css?v=20261211-summary-tooltip-colors\" rel=\"stylesheet\">\n<style>\nbody{margin:0;background:#f4f7f6;color:#1d3028;font-family:Inter,ui-sans-serif,system-ui,-apple-system,\"Segoe UI\",sans-serif}\n.page-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;margin-bottom:20px}\n.page-heading h1{margin:0;color:#0b623e;font-size:28px;font-weight:850;letter-spacing:-.7px}\n.page-heading p{margin:5px 0 0;color:#6b7c72;font-size:13px}\n.name-panel{overflow:hidden;border:1px solid #dfe8e4;border-radius:16px;background:#fff;box-shadow:0 6px 24px rgba(24,65,48,.045)}\n.name-panel-head{padding:17px 20px;border-bottom:1px solid #e8eeec}\n.name-panel-head h2{margin:0;color:#234436;font-size:15px;font-weight:800}\n.name-panel-head p{margin:5px 0 0;color:#718077;font-size:12px}\n.name-panel-body{padding:18px 20px}\n.table{margin:0;vertical-align:middle}\n.table thead th{padding:11px 12px;background:#eff5f3;color:#315546;font-size:11px;font-weight:800;white-space:nowrap}\n.table tbody td{padding:8px 12px;border-color:#edf1ef;color:#43564e;font-size:12px}\n.table .admin-code{color:#718077;font-size:11px;font-weight:650;white-space:nowrap}\n.table .form-control{min-width:220px;border-color:#d4e2dc;border-radius:8px;font-size:12px}\n.add-pic-form .form-control::placeholder,.table .form-control::placeholder{color:#9aa69e;font-size:12px;opacity:1}\n.name-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:16px}\n.name-actions .btn{min-height:38px;padding:8px 15px;border-radius:8px;font-size:12px;font-weight:750}\n.row-actions{display:flex;gap:6px;white-space:nowrap}.row-actions .btn{padding:6px 10px;border-radius:7px;font-size:11px;font-weight:700}\n.btn-edit{border-color:#b9d4c9;color:#0b623e}.btn-edit:hover{border-color:#0b623e;background:#eaf5f0;color:#08472d}\n.readonly-value{display:inline-block;padding:8px 12px;color:#294c3e;font-size:12px}\n.add-pic-form{display:grid;grid-template-columns:minmax(150px,1fr) minmax(180px,1.2fr) minmax(180px,1.3fr) auto;gap:12px;align-items:flex-end}\n.add-pic-form .form-label{color:#315546;font-size:11px;font-weight:750}.add-pic-form .form-control{box-sizing:border-box;height:44px;min-height:44px;border-color:#d4e2dc;border-radius:8px}\n.add-pic-form>.btn-save{display:inline-flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;height:44px;min-height:44px;padding:0 16px;border-radius:8px;white-space:nowrap}.add-pic-form>.btn-save .lucide-button-icon{margin-right:0}.btn-save{border-color:#308562;background:#308562;color:#fff}.btn-save:hover{border-color:#08472d;background:#08472d;color:#fff}\n.btn-cancel{border-color:#b9d4c9;color:#0b623e}.btn-cancel:hover{border-color:#0b623e;background:#0b623e;color:#fff}\n@media(max-width:760px){body.app-shell .main{padding-top:90px!important}.page-heading{align-items:flex-start;flex-direction:column}.page-heading h1{font-size:23px}.name-panel-head{padding:15px}.name-panel-body{padding:12px}.name-actions{position:sticky;bottom:0;padding:10px;background:#fff;border-top:1px solid #e8eeec}.name-actions .btn{flex:1}}\n@media(max-width:760px){.add-pic-form{grid-template-columns:1fr}.row-actions .btn{font-size:10px;padding:6px 8px}}\n\n\n/* Focused layout for the Daftar Penanggung Jawab table. */\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .name-panel-head{padding:15px 18px 12px}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .name-panel-body{padding:14px 18px 16px}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .table{width:100%;table-layout:fixed}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .table thead th,section.name-panel[aria-labelledby=\"adminNamesTitle\"] .table tbody td{padding-left:18px;padding-right:18px;vertical-align:middle}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .table thead th{white-space:normal}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .table thead th:nth-child(1){width:20%}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .table thead th:nth-child(2){width:20%}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .table thead th:nth-child(3){width:25%}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .table thead th:nth-child(4){width:35%}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .table .readonly-value{display:block;max-width:100%;padding:8px 0;white-space:normal;overflow-wrap:anywhere}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .table .admin-code{white-space:normal;overflow-wrap:anywhere}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .table .form-control{box-sizing:border-box;width:100%;min-width:0;max-width:100%}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .row-actions{justify-content:flex-start;align-items:center;gap:10px;white-space:nowrap}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .row-actions>form{display:flex;flex:0 0 auto;align-items:center;justify-content:center;margin:0}\nsection.name-panel[aria-labelledby=\"adminNamesTitle\"] .row-actions>.btn,section.name-panel[aria-labelledby=\"adminNamesTitle\"] .row-actions>form .btn{flex:0 0 auto}\n@media(max-width:1000px){section.name-panel[aria-labelledby=\"adminNamesTitle\"] .table{min-width:760px}}@media(max-width:760px){section.name-panel[aria-labelledby=\"adminNamesTitle\"] .name-panel-head,section.name-panel[aria-labelledby=\"adminNamesTitle\"] .name-panel-body{padding-left:16px;padding-right:16px}section.name-panel[aria-labelledby=\"adminNamesTitle\"] .table{min-width:720px}section.name-panel[aria-labelledby=\"adminNamesTitle\"] .table thead th,section.name-panel[aria-labelledby=\"adminNamesTitle\"] .table tbody td{padding-left:16px;padding-right:16px}}\n</style>\n</head>\n<body class=\"app-shell\">\n<div class=\"layout\">\n<aside class=\"sidebar\" aria-label=\"Navigasi utama\">\n <button class=\"sidebar-toggle\" type=\"button\" aria-label=\"Buka atau tutup navigasi\" data-tooltip-title=\"Navigasi\" data-tooltip-description=\"Buka atau tutup label menu pada sidebar.\" aria-expanded=\"false\" aria-controls=\"mainNavigation\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 6h16M4 12h16M4 18h16\"/></svg></button>\n <nav class=\"side-nav\" id=\"mainNavigation\" aria-label=\"Menu utama\">\n  <a class=\"side-nav-link\" href=\"/?page=summary\" aria-label=\"Dashboard Summary\" data-tooltip-title=\"Dashboard\" data-tooltip-description=\"Lihat ringkasan SPK, grafik, dan aktivitas per periode.\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"13.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"3.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"13.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.5\"/></svg><span class=\"side-nav-label\">Dashboard</span></a>\n  <a class=\"side-nav-link\" href=\"/?page=import\" aria-label=\"Upload Data\" data-tooltip-title=\"Upload Data\" data-tooltip-description=\"Unggah file Header dan Analisa untuk memperbarui data monitoring.\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5\"/><path d=\"M5 14.5v4A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-4\"/></svg><span class=\"side-nav-label\">Upload Data</span></a>\n  <a class=\"side-nav-link active\" href=\"/?page=section_admins\" aria-current=\"page\" aria-label=\"Nama Admin per Bagian\" data-tooltip-title=\"PIC per Bagian\" data-tooltip-description=\"Kelola kode identitas, bagian, dan nama penanggung jawab.\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"3.5\"/><path d=\"M4.5 20a7.5 7.5 0 0 1 15 0\"/></svg><span class=\"side-nav-label\">Admin per Bagian</span></a>\n </nav>\n</aside>\n<main class=\"main\">\n <header class=\"app-header\"><a class=\"app-brand\" href=\"/?page=summary\" aria-label=\"Monitoring Surat Perintah Kerja - Dashboard\"><img class=\"app-brand-logo\" src=\"assets/logo-ggf.png\" alt=\"Logo Great Giant Foods\"><span class=\"app-brand-copy\"><span class=\"app-brand-title\">Monitoring Surat Perintah Kerja</span><span class=\"app-brand-subtitle\">Sistem Informasi Manajemen Estate PG 1</span></span></a><nav class=\"app-actions\" aria-label=\"Akses cepat\"><a class=\"app-action\" href=\"/?page=portal\" title=\"Portal\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3.5 3.5h6v6h-6z M14.5 3.5h6v6h-6z M3.5 14.5h6v6h-6z M14.5 14.5h6v6h-6z\"/></svg><span>Portal</span></a><form class=\"app-logout-form\" method=\"POST\" action=\"/?page=logout\">";
    out += String("");
    out += logoutButton() + "</form></nav></header>\n <header class=\"page-heading\"><div><h1>Nama Admin per Bagian</h1><p>Kelola nama penanggung jawab (PIC) berdasarkan kode identitas dan bagian.</p></div></header>\n ";
    if (msg = success) {
        out += "<div class=\"alert alert-success\">";
        out += String(e(msg));
        out += "</div>";
    }
    out += "\n ";
    if (msg = error) {
        out += "<div class=\"alert alert-danger\">";
        out += String(e(msg));
        out += "</div>";
    }
    out += "\n <section class=\"name-panel mb-4\" aria-labelledby=\"addPicTitle\">\n  <div class=\"name-panel-head\"><h2 id=\"addPicTitle\">Tambah Penanggung Jawab</h2><p>Masukkan data PIC sesuai referensi Help. Kode identitas menjadi kunci pencocokan data SPK.</p></div>\n  <div class=\"name-panel-body\"><form class=\"add-pic-form\" method=\"POST\" action=\"/?page=section_admins\">";
    out += String("");
    out += "<input type=\"hidden\" name=\"action\" value=\"create\">\n   <div><label class=\"form-label\" for=\"newPicCode\">Kode identitas</label><input class=\"form-control form-control-sm\" id=\"newPicCode\" name=\"new_code\" placeholder=\"Masukkan kode identitas\" maxlength=\"100\" required></div>\n   <div><label class=\"form-label\" for=\"newPicSection\">Bagian</label><input class=\"form-control form-control-sm\" type=\"text\" id=\"newPicSection\" name=\"section\" placeholder=\"Masukkan nama bagian\" maxlength=\"255\" required>";
    out += "</div>\n   <div><label class=\"form-label\" for=\"newPicName\">Nama Admin / PIC</label><input class=\"form-control form-control-sm\" id=\"newPicName\" name=\"name\" placeholder=\"Masukkan nama Admin / PIC\" maxlength=\"255\" required></div>\n   <button class=\"btn btn-save\" type=\"submit\">Tambah</button>\n  </form></div>\n </section>\n <section class=\"name-panel\" aria-labelledby=\"adminNamesTitle\">\n  <div class=\"name-panel-head\"><h2 id=\"adminNamesTitle\">Daftar Penanggung Jawab</h2><p>Edit nama atau bagian pada baris terkait. Perubahan langsung digunakan pada dashboard dan grafik.</p></div>\n  <div class=\"name-panel-body\">\n   <div class=\"table-responsive\"><table class=\"table table-hover\">\n    <thead><tr><th scope=\"col\">Kode identitas</th><th scope=\"col\">Bagian</th><th scope=\"col\">Nama Admin / PIC</th><th scope=\"col\">Aksi</th></tr></thead>\n    <tbody>";
    for (const admin of sectionAdminCatalog) {
        const code = admin.created_by, isEditing = editingPicCode !== "" && code.toUpperCase() === editingPicCode;
        out += "<tr>\n     <td>";
        if (isEditing) {
            out += "<form id=\"picForm";
            out += String(e(code));
            out += "\" method=\"POST\" action=\"/?page=section_admins\">";
            out += String("");
            out += "<input type=\"hidden\" name=\"action\" value=\"save\"><input type=\"hidden\" name=\"code\" value=\"";
            out += String(e(admin['created_by']));
            out += "\"></form><input form=\"picForm";
            out += String(e(code));
            out += "\" class=\"form-control form-control-sm\" type=\"text\" name=\"new_code\" value=\"";
            out += String(e(admin['created_by']));
            out += "\" placeholder=\"Masukkan kode identitas\" maxlength=\"100\" aria-label=\"Kode identitas\" required>";
        } else {
            out += "<span class=\"readonly-value\">";
            out += String(e(admin['created_by']));
            out += "</span>";
        }
        out += "</td>\n     <td>";
        if (isEditing) {
            out += "<input form=\"picForm";
            out += String(e(code));
            out += "\" class=\"form-control form-control-sm\" type=\"text\" name=\"section\" value=\"";
            out += String(e(admin['section']));
            out += "\" placeholder=\"Masukkan nama bagian\" maxlength=\"255\" aria-label=\"Bagian untuk ";
            out += String(e(admin['created_by']));
            out += "\" required>";
        } else {
            out += "<span class=\"readonly-value\">";
            out += String(e(admin['section'] || '-'));
            out += "</span>";
        }
        out += "</td>\n     <td>";
        if (isEditing) {
            out += "<input form=\"picForm";
            out += String(e(code));
            out += "\" class=\"form-control form-control-sm\" type=\"text\" name=\"name\" value=\"";
            out += String(e(admin['display_name']));
            out += "\" placeholder=\"Masukkan nama Admin / PIC\" maxlength=\"255\" aria-label=\"Nama Admin atau PIC untuk ";
            out += String(e(admin['created_by']));
            out += "\" required>";
        } else {
            out += "<span class=\"readonly-value\">";
            out += String(e(admin['display_name']));
            out += "</span>";
        }
        out += "</td>\n     <td><div class=\"row-actions\">";
        if (isEditing) {
            out += "<button form=\"picForm";
            out += String(e(code));
            out += "\" class=\"btn btn-save\" type=\"submit\">Simpan</button><a class=\"btn btn-outline-success btn-cancel\" href=\"/?page=section_admins\">Batal</a>";
        } else {
            out += "<a class=\"btn btn-edit\" href=\"/?page=section_admins&amp;edit=";
            out += String(encodeURIComponent(admin['created_by']));
            out += "\">Edit</a><form method=\"POST\" action=\"/?page=section_admins\" onsubmit=\"return confirm('Hapus data PIC ini?')\">";
            out += String("");
            out += "<input type=\"hidden\" name=\"action\" value=\"delete\"><input type=\"hidden\" name=\"code\" value=\"";
            out += String(e(admin['created_by']));
            out += "\"><button class=\"btn btn-outline-danger\" type=\"submit\">Hapus</button></form>";
        }
        out += "</div></td>\n    </tr>";
    }
    out += "";
    if (!sectionAdminCatalog.length) {
        out += "<tr><td colspan=\"4\" class=\"text-center text-secondary py-4\">Belum ada data PIC.</td></tr>";
    }
    out += "</tbody>\n   </table></div>\n  </div>\n </section>\n</main>\n</div>\n<script src=\"assets/js/app-shell.js?v=20261212-chart-hover-tooltips\" defer></script>\n</body>\n</html>\n";
    return out;
}