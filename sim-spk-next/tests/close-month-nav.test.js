import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const script=await readFile(new URL('../public/assets/js/close-month-nav.js',import.meta.url),'utf8');

function createTextElement(text){
  const textNode={nodeType:3,nodeValue:text};
  return {
    childNodes:[textNode],
    get textContent(){return this.childNodes.map(node=>node.nodeType===3?node.nodeValue:'').join('')},
    appendChild(node){this.childNodes.push(node);return node;},
  };
}

function createNavigation({year,month,initialValues=[50,30,20],responseForPeriod}){
  const label={textContent:''},message={hidden:true};
  const chart={data:{labels:['PIC'],datasets:initialValues.map(value=>({data:[value]}))},updates:0,update(){this.updates++}};
  const summaries={
    onTime:createTextElement('Tepat waktu: 50,0%'),
    threeToSeven:createTextElement('3–7 hari: 30,0%'),
    overSeven:createTextElement('>7 hari: 20,0%'),
  };
  const buttons=[-1,1].map(step=>({
    dataset:{monthStep:String(step)},disabled:false,
    addEventListener(type,listener){if(type==='click')this.click=listener;},
  }));
  const periods=[{id:'active',year,month,label:`${month}/${year}`}];
  const requests=[];
  const loading=[];
  const elements={
    closeMonthLabel:label,
    closeEmptyMessage:message,
    closeSummaryOnTime:summaries.onTime,
    closeSummaryThreeToSeven:summaries.threeToSeven,
    closeSummaryOverSeven:summaries.overSeven,
  };
  const document={
    getElementById(id){return elements[id]||null;},
    querySelectorAll(){return buttons;},
    querySelector(){return null;},
    createTextNode(value){return {nodeType:3,nodeValue:value};},
  };
  const window={
    __spkPeriods:periods,
    __spkCurrentImport:'active',
    Chart:{getChart(){return chart;}},
    dispatchEvent(event){
      if(event.type==='spk:loading-start'){
        loading.push('start');
        event.detail.stop=()=>loading.push('stop');
      }
    },
  };
  class CustomEvent{constructor(type,options){this.type=type;this.detail=options?.detail}}
  const context={
    window,document,URLSearchParams,Date,Intl,CustomEvent,
    console:{error(){}},
    fetch:async url=>{
      requests.push(String(url));
      const query=new URL(String(url),'http://local.test').searchParams;
      const data=responseForPeriod(Number(query.get('period_year')),Number(query.get('period_month')));
      return {ok:true,json:async()=>data};
    },
  };
  vm.runInNewContext(script,context);
  return {buttons,chart,label,message,requests,summaries,loading};
}

const closeData=(values=[40,35,25])=>({
  chartClasses:{labels:['Mandor A'],tepat_waktu:[values[0]],tiga_tujuh_hari:[values[1]],lebih_tujuh_hari:[values[2]]},
  totals:{pct_tepat_waktu:values[0],pct_tiga_tujuh_hari:values[1],pct_lebih_tujuh_hari:values[2]},
});

test('month navigation crosses year boundaries and updates close chart and summaries',async()=>{
  const ui=createNavigation({
    year:2027,month:1,
    responseForPeriod:(year,month)=>closeData(year===2026&&month===12?[55.5,34.2,10.3]:[60.1,29.9,10]),
  });
  await ui.buttons[0].click();
  assert.deepEqual(ui.loading,['start','stop']);
  assert.match(ui.requests[0],/period_year=2026/);
  assert.match(ui.requests[0],/period_month=12/);
  assert.equal(ui.label.textContent,'Desember 2026');
  assert.deepEqual(ui.chart.data.labels,['Mandor A']);
  assert.deepEqual(ui.chart.data.datasets.map(dataset=>dataset.data),[[55.5],[34.2],[10.3]]);
  assert.equal(ui.summaries.onTime.textContent,'Tepat waktu: 55,5%');
  assert.equal(ui.summaries.threeToSeven.textContent,'3–7 hari: 34,2%');
  assert.equal(ui.summaries.overSeven.textContent,'>7 hari: 10,3%');
  assert.equal(ui.message.hidden,true);

  await ui.buttons[1].click();
  assert.match(ui.requests[1],/period_year=2027/);
  assert.match(ui.requests[1],/period_month=1/);
  assert.equal(ui.label.textContent,'Januari 2027');
});

test('missing or empty periods show the empty state without reusing another month',async()=>{
  const ui=createNavigation({
    year:2026,month:11,
    responseForPeriod:(year,month)=>year===2026&&month===10
      ? {empty:true}
      : {chartClasses:{labels:['Mandor A'],tepat_waktu:[0],tiga_tujuh_hari:[0],lebih_tujuh_hari:[0]},totals:{}},
  });
  await ui.buttons[0].click();
  assert.equal(ui.label.textContent,'Oktober 2026');
  assert.deepEqual(Array.from(ui.chart.data.labels),[]);
  assert.deepEqual(Array.from(ui.chart.data.datasets,dataset=>Array.from(dataset.data)),[[],[],[]]);
  assert.equal(ui.message.hidden,false);
  assert.equal(ui.summaries.onTime.textContent,'Tepat waktu: 0,0%');
  assert.equal(ui.summaries.threeToSeven.textContent,'3–7 hari: 0,0%');
  assert.equal(ui.summaries.overSeven.textContent,'>7 hari: 0,0%');

  await ui.buttons[1].click();
  assert.equal(ui.label.textContent,'November 2026');
  assert.deepEqual(Array.from(ui.chart.data.labels),[]);
  assert.equal(ui.message.hidden,false);
  assert.match(ui.requests[0],/period_month=10/);
  assert.match(ui.requests[1],/period_month=11/);
});
