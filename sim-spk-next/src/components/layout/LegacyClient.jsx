'use client';
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import { login } from '../ui/login-template.js';
import { upload } from '../imports/upload-template.js';
import { section_admins } from '../pics/section-admins-template.js';
import { summary } from '../summary/summary-template.js';
const views={login,upload,section_admins,summary};
import {LoadingProvider,useLoading} from './LoadingContext.jsx';
import {mountLucideIcons} from '../ui/lucideIconSystem.jsx';
import {enhanceSummary} from '../summary/smooth.js';
import {bindSummarySelection} from '../../hooks/useSummarySelection.js';
import {syncEmptyWorkflowChart} from '../charts/sync-empty-workflow-chart.js';
let csrf='';
const navigationHandoffKey='sim-spk-navigation-loading';

function beginPageTransition(url,message,startLoading,{replace=false,startedAt=Date.now()}={}){
  try{
    sessionStorage.setItem(navigationHandoffKey,JSON.stringify({url:new URL(url,location.href).href,message,startedAt}));
  }catch{}
  startLoading(message,{immediate:true,minimumDurationMs:450,startedAt,priority:10});
  if(replace)location.replace(url);
  else location.assign(url);
}

const pageMessage=target=>{
  if(target==='portal')return {title:'Memuat Laman',description:'Membuka Portal Dashboard...'};
  if(target==='summary'||target==='detail')return {title:'Memuat Laman',description:'Membuka Summary Monitoring SPK...'};
  if(target==='import')return {title:'Memuat Laman',description:'Membuka halaman Upload Data...'};
  if(target==='section_admins')return {title:'Memuat Laman',description:'Membuka halaman PIC per Bagian...'};
  if(target==='login')return {title:'Memuat Laman',description:'Membuka halaman Login...'};
  return {title:'Memuat Sistem',description:'Membuka Sistem Monitoring SPK...'};
};

const requestMessage=(target,body,method,explicitMessage)=>{
  if(method==='GET'){
    if(target==='session')return explicitMessage??pageMessage('summary');
    if(target==='export')return {title:'Menyiapkan File',description:'Menyiapkan file untuk diunduh...'};
    return {title:'Memuat Data',description:'Mengambil data Monitoring SPK...'};
  }
  if(target==='login')return {title:'Memproses Login',description:'Memverifikasi akun Administrator...'};
  if(target==='logout')return {title:'Keluar dari Sistem',description:'Mengakhiri sesi pengguna...'};
  if(target==='import')return {title:'Memproses Data',description:'Mengolah file Header dan Analisa...'};
  if(target==='delete_import'||body?.get('action')==='delete')return {title:'Menghapus Data',description:'Sedang memproses penghapusan...'};
  if(target==='section_admins')return {title:'Menyimpan Data',description:'Mohon tunggu sebentar...'};
  return {title:'Memproses Data',description:'Mohon tunggu sebentar...'};
};

