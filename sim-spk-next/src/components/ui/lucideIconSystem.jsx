import React from 'react';
import {createRoot} from 'react-dom/client';
import {
  ArrowDownWideNarrow,Building2,CalendarClock,CalendarDays,ChartColumnIncreasing,ChartPie,ChevronLeft,ChevronRight,
  CircleAlert,CircleCheck,ClipboardCheck,ClipboardClock,ClipboardList,CloudUpload,Clock,ClockAlert,
  Activity,ChartNoAxesColumn,CircleCheckBig,Download,Eye,FileDown,FileSpreadsheet,FileUp,Files,FolderOpen,History,Info,LayoutGrid,LayoutList,ListFilter,LoaderCircle,LockKeyhole,
  Globe,Menu,PanelLeftClose,PanelLeftOpen,Percent,RefreshCw,RotateCcw,Save,Search,ShieldCheck,
  SquarePen,Trash2,TriangleAlert,UserRound,UserRoundCog,UserRoundMinus,UserRoundPlus,UsersRound,X
} from 'lucide-react';

const icons={ArrowDownWideNarrow,Building2,CalendarClock,CalendarDays,ChartColumnIncreasing,ChartPie,ChevronLeft,ChevronRight,
  CircleAlert,CircleCheck,ClipboardCheck,ClipboardClock,ClipboardList,CloudUpload,Clock,ClockAlert,
  Activity,ChartNoAxesColumn,CircleCheckBig,Download,Eye,FileDown,FileSpreadsheet,FileUp,Files,FolderOpen,History,Info,LayoutGrid,LayoutList,ListFilter,LoaderCircle,LockKeyhole,
  Globe,Menu,PanelLeftClose,PanelLeftOpen,Percent,RefreshCw,RotateCcw,Save,Search,ShieldCheck,
  SquarePen,Trash2,TriangleAlert,UserRound,UserRoundCog,UserRoundMinus,UserRoundPlus,UsersRound,X};

function mountIcon(element,name,size,roots,{className='',position}={}){
  if(!element||!icons[name])return null;
  const slot=document.createElement('span');
  slot.className=`lucide-icon-slot ${className}`.trim();
  slot.setAttribute('aria-hidden','true');
  if(element instanceof SVGElement||element instanceof HTMLImageElement){
    const svgClass=element.getAttribute('class');
    if(svgClass)slot.dataset.svgClass=svgClass;
    element.replaceWith(slot);
  }else if(position==='before')element.prepend(slot);
  else element.append(slot);
  const root=createRoot(slot);
  slot._lucideRoot=root;
  const Icon=icons[name];
  root.render(React.createElement(Icon,{
    size,strokeWidth:1.9,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true,focusable:false,
    className:slot.dataset.svgClass||'',
  }));
  roots.push(root);
  return slot;
}

function svgIcon(svg){
  if(svg.closest('.sidebar-toggle,.app-menu-toggle'))return ['Menu',22];
  const nav=svg.closest('.side-nav-link');
  if(nav){
    const label=(nav.getAttribute('aria-label')||'').toLowerCase();
    if(label.includes('backdate'))return ['CalendarClock',22];
    if(label.includes('dashboard'))return ['Activity',22];
    if(label.includes('upload'))return ['CloudUpload',22];
    if(label.includes('bagian')||label.includes('admin'))return ['UsersRound',22];
  }
  if(svg.closest('.welcome-icon,.welcome'))return ['ShieldCheck',26];
  if(svg.closest('.period-previous'))return ['ChevronLeft',18];
  if(svg.closest('.step-file-icon'))return ['FileSpreadsheet',22];
  if(svg.closest('.cloud-icon'))return ['CloudUpload',40];
  if(svg.closest('.process-button'))return ['FileUp',22];
  if(svg.closest('.history-summary'))return ['Eye',18];
  if(svg.closest('.delete-import-button'))return ['Trash2',18];
  if(svg.closest('.upload-info-icon'))return ['Info',22];
  if(svg.closest('.upload-submit'))return ['CloudUpload',18];
  if(svg.closest('.pagination .page-link')){
    const label=(svg.closest('.page-link').getAttribute('aria-label')||svg.closest('.page-link').title||'').toLowerCase();
    return [label.includes('next')||label.includes('lanjut')?'ChevronRight':'ChevronLeft',16];
  }
  const action=svg.closest('.app-action');
  if(action){
    const text=(action.textContent||action.getAttribute('title')||'').toLowerCase();
    return ['Globe',18];
  }
  const button=svg.closest('button');
  if(button){
    const text=(button.textContent||button.getAttribute('aria-label')||'').toLowerCase();
    if(text.includes('simpan'))return ['Save',18];
    if(text.includes('hapus'))return ['Trash2',18];
    if(text.includes('edit'))return ['SquarePen',18];
    if(text.includes('tambah'))return ['UserRoundPlus',18];
    if(text.includes('unduh')||text.includes('download'))return ['Download',18];
    if(text.includes('tutup')||text.includes('batal'))return ['X',18];
    if(text.includes('proses'))return ['RefreshCw',18];
  }
  return ['Info',18];
}

