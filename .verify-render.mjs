import { summary as getSummary } from './backend/summary.js';
import { summary as renderSummary, section_admins as renderPics } from './frontend/src/nativeViews.js';
const data = await getSummary();
const page = renderSummary({data,user:null});
console.log('Summary removes period/export controls:', !/Periode Data|importPicker|Unduh CSV/.test(page));
console.log('Summary detail assets:', page.includes('spk-detail-modal.css'), page.includes('spk-detail-modal.js'), page.includes('close-month-nav.js'));
for (const edit of ['', 'PIC-TEST']) {
 const html=renderPics({data:{pics:[{created_by:'PIC-TEST',display_name:'Sample Name',section:'Bagian Lama'}],sections:['Bagian Lama']},user:{role:'admin'},edit});
 console.log(edit?'Edit text input':'Add text input',html.includes('type="text" name="section"'),html.includes('Masukkan nama bagian'),edit?html.includes('Bagian Lama'):true);
}