async function api(target,query={},body,startLoading,explicitMessage){
  const method=body?'POST':'GET';
  const minimumDurationMs=method==='POST'||target==='session'?450:0;
  const stop=startLoading(requestMessage(target,body,method,explicitMessage),{
    minimumDurationMs,
    ...(target==='session'?{immediate:true,priority:10}:{}),
  });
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
  const navigationStop=useRef(null);
  const initialStop=useRef(null);
  const [doc,setDoc]=useState(null);
  const [authStatus,setAuthStatus]=useState('checking');
  const [selectedUser,setSelectedUser]=useState(null);
  const [selectedDate,setSelectedDate]=useState(null);
  const selectedUserCode=selectedUser?.createdBy??null;
  const [error,setError]=useState('');
  const {startLoading,withLoading}=useLoading();

  // Keep the Summary dashboard composition identical to the 1649px reference
  // on desktops, laptops and tablets, rather than changing the KPI grid at
  // each browser/device width. Phones keep the existing readable mobile view.
  useLayoutEffect(()=>{
    if(!['summary','login','import','section_admins'].includes(page))return;
    const root=document.documentElement;
    const syncReferenceScale=()=>{
      const width=window.innerWidth;
      const locked=width>=768;
      root.classList.toggle('sim-spk-reference-locked',locked);
      if(locked){
        const scale=width/1649;
        root.style.setProperty('--spk-reference-scale',String(scale));
        root.style.setProperty('--spk-reference-screen-height',`${Math.ceil(window.innerHeight/scale)}px`);
      }else{
        root.style.removeProperty('--spk-reference-scale');
        root.style.removeProperty('--spk-reference-screen-height');
      }
    };
    syncReferenceScale();
    window.addEventListener('resize',syncReferenceScale,{passive:true});
    window.addEventListener('orientationchange',syncReferenceScale);
    return()=>{
      window.removeEventListener('resize',syncReferenceScale);
      window.removeEventListener('orientationchange',syncReferenceScale);
      root.classList.remove('sim-spk-reference-locked');
      root.style.removeProperty('--spk-reference-scale');
      root.style.removeProperty('--spk-reference-screen-height');
    };
  },[page]);

  useLayoutEffect(()=>{
    let active=true;
    initialStop.current=startLoading(pageMessage(page),{immediate:true,priority:9});
    try{
      const saved=sessionStorage.getItem(navigationHandoffKey);
      if(saved){
        sessionStorage.removeItem(navigationHandoffKey);
        const handoff=JSON.parse(saved);
        const destination=new URL(handoff.url,location.href);
        if(destination.pathname===location.pathname&&destination.search===location.search){
          const elapsed=Math.max(0,Date.now()-Number(handoff.startedAt||Date.now()));
          navigationStop.current=startLoading(handoff.message||pageMessage(page),{
            immediate:true,
            minimumDurationMs:Math.max(0,450-elapsed),
            priority:10
          });
        }
      }
    }catch{sessionStorage.removeItem(navigationHandoffKey);}
    const stopNavigation=()=>{navigationStop.current?.();navigationStop.current=null;};
    (async()=>{
      try{
        const session=await api('session',{},null,startLoading,pageMessage(page));
        if(!active)return;
        setAuthStatus(session.user?.role==='admin'?'admin':'public');
        if(page==='detail'){
          beginPageTransition('/?page=summary#openSpkDetail',pageMessage('summary'),startLoading,{replace:true});
          return;
        }
        if(!['summary','login','import','section_admins'].includes(page)){
          beginPageTransition('/?page=summary',pageMessage('summary'),startLoading,{replace:true});
          return;
        }
        if(!session.user&&['import','section_admins'].includes(page)){
          beginPageTransition('/?page=login',pageMessage('login'),startLoading,{replace:true});
          return;
        }
        if(session.user&&page==='login'){
          beginPageTransition('/?page=import',pageMessage('import'),startLoading,{replace:true});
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
            beginPageTransition('/?page=login',pageMessage('login'),startLoading,{replace:true});
            return;
          }
          throw requestError;
        }
        if(data.empty){
          sessionStorage.setItem('spkError','Belum ada data import. Silakan login sebagai Admin untuk mengunggah data Header dan Analisa.');
          const nextPage=session.user?'import':'login';
          beginPageTransition('/?page='+nextPage,pageMessage(nextPage),startLoading,{replace:true});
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
        stopNavigation();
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
    const themeHref=new URL('/assets/css/ggf-theme.css?v=20261220-dashboard-reference-16',location.href).href;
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
    const iconRoots=mountLucideIcons(host);
    const stopSmooth=page==='summary'?enhanceSummary(host):()=>{};
    let active=true;
    const finishNavigation=()=>{navigationStop.current?.();navigationStop.current=null;};

    const initialize=async()=>{
      const stop=startLoading(pageMessage(page));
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
        if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
      }finally{stop();finishNavigation();initialStop.current?.();initialStop.current=null;}
    };
    initialize().catch(loadError=>{setError(loadError.message);finishNavigation();});

    const navigateWithLoading=(url,loadingMessage,startedAt=Date.now())=>{
      beginPageTransition(url,loadingMessage,startLoading,{startedAt});
    };

    const click=event=>{
      const anchor=event.target instanceof Element?event.target.closest('a[href]'):null;
      if(!anchor||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      const url=new URL(anchor.href,location.href);
      if(anchor.dataset.generatedDownload==='true'||url.protocol==='blob:'||url.protocol==='data:')return;
      if(url.origin!==location.origin)return;
      if(anchor.hasAttribute('download'))return;
      if(url.pathname!=='/'||!url.searchParams.has('page')||url.hash)return;
      if(url.href===location.href)return;
      navigateWithLoading(url.href,pageMessage(url.searchParams.get('page')));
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
        navigateWithLoading(url,pageMessage(target));
        return;
      }
      pendingForms.current.add(form);
      const submitButtons=[...document.querySelectorAll('button[type="submit"]')].filter(button=>button.form===form);
      submitButtons.forEach(button=>{button.disabled=true;button.setAttribute('aria-busy','true');});
      const operationStartedAt=Date.now();
      try{
        const result=await api(target,{},formData,startLoading);
        if(result.message)sessionStorage.setItem('spkSuccess',result.message);
        const nextPage=target==='login'?'import':target==='logout'?'login':target==='delete_import'?'import':target;
        navigateWithLoading('/?'+new URLSearchParams({page:nextPage}),pageMessage(nextPage),operationStartedAt);
      }catch(submitError){
        setError(submitError.message||'Permintaan gagal. Silakan coba lagi.');
        pendingForms.current.delete(form);
        submitButtons.forEach(button=>{button.disabled=false;button.removeAttribute('aria-busy');});
      }
    };

    // Listen at document level so controls created by view scripts and later
    // page additions receive the same navigation and form loading behavior.
    document.addEventListener('click',click,true);
    document.addEventListener('submit',submit);
    return()=>{
      active=false;
      document.removeEventListener('click',click,true);
      document.removeEventListener('submit',submit);
      stopSmooth();
      iconRoots.cleanups.forEach(cleanup=>cleanup());
      iconRoots.forEach(root=>root.unmount());
    };
  },[doc,startLoading,withLoading]);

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
    caption.textContent=hasOpenDetailFilter
      ? `${selectedUser?.name||'Semua petugas'}${selectedDate?` · ${selectedDate}`:''} · ${new Intl.NumberFormat('id-ID').format(visibleCount)} SPK OPEN`
      : 'Seluruh SPK OPEN dari periode import terpilih';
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

export default function LegacyClient({page='summary'}){return <LoadingProvider><App key={page} page={page}/></LoadingProvider>;}