function labelIcon(label){
  const text=(label.textContent||'').trim().toLowerCase();
  if(/email|username|nama admin|nama pic|kode identitas/.test(text))return 'UserRound';
  if(/password|kata sandi/.test(text))return 'LockKeyhole';
  if(/periode/.test(text))return 'CalendarDays';
  if(/bagian|departemen/.test(text))return 'Building2';
  return null;
}

export function mountLucideIcons(container){
  const roots=[];
  roots.cleanups=[];
  const mount=(element,name,size,options)=>mountIcon(element,name,size,roots,options);

  const appHeader=container.querySelector('.app-header');
  if(appHeader&&!appHeader.querySelector('.app-menu-toggle')){
    const toggle=document.createElement('button');
    toggle.className='app-menu-toggle';
    toggle.type='button';
    toggle.setAttribute('aria-label','Buka navigasi');
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-controls','mainNavigation');
    toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"></svg>';
    appHeader.insertBefore(toggle,appHeader.firstChild);
  }

  container.querySelectorAll('svg').forEach(svg=>{
    const authControl=svg.closest('.app-action,.sidebar-logout-button,button[type="submit"],a[href*="page=login"],a[href*="page=logout"]');
    if(authControl){
      const text=(authControl.textContent||authControl.getAttribute('title')||'').toLowerCase();
      if(text.includes('keluar')||text.includes('logout')){
        mount(svg,'UserRoundMinus',24,{className:'auth-action-icon'});
        return;
      }
      if(text.includes('login')||text.includes('masuk')){
        mount(svg,'UserRoundCog',24,{className:'auth-action-icon'});
        return;
      }
    }
    if(svg.classList.contains('auth-action-icon'))return;
    const [name,size]=svgIcon(svg);
    mount(svg,name,size,svg.closest('.process-button')?{className:'lucide-button-icon'}:undefined);
  });

  container.querySelectorAll('.app-action,.sidebar-logout-button,button[type="submit"],a[href*="page=login"],a[href*="page=logout"]').forEach(control=>{
    const text=(control.textContent||control.getAttribute('aria-label')||control.getAttribute('title')||'').toLowerCase();
    const name=text.includes('keluar')||text.includes('logout')?'UserRoundMinus':text.includes('login')||text.includes('masuk')?'UserRoundCog':null;
    if(name&&!control.querySelector(':scope > .lucide-icon-slot'))mount(control,name,24,{className:'lucide-button-icon auth-action-icon',position:'before'});
    if(control.classList.contains('app-action')&&text.trim()==='portal'&&!control.querySelector(':scope > .lucide-icon-slot'))mount(control,'Globe',18,{position:'before'});
  });

  const sidebarToggles=[...container.querySelectorAll('.sidebar-toggle,.app-menu-toggle')];
  const updateSidebarIcons=()=>sidebarToggles.forEach(toggle=>{
    const iconSlot=toggle.querySelector(':scope > .lucide-icon-slot');
    if(!iconSlot?._lucideRoot)return;
    const expanded=toggle.getAttribute('aria-expanded')==='true';
    const Icon=Menu;
    const label=expanded?'Ciutkan sidebar':'Buka sidebar';
    toggle.setAttribute('aria-label',label);
    toggle.title=label;
    iconSlot._lucideRoot.render(React.createElement(Icon,{
      size:22,strokeWidth:1.9,strokeLinecap:'round',strokeLinejoin:'round',
      'aria-hidden':true,focusable:false
    }));
  });
  if(sidebarToggles.length){
    updateSidebarIcons();
    const observer=new MutationObserver(updateSidebarIcons);
    sidebarToggles.forEach(toggle=>observer.observe(toggle,{attributes:true,attributeFilter:['aria-expanded']}));
    roots.cleanups.push(()=>observer.disconnect());
  }

  container.querySelectorAll('img.action-icon').forEach(image=>{
    const parent=image.parentElement;
    const isSample=parent?.classList.contains('sample-link');
    const name=isSample?'Download':parent?.classList.contains('pick-file')?'FolderOpen':'FileDown';
    mount(image,name,18);
  });

  container.querySelectorAll('.reset-file').forEach(button=>{
    const textNode=[...button.childNodes].find(node=>node.nodeType===Node.ELEMENT_NODE&&node.tagName==='SPAN');
    textNode?.remove();
  });

  const addBefore=(element,name,size=20,className='')=>{
    if(element&&!element.querySelector(':scope > .lucide-icon-slot'))mount(element,name,size,{className,position:'before'});
  };
  container.querySelectorAll('.app-action.primary[title]').forEach(button=>{
    const text=(button.textContent||button.title||'').toLowerCase();
    if(text.includes('login'))button.setAttribute('aria-label',button.getAttribute('aria-label')||'Login');
    if(text.includes('keluar'))button.setAttribute('aria-label',button.getAttribute('aria-label')||'Keluar');
  });

  container.querySelectorAll('.form-label').forEach(label=>{
    const name=labelIcon(label);
    if(name)addBefore(label,name,18,'lucide-field-icon');
  });
  const uploadLink=container.querySelector('a.btn-outline-success[href*="page=import"]');
  if(uploadLink)addBefore(uploadLink,'CloudUpload',17,'lucide-button-icon');
  const exportLink=container.querySelector('a.btn-success[href*="page=export"]');
  if(exportLink)addBefore(exportLink,'FileDown',17,'lucide-button-icon');

  container.querySelectorAll('.kpi').forEach(card=>{
    const label=card.querySelector('.kpi-label');
    const isTotalSpk=label?.textContent.trim()==='Total SPK';
    const name=card.classList.contains('open')?'LoaderCircle':card.classList.contains('closed')?'CircleCheckBig':card.classList.contains('percent')?'ChartNoAxesColumn':card.classList.contains('lead-time')?'Clock':isTotalSpk?'Files':'LayoutList';
    if(label)addBefore(label,name,isTotalSpk?24:22,isTotalSpk?'lucide-kpi-icon lucide-kpi-total-icon':'lucide-kpi-icon');
  });
  container.querySelectorAll('.chart-panel h2').forEach(heading=>{
    const text=(heading.textContent||'').toLowerCase();
    addBefore(heading,text.includes('ketepatan')?'ChartPie':'ChartColumnIncreasing',24,'lucide-heading-icon');
  });
  container.querySelectorAll('.panel-title').forEach(heading=>{
    const icon=(heading.textContent||'').toLowerCase().includes('detail')?'Eye':'ClipboardList';
    addBefore(heading,icon,22,'lucide-heading-icon');
  });
  const importHeading=[...container.querySelectorAll('h1,h2,h5')].find(el=>/riwayat import/i.test(el.textContent||''));
  if(importHeading)addBefore(importHeading,'History',22,'lucide-heading-icon');
  const pageHeading=container.querySelector('.page-heading h1,.page-head h1');
  if(pageHeading){
    const text=(pageHeading.textContent||'').toLowerCase();
    addBefore(pageHeading,text.includes('pic')||text.includes('bagian')?'UsersRound':text.includes('upload')?'CloudUpload':'Activity',24,'lucide-heading-icon');
  }
  const adminNamesTitle=container.querySelector('#adminNamesTitle');
  if(adminNamesTitle)addBefore(adminNamesTitle,'UsersRound',22,'lucide-heading-icon');
  const deleteTitle=container.querySelector('.delete-dialog h2');
  if(deleteTitle)addBefore(deleteTitle,'TriangleAlert',22,'lucide-heading-icon');

  container.querySelectorAll('.chart-summary > span').forEach(item=>{
    const text=(item.textContent||'').toLowerCase();
    addBefore(item,text.includes('tepat')?'CircleCheck':text.includes('3')?'Clock':'ClockAlert',15,'lucide-status-icon');
  });

  container.querySelectorAll('.close-month-controls button').forEach(button=>{
    button.replaceChildren();
    mount(button,Number(button.dataset.monthStep)<0?'ChevronLeft':'ChevronRight',16);
  });

  container.querySelectorAll('.matrix-tools input[type="search"]').forEach(input=>{
    if(input.parentElement.classList.contains('lucide-input-wrap'))return;
    const wrap=document.createElement('span');wrap.className='lucide-input-wrap';
    input.before(wrap);wrap.append(input);mount(wrap,'Search',18,{className:'lucide-input-icon',position:'before'});
  });
  container.querySelectorAll('.matrix-tools select').forEach(select=>{
    if(select.parentElement.classList.contains('lucide-select-wrap'))return;
    const wrap=document.createElement('span');wrap.className=`lucide-select-wrap ${select.id==='matrixSection'?'matrix-section-select':'matrix-sort-select'}`;
    select.before(wrap);wrap.append(select);
    const icon=select.id==='matrixSort'?'ArrowDownWideNarrow':'ListFilter';
    mount(wrap,icon,18,{className:'lucide-input-icon',position:'before'});
  });
  const periodLabel=container.querySelector('.period-form label');
  if(periodLabel)addBefore(periodLabel,'CalendarDays',18,'lucide-field-icon');

  container.querySelectorAll('.btn-edit').forEach(button=>addBefore(button,'SquarePen',18,'lucide-button-icon'));
  container.querySelectorAll('.reset-open-detail').forEach(button=>addBefore(button,'RotateCcw',14,'lucide-button-icon'));
  container.querySelectorAll('.btn-save').forEach(button=>{
    const icon=(button.textContent||'').trim().toLowerCase()==='tambah'?'UserRoundPlus':'Save';
    addBefore(button,icon,18,'lucide-button-icon');
  });
  container.querySelectorAll('.btn-cancel,.delete-dialog .btn-light').forEach(button=>addBefore(button,'X',18,'lucide-button-icon'));
  container.querySelectorAll('.btn-outline-danger,.delete-import-button,.delete-dialog .btn-danger').forEach(button=>addBefore(button,'Trash2',18,'lucide-button-icon'));
  container.querySelectorAll('.pick-file').forEach(button=>{if(!button.querySelector('.lucide-icon-slot'))addBefore(button,'FolderOpen',18,'lucide-button-icon');});
  container.querySelectorAll('.reset-file').forEach(button=>addBefore(button,'RotateCcw',18,'lucide-button-icon'));
  container.querySelectorAll('.alert-success').forEach(alert=>addBefore(alert,'CircleCheck',18,'lucide-alert-icon'));
  container.querySelectorAll('.alert-danger').forEach(alert=>addBefore(alert,'CircleAlert',18,'lucide-alert-icon'));
  container.querySelectorAll('.alert-warning').forEach(alert=>addBefore(alert,'TriangleAlert',18,'lucide-alert-icon'));
  container.querySelectorAll('.matrix-empty,.day-empty').forEach(empty=>addBefore(empty,'Inbox',22,'lucide-empty-icon'));
  container.querySelectorAll('.history-table .text-bg-success').forEach(badge=>addBefore(badge,'CircleCheck',16,'lucide-status-icon'));
  container.querySelectorAll('.pagination .page-link').forEach(link=>{
    if(link.querySelector('svg,.lucide-icon-slot'))return;
    const label=(link.getAttribute('aria-label')||link.title||link.textContent||'').toLowerCase();
    if(/previous|prev|sebelumnya|back|‹|«/.test(label)){link.replaceChildren();mount(link,'ChevronLeft',16);link.setAttribute('aria-label','Halaman sebelumnya');link.title='Halaman sebelumnya';}
    else if(/next|selanjutnya|lanjut|›|»/.test(label)){link.replaceChildren();mount(link,'ChevronRight',16);link.setAttribute('aria-label','Halaman berikutnya');link.title='Halaman berikutnya';}
  });

  container.querySelectorAll('button,a').forEach(control=>{
    const onlyIcon=!control.textContent.trim();
    if(!onlyIcon)return;
    const icon=control.querySelector('svg');
    const label=control.getAttribute('aria-label')||control.getAttribute('title');
    if(!label&&icon){
      const name=Object.keys(icons).find(key=>icon.getAttribute('class')?.toLowerCase().includes(key.toLowerCase()));
      if(name){control.setAttribute('aria-label',name);control.title=name;}
    }
  });
  return roots;
}
