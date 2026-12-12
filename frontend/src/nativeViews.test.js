import test from 'node:test'; import assert from 'node:assert/strict'; import * as views from './nativeViews.js';
const item = { id: 1, report_year: 2026, report_month: 11, created_at: '2026-11-01', header_filename: 'h', analisa_filename: 'a', header_count: 1, analisa_count: 1, status: 'processed' };
const row = { created_by: 'X', nama: 'X', bagian: 'A', open: 1, total: 1, daily: { 1: 1 }, daily_open_age: { 1: { under_3_days: 1, three_to_seven_days: 0, over_7_days: 0 } } };
const data = { imports: [item], total: 1, per: 10, pg: 1, pics: [{ created_by: 'X', display_name: 'X', section: 'A' }], sections: ['A'], rows: [row], totals: { daily: { 1: 1 } }, monthDays: 1, calendarDays: { 1: { date: '2026-11-01', weekday: 7, is_weekend: true } }, detailRows: [{ spk_no: 'X', tgl_spk: '2026-11-01', created_by: 'X', duration: 1 }], currentImport: item, importId: 1, chartOpen: { labels: ['X'], values: [1] }, chartClasses: { labels: ['X'] }, chartEmpty: { labels: [], values: [] } };
const getLogoutButton = html => {
  const start = html.indexOf('<button class="app-action primary" type="submit" aria-label="Keluar" title="Keluar">');
  assert.notEqual(start, -1, 'admin page should render the logout button');
  const end = html.indexOf('</button>', start) + '</button>'.length;
  return html.slice(start, end);
};
for (const [name, render] of Object.entries(views)) test(name, () => { for (const user of [null, { role: 'admin' }]) { const html = render({ data, user, edit: 'X' }); assert.match(html, /<body/); assert.doesNotMatch(html, /<\?php|index\.php/); } });
test('summary keeps the selected import period', () => {
  const html = views.summary({ data, user: { role: 'admin' } });
  assert.match(html, /window\.__spkCurrentImport=1/);
});
test('summary date tooltips use clear Indonesian text without native title overlays', () => {
  const html = views.summary({ data, user: null });
  const header = html.match(/<button type="button" class="day-head"[^>]*>/)?.[0];
  const cell = html.match(/<button type="button" data-created-by="X" class="day-cell-btn[^>]*>/)?.[0];
  assert.ok(header);
  assert.ok(cell);
  assert.doesNotMatch(header, /\stitle=/);
  assert.doesNotMatch(cell, /\stitle=/);
  assert.match(header, /aria-label="Detail SPK tanggal 1 November 2026, hari Minggu"/);
  assert.match(header, /data-matrix-tooltip="Klik untuk melihat detail SPK · 1 November 2026"/);
  assert.match(cell, /aria-label="X, 1 November 2026, 1 SPK, hari Minggu"/);
  assert.match(cell, /data-matrix-tooltip="Klik untuk melihat detail SPK · 1 November 2026 · 1 SPK"/);
  assert.doesNotMatch(`${header}${cell}`, /Ã|Â|â€|ƒ/);
});
test('summary chart script parses and includes chart and month navigation elements', () => {
  const html = views.summary({ data, user: null });
  const scripts = html.split('<script>').slice(1).map(script => script.split('</script>')[0]).filter(script => script.trim());
  assert.equal(scripts.length, 1);
  assert.doesNotThrow(() => new Function(scripts[0]));
  assert.match(scripts[0], /Chart\.defaults\.color='#000000'/);
  assert.match(scripts[0], /ctx\.fillStyle='#000000';ctx\.textBaseline='bottom';ctx\.fillText\(text,props\.x,props\.y-7,maxWidth\)/);
  assert.match(scripts[0], /ctx\.fillStyle=index===1\?'#000000':'#fff'/);
  assert.match(scripts[0], /if\(!Number\.isFinite\(value\)\|\|value<=0\)return;/);
  assert.match(scripts[0], /insideSingle=segmentHeight>=singleHeight&&textWidth<=width/);
  assert.match(scripts[0], /insideMulti=segmentHeight>=totalHeight&&compactWidth<=width/);
  assert.ok(scripts[0].includes("text=value.toFixed(1).replace('.',',')+'%'"));
  assert.ok(scripts[0].includes("external:showChartTooltip('open')"));
  assert.ok(scripts[0].includes("tooltipRow(pointColor,'Jumlah SPK Open',tooltipNumber(details.open))"));
  assert.ok(scripts[0].includes("tooltipRow(pointColor,'Total SPK',tooltipNumber(details.total))"));
  assert.ok(scripts[0].includes("tooltipRow(pointColor,'Persentase SPK Open',tooltipPercent(chart.data.datasets[0].data[index]))"));
  assert.ok(scripts[0].includes("tooltipRow(color,point.dataset.label,tooltipPercent(chart.data.datasets[point.datasetIndex].data[index]))"));
  assert.match(scripts[0], /backgroundColor:context=>Number\(context\.raw\)>40\?'#D6DF20':ggfColors\.green/);
  assert.match(scripts[0], /layout:\{padding:\{top:24\}\}/);
  assert.match(scripts[0], /padding:8,callback/);
  assert.match(html, /<canvas id="openChart"/);
  assert.match(html, /<canvas id="classChart"/);
  assert.match(html, /id="closeMonthLabel"/);
  assert.match(html, /id="closeEmptyMessage"[^>]*>Tidak ada data SPK Close pada periode ini/);
  assert.match(html, /id="closeSummaryOnTime"/);
  assert.match(html, /id="closeSummaryThreeToSeven"/);
  assert.match(html, /id="closeSummaryOverSeven"/);
  assert.match(html, /data-month-step="-1"/);
  assert.match(html, /data-month-step="1"/);
});
test('close chart labels show small readable nonzero segments in centered Indonesian format', () => {
  const html = views.summary({ data, user: null });
  const inlineScript = html.split('<script>').slice(1).map(script => script.split('</script>')[0]).find(script => script.includes('percentLabelPlugin'));
  const start = inlineScript.indexOf('const percentLabelPlugin=');
  const end = inlineScript.indexOf('\nnew Chart(document.getElementById(\'classChart\')', start);
  const plugin = new Function(inlineScript.slice(start, end) + ';return percentLabelPlugin;')();
  const drawn = [];
  const ctx = {
    save(){}, restore(){}, measureText(text){return {width:text.length * 5};},
    fillText(text,x,y){drawn.push({text,x,y,color:this.fillStyle,font:this.font,align:this.textAlign,baseline:this.textBaseline});},
  };
  const values=[3.5,40,56.5,0,1.2],heights=[24,45,50,0,8];
  const chart={ctx,chartArea:{left:0,top:0,right:100,bottom:100},data:{datasets:values.map(value=>({data:[value]}))},getDatasetMeta(index){
    return {data:[{getProps(){return {x:50,y:10,base:10+heights[index],width:80};}}]};
  }};
  plugin.afterDatasetsDraw(chart);
  assert.deepEqual(drawn.map(item=>item.text),['3,5%','40,0%','56,5%']);
  assert.deepEqual(drawn.map(item=>item.color),['#fff','#000000','#fff']);
  assert.ok(drawn.every(item=>item.font==='600 10px Inter, Arial, sans-serif'&&item.align==='center'&&item.baseline==='middle'&&item.x===50));
  assert.equal(drawn[0].y,22);
});
test('close chart keeps compact labels centered and inside narrow bars', () => {
  const html = views.summary({ data, user: null });
  const inlineScript = html.split('<script>').slice(1).map(script => script.split('</script>')[0]).find(script => script.includes('percentLabelPlugin'));
  const start = inlineScript.indexOf('const percentLabelPlugin=');
  const end = inlineScript.indexOf('\nnew Chart(document.getElementById(\'classChart\')', start);
  const plugin = new Function(inlineScript.slice(start, end) + ';return percentLabelPlugin;')();
  const drawn = [];
  const ctx = {
    save(){}, restore(){}, measureText(text){const size=Number(this.font.match(/(\d+)px/)?.[1]||10);return {width:text.length*size*.5};},
    fillText(text,x,y){drawn.push({text,x,y,color:this.fillStyle,font:this.font});},
  };
  const chart={ctx,chartArea:{left:0,top:0,right:100,bottom:100},data:{datasets:[{data:[0]},{data:[37.8]}]},getDatasetMeta(index){
    return {data:[{getProps(){return {x:50,y:10,base:50,width:18};}}]};
  }};
  plugin.afterDatasetsDraw(chart);
  assert.deepEqual(drawn.map(item=>item.text),['37,8','%']);
  assert.deepEqual(drawn.map(item=>item.color),['#000000','#000000']);
  assert.ok(drawn.every(item=>item.font==='600 9px Inter, Arial, sans-serif'&&item.x===50));
  assert.deepEqual(drawn.map(item=>item.y),[24.5,35.5]);
});
test('summary uses the shared logout icon slot and keeps dynamic matrix count controls', () => {
  const html = views.summary({ data, user: { role: 'admin' } });
  assert.match(html, /<svg class="auth-action-icon"[^>]*width="24" height="24" viewBox="0 0 24 24"/);
  assert.doesNotMatch(html, /auth-door-icon|logout-door-icon|LogOut/);
  assert.match(html, /<div class="matrix-filter-group">[\s\S]*<span class="matrix-count" id="matrixCount"/);
  assert.match(html, /countLabel\.textContent=`\$\{visible\.length\} dari \$\{allRows\.length\} petugas`/);
  assert.ok(html.includes('action="/?page=logout"'));
});
test('public summary login action uses the shared auth icon slot', () => {
  const html = views.summary({ data, user: null });
  assert.match(html, /<svg class="auth-action-icon"[^>]*width="24" height="24" viewBox="0 0 24 24"/);
  assert.doesNotMatch(html, /auth-door-icon/);
  assert.doesNotMatch(html, /<svg[^>]*>[^<]*LogIn/);
});
test('Summary, Upload, and PIC pages share identical logout button markup', () => {
  const pages = [views.summary, views.upload, views.section_admins];
  const buttons = pages.map(render => getLogoutButton(render({ data, user: { role: 'admin' } })));
  assert.equal(buttons[0], buttons[1]);
  assert.equal(buttons[1], buttons[2]);
});
