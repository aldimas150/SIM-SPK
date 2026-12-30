'use client';
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import { useReferenceScale } from '../../hooks/useReferenceScale.js';
import { login } from '../ui/login-template.js';
import { upload } from '../imports/upload-template.js';
import { section_admins } from '../pics/section-admins-template.js';
import { bindPicDialogs } from '../pics/edit-dialog.js';
import { summary } from '../summary/summary-template.js';
const views={login,upload,section_admins,summary};
import {minimumPageMs} from './page-loading.js';
import {LoadingProvider,useLoading,beginPageTransition} from './LoadingContext.jsx';
import {mountLucideIcons} from '../ui/lucideIconSystem.jsx';
import {enhanceSummary} from '../summary/smooth.js';
import {bindSummarySelection} from '../../hooks/useSummarySelection.js';
import {syncEmptyWorkflowChart} from '../charts/sync-empty-workflow-chart.js';
let csrf='';

async function api(target,query={},body,startLoading){
  const method=body?'POST':'GET';
  const stop=startLoading({ minimumDurationMs: body ? minimumPageMs : 0 });
  try{
    if(body)body.set('_csrf',csrf);
    let response;
    try{
      response=await fetch('/api?'+new URLSearchParams({page:target,...query}),{
        credentials:'same-origin',
        ...(body?{method:'POST',body}:{})
      });
    }catch{
      throw Error('Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.');
    }
    let data;
    try{data=await response.json();}
    catch{throw Error('Server mengirim respons yang tidak dapat dibaca. Silakan coba lagi.');}
    if(data.csrf)csrf=data.csrf;
    if(!response.ok||data.error)throw Error(data.error||'Permintaan gagal. Silakan coba lagi.');
    return data;
  }finally{stop();}
}

