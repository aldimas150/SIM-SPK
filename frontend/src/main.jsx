import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as views from './nativeViews.js';
import {LoadingProvider,useLoading} from './LoadingContext.jsx';
import {mountLucideIcons} from './lucideIconSystem.jsx';
import {enhanceSummary} from './smooth.js';
import './smooth.css';
import './button-system.css';

const params=new URLSearchParams(location.search);
let page=params.get('page')||'summary';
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
  if(target==='summary'||target==='detail')return {title:'Memuat Laman',description:'Membuka Summary Monitoring SPK...'};
  if(target==='import')return {title:'Memuat Laman',description:'Membuka halaman Upload Data...'};
  if(target==='section_admins')return {title:'Memuat Laman',description:'Membuka halaman PIC per Bagian...'};
  if(target==='login')return {title:'Memuat Laman',description:'Membuka halaman Login...'};
  return {title:'Memuat Sistem',description:'Membuka Sistem Monitoring SPK...'};
};

const requestMessage=(target,body,method)=>{
  if(method==='GET'){
    if(target==='session')return pageMessage(page);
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
  const stop=startLoading(requestMessage(target,body,method)??explicitMessage,{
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

function App(){
  const ref=useRef(null);
  const pendingForms=useRef(new WeakSet());
  const navigationStop=useRef(null);
  const [doc,setDoc]=useState(null);
  const [authStatus,setAuthStatus]=useState('checking');
  const [selectedUser,setSelectedUser]=useState(null);
  const [selectedDate,setSelectedDate]=useState(null);
  const selectedUserCode=selectedUser?.createdBy??null;
  const [error,setError]=useState('');
  const {startLoading,withLoading}=useLoading();

  useLayoutEffect(()=>{
    let active=true;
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
      }
    })();
    return()=>{active=false;};
  },[startLoading]);

  useEffect(()=>{
    if(!doc)return;
    document.title=doc.title;
    document.body.className=doc.body.className;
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
    const themeHref=new URL('/assets/css/ggf-theme.css?v=summary-total-white-sage-20261214',location.href).href;
    let themeLink=[...document.head.querySelectorAll('link[rel="stylesheet"]')].find(link=>link.href===themeHref);
    if(!themeLink){themeLink=document.createElement('link');themeLink.rel='stylesheet';themeLink.href=themeHref;}
    document.head.append(themeLink);
    const host=ref.current;
    const scripts=[...doc.querySelectorAll('script')];
    doc.body.querySelectorAll('script').forEach(script=>script.remove());
    host.innerHTML=doc.body.innerHTML;
    const iconRoots=mountLucideIcons(host);
    const stopSmooth=page==='summary'?enhanceSummary(host):()=>{};
    let active=true;
    const finishNavigation=()=>{navigationStop.current?.();navigationStop.current=null;};

    const initialize=async()=>{
      const stop=startLoading(pageMessage(page));
      try{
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
        if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
      }finally{stop();finishNavigation();}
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
    const matrix=host.querySelector('#activityMatrix');
    const card=host.querySelector('#openSpkDetail');
    if(!matrix||!card)return;
    const select=(event)=>{
      const target=event.target instanceof Element?event.target:null;
      if(!target)return;
      const nameButton=target.closest('.pic-detail-trigger');
      const openCell=target.closest('td.open');
      const dayButton=target.closest('.day-cell-btn');
      const totalDay=target.closest('tfoot [data-day]');
      if(totalDay){
        const dayNumber=Number(totalDay.dataset.day);
        const date=host.querySelectorAll('thead .day-head[data-date]')[dayNumber-1]?.dataset.date;
        setSelectedUser(null);
        setSelectedDate(date||null);
        return;
      }
      if(!nameButton&&!openCell&&!dayButton)return;
      const row=(nameButton||openCell||dayButton).closest('tr[data-created-by]');
      if(!row)return;
      const createdBy=row.dataset.createdBy==='__empty__'?'':row.dataset.createdBy;
      const name=(nameButton?.textContent||row.querySelector('.name')?.textContent||'').trim();
      setSelectedUser({createdBy,name});
      setSelectedDate(dayButton?.dataset.date||null);
    };
    const reset=()=>{
      setSelectedUser(null);
      setSelectedDate(null);
    };
    matrix.addEventListener('click',select);
    host.querySelector('#resetOpenDetail')?.addEventListener('click',reset);
    return()=>{
      matrix.removeEventListener('click',select);
      host.querySelector('#resetOpenDetail')?.removeEventListener('click',reset);
    };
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
    const host=ref.current;
    const rows=[...host.querySelectorAll('#openSpkDetail tbody tr[data-spk-created-by]')];
    const workflowMessage=host.querySelector('#emptyWorkflowMessage');
    const normalize=value=>String(value||'').trim().toLocaleLowerCase('id');
    const workflowRows=rows.filter(row=>
      row.dataset.noWorkflow==='true'&&row.dataset.spkDate&&
      (selectedUserCode===null||normalize(row.dataset.spkCreatedBy)===normalize(selectedUserCode))
    );
    if(workflowMessage)workflowMessage.style.display=workflowRows.length?'none':'grid';
    const chartLabels=Array.from({length:31},(_,index)=>31-index);
    const chartValues=chartLabels.map(day=>workflowRows.filter(row=>Number(row.dataset.spkDate.slice(-2))===day).length);
    let attempts=0,timer;
    const updateChart=()=>{
      const chart=window.Chart?.getChart(host.querySelector('#emptyChart'));
      if(chart){chart.data.labels=chartLabels;chart.data.datasets[0].data=chartValues;chart.update();return;}
      if(attempts++<40)timer=setTimeout(updateChart,50);
    };
    updateChart();
    return()=>clearTimeout(timer);
  },[doc,selectedUserCode]);

  return <>
    {error&&<div role="alert" className="alert alert-danger" style={{position:'fixed',top:8,left:'15%',right:'5%',zIndex:10001}}>
      {error} <button onClick={()=>setError('')}>Tutup</button>
    </div>}
    {!doc&&authStatus==='error'&&<p role="status" style={{padding:24}}>Halaman tidak dapat dimuat.</p>}
    <div ref={ref} style={{display:'contents'}}/>
  </>;
}

createRoot(document.getElementById('root')).render(<LoadingProvider><App/></LoadingProvider>);
