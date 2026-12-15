export const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt_num = (v, n = 0) => Number(v || 0).toLocaleString('id-ID', { minimumFractionDigits: n, maximumFractionDigits: n });
export const date = (v, time = false) => { let d = new Date(v || Date.now()); return isNaN(d) ? '-' : d.toLocaleDateString('en-GB') + (time ? ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '') };
export const safe = v => JSON.stringify(v).replace(/</g, '\\u003c');
export const sum = (rows, k) => rows.reduce((a, r) => a + Number(r[k] || 0), 0);
export const date_id = v => {const match=String(v??'').match(/^(\d{4})-(\d{2})-(\d{2})$/); if(!match)return '-'; return new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3]))))};
export const authIconPlaceholder = '<svg class="auth-action-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"></svg>';
export const logoutButton = () => "<button class=\"app-action primary\" type=\"submit\" aria-label=\"Keluar\" title=\"Keluar\">" + authIconPlaceholder + "<span>Keluar</span></button>";