function App({page}){
  const params=new URLSearchParams(typeof window==='undefined'?'':location.search);
  const ref=useRef(null);
  const pendingForms=useRef(new WeakSet());
  const initialStop=useRef(null);
  const [doc,setDoc]=useState(null);
  const [authStatus,setAuthStatus]=useState('checking');
  const [selectedUser,setSelectedUser]=useState(null);
  const [selectedDate,setSelectedDate]=useState(null);
  const selectedUserCode=selectedUser?.createdBy??null;
  const [error,setError]=useState('');
  const {startLoading}=useLoading();

  useReferenceScale(['summary', 'login', 'import', 'section_admins'].includes(page));

  useLayoutEffect(()=>{
    let active=true;
    initialStop.current=startLoading();
    (async()=>{
      try{
        const session=await api('session',{},null,startLoading);
        if(!active)return;
        setAuthStatus(session.user?.role==='admin'?'admin':'public');
        if(page==='detail'){
          beginPageTransition('/?page=summary#openSpkDetail',startLoading,{replace:true});
          return;
        }
        if(!['summary','login','import','section_admins'].includes(page)){
          beginPageTransition('/?page=summary',startLoading,{replace:true});
          return;
        }
        if(!session.user&&['import','section_admins'].includes(page)){
          beginPageTransition('/?page=login',startLoading,{replace:true});
          return;
        }
        if(session.user&&page==='login'){
          beginPageTransition('/?page=import',startLoading,{replace:true});
          return;
        }
        let data={};
        try{
          if(page!=='login'){
            data=await api(page,Object.fromEntries([...params].filter(([key])=>key!=='page'&&key!=='import_id')),null,startLoading);
          }
        }catch(requestError){
          if(!session.user&&page==='summary'){
            sessionStorage.setItem('spkError',requestError.message);
            beginPageTransition('/?page=login',startLoading,{replace:true});
            return;
          }
          throw requestError;
        }
        if(data.empty){
          sessionStorage.setItem('spkError','Belum ada data import. Silakan login sebagai Admin untuk mengunggah data Header dan Analisa.');
          const nextPage=session.user?'import':'login';
          beginPageTransition('/?page='+nextPage,startLoading,{replace:true});
          return;
        }
        const context={
          data,user:session.user,edit:params.get('edit')||'',
          success:sessionStorage.getItem('spkSuccess'),
          error:sessionStorage.getItem('spkError')
        };
        sessionStorage.removeItem('spkSuccess');
        sessionStorage.removeItem('spkError');
        const html=views[page==='import'?'upload':page](context);
        if(active)setDoc(new DOMParser().parseFromString(html,'text/html'));
      }catch(requestError){
        if(active){setAuthStatus('error');setError(requestError.message||'Terjadi kesalahan saat memuat halaman.');}
        if(!active)return;
        initialStop.current?.();initialStop.current=null;
      }
    })();
    return()=>{active=false;initialStop.current?.();initialStop.current=null;};
  },[startLoading]);

  useEffect(()=>{
    if(!doc)return;
    document.title=doc.title;
    document.body.className=doc.body.className;
    if(page==='summary')document.body.classList.add('summary-dashboard');
    if(page==='import')document.body.classList.add('reference-admin','reference-import');
    if(page==='section_admins')document.body.classList.add('reference-admin','reference-pics');
    try{
      if(localStorage.getItem('monitoring-spk-sidebar-expanded')==='true')
        document.body.classList.add('sidebar-expanded');
    }catch{}
    for(const element of doc.head.querySelectorAll('link,style')){
      if(element instanceof HTMLLinkElement&&element.rel==='stylesheet'){
        const href=new URL(element.href,location.href).href;
        if([...document.head.querySelectorAll('link[rel="stylesheet"]')].some(link=>link.href===href))continue;
      }
      document.head.append(element.cloneNode(true));
    }
    const themeHref=new URL('/assets/css/ggf-theme.css?v=20261230-delete-dialog',location.href).href;
    let themeLink=[...document.head.querySelectorAll('link[rel="stylesheet"]')].find(link=>link.href===themeHref);
    if(!themeLink){themeLink=document.createElement('link');themeLink.rel='stylesheet';themeLink.href=themeHref;}
    document.head.append(themeLink);
    // The responsive layer must load last so legacy fixed-width rules cannot
    // overwrite tablet/mobile layouts. Keep it separate from visual tokens.
    const responsiveHref=new URL('/assets/css/responsive-layout.css?v=20261223-2',location.href).href;
    let responsiveLink=[...document.head.querySelectorAll('link[rel="stylesheet"]')].find(link=>link.href===responsiveHref);
    if(!responsiveLink){responsiveLink=document.createElement('link');responsiveLink.rel='stylesheet';responsiveLink.href=responsiveHref;}
    document.head.append(responsiveLink);
    if(['summary','login','import','section_admins'].includes(page)){
      const lockedHref=new URL('/assets/css/reference-desktop-scale.css?v=20261223-10',location.href).href;
      let lockedLink=[...document.head.querySelectorAll('link[rel="stylesheet"]')].find(link=>link.href===lockedHref);
      if(!lockedLink){lockedLink=document.createElement('link');lockedLink.rel='stylesheet';lockedLink.href=lockedHref;}
      document.head.append(lockedLink);
    }
    // Legacy templates inject their own stylesheets after the App Router CSS.
    // Reappend the shared visual reference last to keep every dashboard coherent.
    const irrigationHref = new URL('/assets/css/irrigation-reference.css?v=20261225-3', location.href).href;
    let irrigationLink = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
      .find(link => link.href === irrigationHref);
    if (!irrigationLink) {
      irrigationLink = document.createElement('link');
      irrigationLink.rel = 'stylesheet';
      irrigationLink.href = irrigationHref;
    }
    document.head.append(irrigationLink);
    // The legacy templates add inline styles after initial Next.js CSS; append
    // the polish layer last so upload and PIC views match the React dashboards.
    const polishHref = new URL('/assets/css/dashboard-polish.css?v=20261225-4', location.href).href;
    let polishLink = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
      .find(link => link.href === polishHref);
    if (!polishLink) {
      polishLink = document.createElement('link');
      polishLink.rel = 'stylesheet';
      polishLink.href = polishHref;
    }
    document.head.append(polishLink);
    // The upload-only visual reference must win over legacy fixed-size rules.
    // Other dashboards keep their existing shared design.
    if (page === 'import') {
      const importReferenceHref = new URL('/assets/css/import-page-reference.css?v=20261229-history-1', location.href).href;
      let importReferenceLink = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
        .find(link => link.href === importReferenceHref);
      if (!importReferenceLink) {
        importReferenceLink = document.createElement('link');
        importReferenceLink.rel = 'stylesheet';
        importReferenceLink.href = importReferenceHref;
      }
      document.head.append(importReferenceLink);
    }
    // PIC-only visual reference. Loaded after inherited template and theme CSS,
    // without modifying data, routes, the PIC forms, or other dashboard pages.
    if (page === 'section_admins') {
      const picReferenceHref = new URL('/assets/css/pic-page-reference.css?v=20261230-edit', location.href).href;
      let picReferenceLink = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
        .find(link => link.href === picReferenceHref);
      if (!picReferenceLink) {
        picReferenceLink = document.createElement('link');
        picReferenceLink.rel = 'stylesheet';
        picReferenceLink.href = picReferenceHref;
      }
      document.head.append(picReferenceLink);
    }
    // Reapply the neutral black text palette after each legacy/page-specific CSS.
    const textBlackHref = new URL('/assets/css/text-black.css?v=20261226-1', location.href).href;
    let textBlackLink = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
      .find(link => link.href === textBlackHref);
    if (!textBlackLink) {
      textBlackLink = document.createElement('link');
      textBlackLink.rel = 'stylesheet';
      textBlackLink.href = textBlackHref;
    }
    document.head.append(textBlackLink);
    // Shared reference-sized header + sidebar must be the final visual layer on
    // legacy Summary / Import / PIC pages, including after their inline styles.
    const headerNavHref = new URL('/assets/css/dashboard-header-nav.css?v=20261226-1', location.href).href;
    let headerNavLink = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
      .find(link => link.href === headerNavHref);
    if (!headerNavLink) {
      headerNavLink = document.createElement('link');
      headerNavLink.rel = 'stylesheet';
      headerNavLink.href = headerNavHref;
    }
    document.head.append(headerNavLink);
    // Reuse the same type-role layer after legacy styles are inserted.
    const typographyHref = new URL('/assets/css/typography.css?v=20261229-1', location.href).href;
    let typographyLink = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
      .find(link => link.href === typographyHref);
    if (!typographyLink) {
      typographyLink = document.createElement('link');
      typographyLink.rel = 'stylesheet';
      typographyLink.href = typographyHref;
    }
    document.head.append(typographyLink);
    // Keep typography consistent after every legacy template stylesheet.
    const consistencyHref = new URL('/assets/css/typography-consistency.css?v=20261228-1', location.href).href;
    let consistencyLink = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
      .find(link => link.href === consistencyHref);
    if (!consistencyLink) {
      consistencyLink = document.createElement('link');
      consistencyLink.rel = 'stylesheet';
      consistencyLink.href = consistencyHref;
    }
    document.head.append(consistencyLink);
    const host=ref.current;
    // Do not expose legacy markup before all layout styles have arrived.
    const stylesReady=Promise.all([...document.head.querySelectorAll('link[rel="stylesheet"]')].map(link=>new Promise((resolve,reject)=>{
      if(link.sheet){resolve();return;}
      const cleanup=()=>{clearTimeout(timer);link.removeEventListener('load',loaded);link.removeEventListener('error',failed);};
      const loaded=()=>{cleanup();resolve();};
      const failed=()=>{cleanup();reject(new Error('Gagal memuat stylesheet. Silakan muat ulang halaman.'));};
      const timer=setTimeout(failed,15000);
      link.addEventListener('load',loaded,{once:true});
      link.addEventListener('error',failed,{once:true});
      if(link.sheet)loaded();
    })));
    const scripts=[...doc.querySelectorAll('script')];
    doc.body.querySelectorAll('script').forEach(script=>script.remove());
    host.style.visibility='hidden';
    host.innerHTML=doc.body.innerHTML;
    const nav=host.querySelector('.side-nav');
    if(nav){
      const link=document.createElement('a');
      link.className='side-nav-link';
      link.href='/backdate';
      link.setAttribute('aria-label','SPK Backdate');
      link.dataset.tooltipTitle='SPK Backdate';
      link.dataset.tooltipDescription='Rekap SPK Backdate.';
      link.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M12 13v4l3 1"/></svg><span class="side-nav-label">SPK Backdate</span>';
      nav.append(link);
    }
    const iconRoots=mountLucideIcons(host);
    const stopSmooth=page==='summary'?enhanceSummary(host):()=>{};
    let stopPicEdit;
    let active=true;

    const initialize=async()=>{
      const stop=startLoading();
      try{
        await stylesReady;
        if(!active)return;
        for(const oldScript of scripts){
          if(!active)return;
          const script=document.createElement('script');
          if(oldScript.src||oldScript.getAttribute('src')){
            script.src=oldScript.getAttribute('src');
            await new Promise((resolve,reject)=>{
              script.onload=resolve;
              script.onerror=()=>reject(Error('Gagal memuat komponen halaman. Periksa koneksi internet lalu muat ulang.'));
              document.body.append(script);
            });
          }else{
            script.textContent=oldScript.textContent;
            document.body.append(script);
          }
        }
        if(document.fonts?.ready)await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,2000))]);
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        if(!active)return;
        host.style.visibility='visible';
        if(page==='section_admins')stopPicEdit=bindPicDialogs(host);
        if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
      }finally{stop();initialStop.current?.();initialStop.current=null;}
    };
    initialize().catch(loadError=>{setError(loadError.message);});

    const navigateWithLoading=(url,startedAt=Date.now())=>{
      beginPageTransition(url,startLoading,{startedAt});
    };

    const submit=async event=>{
      if(event.defaultPrevented)return;
      const form=event.target;
      if(!(form instanceof HTMLFormElement))return;
      event.preventDefault();
      if(pendingForms.current.has(form))return;
      const action=new URL(form.action,location.href);
      const target=action.searchParams.get('page')||page;
      const formData=new FormData(form);
      if(form.method.toLowerCase()==='get'){
        const query=Object.fromEntries([...formData].filter(([key])=>key!=='page'));
        const url='/?'+new URLSearchParams({page:target,...query});
        navigateWithLoading(url);
        return;
      }
      pendingForms.current.add(form);
      const dialogError=form.querySelector('dialog [role="alert"]');
      if(dialogError)dialogError.hidden=true;
      const submitButtons=[...document.querySelectorAll('button[type="submit"],button[data-dismiss-edit],button[data-dismiss-delete]')].filter(button=>button.form===form);
      submitButtons.forEach(button=>{button.disabled=true;button.setAttribute('aria-busy','true');});
      const operationStartedAt=Date.now();
      try{
        const result=await api(target,{},formData,startLoading);
        if(result.message)sessionStorage.setItem('spkSuccess',result.message);
        const nextPage=target==='login'?'import':target==='logout'?'login':target==='delete_import'?'import':target;
        navigateWithLoading('/?'+new URLSearchParams({page:nextPage}),operationStartedAt);
      }catch(submitError){
        const message=submitError.message||'Permintaan gagal. Silakan coba lagi.';
        if(dialogError){
          dialogError.textContent=message;
          dialogError.hidden=false;
          dialogError.scrollIntoView({block:'nearest'});
        }else setError(message);
        pendingForms.current.delete(form);
        submitButtons.forEach(button=>{button.disabled=false;button.removeAttribute('aria-busy');});
      }
    };

    // Listen at document level so controls created by view scripts and later
    // page additions receive the same navigation and form loading behavior.
    document.addEventListener('submit',submit);
    return()=>{
      active=false;
      document.removeEventListener('submit',submit);
      stopSmooth();
      stopPicEdit?.();
      iconRoots.cleanups.forEach(cleanup=>cleanup());
      iconRoots.forEach(root=>root.unmount());
    };
  },[doc,startLoading]);

  useEffect(()=>{
    if(!doc||page!=='summary')return;
    const host=ref.current;
    if(!host.querySelector('#openSpkDetail'))return;
    return bindSummarySelection(host,setSelectedUser,setSelectedDate);
  },[doc]);

  useEffect(()=>{
    if(!doc||page!=='summary')return;
    const host=ref.current,card=host.querySelector('#openSpkDetail');
    const rows=[...host.querySelectorAll('#openSpkDetail tbody tr[data-spk-created-by]')];
    const wrap=host.querySelector('#openDetailWrap'),caption=host.querySelector('#openDetailCaption');
    const count=host.querySelector('#openDetailCount'),empty=host.querySelector('#openDetailEmpty');
    const reset=host.querySelector('#resetOpenDetail');
    if(!card||!wrap||!caption||!count)return;
    const normalize=value=>String(value||'').trim().toLocaleLowerCase('id');
    const hasOpenDetailFilter=Boolean(selectedUser||selectedDate);
    let visibleCount=0;
    rows.forEach(row=>{
      const matches=!hasOpenDetailFilter||(
        (!selectedUser||normalize(row.dataset.spkCreatedBy)===normalize(selectedUser.createdBy))&&
        (!selectedDate||row.dataset.spkDate===selectedDate)
      );
      row.hidden=!matches;
      if(matches)visibleCount++;
    });
    rows.forEach((row,index)=>{if(!row.hidden)row.querySelector('.no').textContent=String(visibleCount?rows.slice(0,index).filter(r=>!r.hidden).length+1:0)});
    count.textContent=new Intl.NumberFormat('id-ID').format(visibleCount);
    caption.textContent=[selectedUser?.name,selectedUser?.section].filter(Boolean).join(' · ');
    caption.hidden=!caption.textContent;
    if(reset){
      reset.hidden=!hasOpenDetailFilter;
      reset.disabled=!hasOpenDetailFilter;
      reset.tabIndex=hasOpenDetailFilter?0:-1;
      reset.setAttribute('aria-hidden',String(!hasOpenDetailFilter));
    }
    if(empty)empty.hidden=visibleCount!==0;
    const table=wrap.querySelector('table');
    if(table)table.hidden=visibleCount===0;
  },[doc,selectedUser,selectedDate]);

  useEffect(()=>{
    if(!doc||page!=='summary')return;
    return syncEmptyWorkflowChart(ref.current,selectedUserCode);
  },[doc,selectedUserCode]);

  return <>
    {error&&<div role="alert" className="alert alert-danger" style={{position:'fixed',top:8,left:'15%',right:'5%',zIndex:10001}}>
      {error} <button onClick={()=>setError('')}>Tutup</button>
    </div>}
    {!doc&&authStatus==='error'&&<p role="status" style={{padding:24}}>Halaman tidak dapat dimuat.</p>}
    <div ref={ref} style={{display:'contents',visibility:'hidden'}}/>
  </>;
}

export default function LegacyClient({page='summary'}){return <LoadingProvider page={page}><App key={page} page={page}/></LoadingProvider>;}


