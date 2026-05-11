// === CORE ===
setInterval(()=>{document.getElementById('clk').textContent=new Date().toLocaleString('vi-VN',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})},1000);
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));document.querySelectorAll('.panel').forEach(x=>x.classList.remove('active'));b.classList.add('active');document.getElementById(b.dataset.t).classList.add('active')});
Chart.defaults.color='#8b9cc7';Chart.defaults.borderColor='rgba(42,53,80,.5)';Chart.defaults.font.family='Inter';Chart.defaults.font.size=11;
Chart.defaults.plugins.legend.labels.usePointStyle=true;
const CI={};function dc(id){if(CI[id]){CI[id].destroy();delete CI[id]}}
function mkA(t,ic,ti,m){return`<div class="alrt ${t}"><div class="alrt-icon"><span class="material-icons-round">${ic}</span></div><div><h4>${ti}</h4><p>${m}</p></div></div>`}

// === LEADTIME ===
function buildLT(){
  // Group by date
  const byDate={};
  LT_DATA.forEach(([slot,date,vol,pct,lt])=>{
    if(!byDate[date])byDate[date]={};
    if(!byDate[date][slot])byDate[date][slot]=[];
    byDate[date][slot].push({vol,pct,lt});
  });
  const dates=Object.keys(byDate).sort();
  const slots=["0-6h","6-12h","12-24h",">24h"];
  const slotColors=["#3b82f6","#06b6d4","#f59e0b","#ef4444"];

  // KPIs
  const allLT=LT_DATA.map(d=>d[4]);
  const avgLT=(allLT.reduce((a,b)=>a+b,0)/allLT.length).toFixed(2);
  const lt06=LT_DATA.filter(d=>d[0]==="0-6h").map(d=>d[4]);
  const avg06=(lt06.reduce((a,b)=>a+b,0)/lt06.length).toFixed(2);
  const lt612=LT_DATA.filter(d=>d[0]==="6-12h").map(d=>d[4]);
  const avg612=(lt612.reduce((a,b)=>a+b,0)/lt612.length).toFixed(2);
  const totalVol=LT_DATA.reduce((a,d)=>a+d[2],0);
  document.getElementById('ltKpis').innerHTML=`
    <div class="kpi b"><div class="kpi-label">LT Trung Bình</div><div class="kpi-val">${avgLT}h</div></div>
    <div class="kpi g"><div class="kpi-label">LT 0-6h</div><div class="kpi-val">${avg06}h</div><div class="kpi-chg up"><span class="material-icons-round">check_circle</span>Chiếm ~73% volume</div></div>
    <div class="kpi o"><div class="kpi-label">LT 6-12h</div><div class="kpi-val">${avg612}h</div></div>
    <div class="kpi p"><div class="kpi-label">Tổng Volume</div><div class="kpi-val">${(totalVol/1e6).toFixed(1)}M</div></div>`;

  // Chart 1: Trend by date
  function renderC1(){
    dc('c1');
    const view=document.getElementById('ltView').value;
    const slotF=document.getElementById('ltSlot').value;
    let filtered=LT_DATA;
    if(slotF!=='all')filtered=filtered.filter(d=>d[0]===slotF);
    // Group
    const grp={};
    filtered.forEach(([s,dt,v,p,lt])=>{
      let key=dt;
      const d=new Date(dt);
      if(view==='weekly'){const w=Math.ceil(d.getDate()/7);key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-W${w}`}
      if(view==='monthly')key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      if(!grp[key])grp[key]={sum:0,cnt:0,vol:0};
      grp[key].sum+=lt;grp[key].cnt++;grp[key].vol+=v;
    });
    const keys=Object.keys(grp).sort();
    const vals=keys.map(k=>+(grp[k].sum/grp[k].cnt).toFixed(2));
    const avg=vals.reduce((a,b)=>a+b,0)/vals.length;
    CI.c1=new Chart(document.getElementById('c1'),{type:'line',data:{labels:keys,datasets:[
      {label:'Leadtime TB (h)',data:vals,borderColor:'#3b82f6',backgroundColor:'rgba(59,130,246,.1)',fill:true,tension:.3,pointRadius:2},
      {label:'Trung bình',data:keys.map(()=>avg.toFixed(2)),borderColor:'#ef4444',borderDash:[5,5],pointRadius:0}
    ]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'top'}},scales:{y:{title:{display:true,text:'Giờ'}}}}});
  }
  document.getElementById('ltView').onchange=renderC1;
  document.getElementById('ltSlot').onchange=renderC1;
  renderC1();

  // Chart 2: Bar by slot
  dc('c2');
  const slotAvg=slots.map(s=>{const d=LT_DATA.filter(x=>x[0]===s);return d.length?+(d.reduce((a,x)=>a+x[4],0)/d.length).toFixed(2):0});
  CI.c2=new Chart(document.getElementById('c2'),{type:'bar',data:{labels:['0-6h','6-12h','12-24h','>24h'],datasets:[{label:'LT TB (h)',data:slotAvg,backgroundColor:slotColors.map(c=>c+'cc'),borderColor:slotColors,borderWidth:1,borderRadius:8}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{title:{display:true,text:'Giờ'}}}}});

  // Chart 3: Volume pie
  dc('c3');
  const slotVol=slots.map(s=>LT_DATA.filter(x=>x[0]===s).reduce((a,x)=>a+x[2],0));
  CI.c3=new Chart(document.getElementById('c3'),{type:'doughnut',data:{labels:['0-6h','6-12h','12-24h','>24h'],datasets:[{data:slotVol,backgroundColor:slotColors.map(c=>c+'cc'),borderWidth:0}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'right'}}}});

  // Chart 4: By day of week
  dc('c4');
  const days=['CN','T2','T3','T4','T5','T6','T7'];
  const dayData=days.map((_,i)=>{const d=LT_DATA.filter(x=>{const dt=new Date(x[1]);return dt.getDay()===i});return d.length?+(d.reduce((a,x)=>a+x[4],0)/d.length).toFixed(2):0});
  CI.c4=new Chart(document.getElementById('c4'),{type:'bar',data:{labels:days,datasets:[{label:'LT TB (h)',data:dayData,backgroundColor:days.map((_,i)=>i===0||i===6?'#f59e0bcc':'#3b82f6cc'),borderRadius:8}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{title:{display:true,text:'Giờ'}}}}});

  // Alerts
  const recent=LT_DATA.filter(d=>d[1]>='2026-05-01');
  const recentAvg=recent.length?recent.reduce((a,d)=>a+d[4],0)/recent.length:0;
  const older=LT_DATA.filter(d=>d[1]<'2026-05-01'&&d[1]>='2026-04-01');
  const olderAvg=older.length?older.reduce((a,d)=>a+d[4],0)/older.length:0;
  const chg=((recentAvg-olderAvg)/olderAvg*100).toFixed(1);
  const gt24=LT_DATA.filter(d=>d[0]==='>24h');
  const gt24avg=gt24.reduce((a,d)=>a+d[4],0)/gt24.length;
  let html='';
  if(parseFloat(chg)>0)html+=mkA('w','trending_up',`Leadtime tháng 5 tăng ${chg}%`,`TB tháng 5: ${recentAvg.toFixed(2)}h vs tháng 4: ${olderAvg.toFixed(2)}h. Cần kiểm tra quy trình phân loại.`);
  else html+=mkA('s','trending_down',`Leadtime tháng 5 giảm ${Math.abs(chg)}%`,`TB tháng 5: ${recentAvg.toFixed(2)}h vs tháng 4: ${olderAvg.toFixed(2)}h. Xu hướng tích cực.`);
  html+=mkA('d','error',`Leadtime >24h trung bình ${gt24avg.toFixed(1)}h`,`Có ${gt24.length} records >24h, cao nhất ${Math.max(...gt24.map(d=>d[4])).toFixed(0)}h. Cần xử lý đơn tồn đọng.`);
  html+=mkA('i','info','Khung 0-6h chiếm tỷ trọng lớn nhất',`${(slotVol[0]/slotVol.reduce((a,b)=>a+b,0)*100).toFixed(1)}% tổng volume. LT trung bình ${slotAvg[0]}h - ổn định.`);
  const wkend=dayData[0];const wkday=(dayData[1]+dayData[2]+dayData[3]+dayData[4]+dayData[5])/5;
  html+=mkA('w','calendar_today',`Cuối tuần LT ${wkend>wkday?'cao':'thấp'} hơn ngày thường`,`CN: ${dayData[0]}h vs TB ngày thường: ${wkday.toFixed(2)}h`);
  document.getElementById('ltAlerts').innerHTML=html;
}

// === COST ===
function buildCost(){
  const D=COST_DATA;
  // Filter valid data
  const validCPNV=[];const validDates=[];
  D.dates.forEach((dt,i)=>{if(D.costPerNV[i]>0&&dt){validDates.push(dt);validCPNV.push(D.costPerNV[i])}});
  const validStaff=[];const validFL=[];const sDates=[];
  D.dates.forEach((dt,i)=>{if(dt&&D.staffWorking[i]>0){sDates.push(dt);validStaff.push(D.staffWorking[i]);validFL.push(D.fl[i])}});
  const validKg=[];const kDates=[];
  D.dates.forEach((dt,i)=>{if(dt&&D.kgDay[i]>0){kDates.push(dt);validKg.push(D.kgDay[i])}});
  const ckDates=[];const ckVals=[];
  D.dates.forEach((dt,i)=>{if(dt&&D.costKg[i]!=null){ckDates.push(dt);ckVals.push(D.costKg[i])}});

  // KPIs
  const avgCPNV=validCPNV.length?(validCPNV.reduce((a,b)=>a+b,0)/validCPNV.length):0;
  const lastCPNV=validCPNV[validCPNV.length-1]||0;
  const avgStaff=validStaff.length?(validStaff.reduce((a,b)=>a+b,0)/validStaff.length):0;
  const lastCK=ckVals[ckVals.length-1]||0;
  const avgCK=ckVals.length?(ckVals.reduce((a,b)=>a+b,0)/ckVals.length):0;
  document.getElementById('costKpis').innerHTML=`
    <div class="kpi b"><div class="kpi-label">Cost/Kg Gần Nhất</div><div class="kpi-val">${lastCK.toFixed(0)} đ</div><div class="kpi-chg ${lastCK>avgCK?'down':'up'}"><span class="material-icons-round">${lastCK>avgCK?'arrow_upward':'arrow_downward'}</span>${Math.abs((lastCK-avgCK)/avgCK*100).toFixed(1)}% vs TB</div></div>
    <div class="kpi g"><div class="kpi-label">CP/NVPH TB</div><div class="kpi-val">${(avgCPNV/1000).toFixed(0)}K</div></div>
    <div class="kpi o"><div class="kpi-label">NV Đi Làm TB</div><div class="kpi-val">${avgStaff.toFixed(0)}</div></div>
    <div class="kpi p"><div class="kpi-label">FL TB</div><div class="kpi-val">${(validFL.reduce((a,b)=>a+b,0)/validFL.length).toFixed(0)}</div></div>`;

  // Chart 5: Cost/Kg
  dc('c5');
  CI.c5=new Chart(document.getElementById('c5'),{type:'line',data:{labels:ckDates,datasets:[
    {label:'Cost/Kg',data:ckVals,borderColor:'#ef4444',backgroundColor:'rgba(239,68,68,.1)',fill:true,tension:.3,pointRadius:4,pointBackgroundColor:'#ef4444'},
    {label:'TB',data:ckDates.map(()=>avgCK.toFixed(1)),borderColor:'#f59e0b',borderDash:[5,5],pointRadius:0}
  ]},options:{responsive:true,maintainAspectRatio:false,scales:{y:{title:{display:true,text:'VNĐ/Kg'}}}}});

  // Chart 6: Cost per NV
  dc('c6');
  const last60d=validDates.slice(-60);const last60v=validCPNV.slice(-60);
  CI.c6=new Chart(document.getElementById('c6'),{type:'bar',data:{labels:last60d,datasets:[{label:'CP/NVPH/Ngày',data:last60v,backgroundColor:'rgba(59,130,246,.6)',borderRadius:3}]},options:{responsive:true,maintainAspectRatio:false,scales:{y:{title:{display:true,text:'VNĐ'}},x:{ticks:{maxTicksLimit:15}}}}});

  // Chart 7: Staff + FL
  dc('c7');
  const s60d=sDates.slice(-60);
  CI.c7=new Chart(document.getElementById('c7'),{type:'line',data:{labels:s60d,datasets:[
    {label:'NVPH đi làm',data:validStaff.slice(-60),borderColor:'#3b82f6',backgroundColor:'rgba(59,130,246,.1)',fill:true,tension:.3,pointRadius:1},
    {label:'Freelancer',data:validFL.slice(-60),borderColor:'#8b5cf6',backgroundColor:'rgba(139,92,246,.1)',fill:true,tension:.3,pointRadius:1}
  ]},options:{responsive:true,maintainAspectRatio:false,scales:{x:{ticks:{maxTicksLimit:15}}}}});

  // Chart 8: Kg/day
  dc('c8');
  CI.c8=new Chart(document.getElementById('c8'),{type:'bar',data:{labels:kDates.slice(-40),datasets:[{label:'KG/Ngày',data:validKg.slice(-40),backgroundColor:'rgba(16,185,129,.6)',borderRadius:3}]},options:{responsive:true,maintainAspectRatio:false,scales:{y:{title:{display:true,text:'Kg'}},x:{ticks:{maxTicksLimit:12}}}}});

  // Alerts
  let html='';
  const recentCK=ckVals.slice(-3);const olderCK=ckVals.slice(0,-3);
  const rcAvg=recentCK.reduce((a,b)=>a+b,0)/recentCK.length;
  const ocAvg=olderCK.length?olderCK.reduce((a,b)=>a+b,0)/olderCK.length:rcAvg;
  if(rcAvg>ocAvg)html+=mkA('d','trending_up',`Cost/Kg tăng ${((rcAvg-ocAvg)/ocAvg*100).toFixed(1)}%`,`TB gần nhất: ${rcAvg.toFixed(1)} vs trước đó: ${ocAvg.toFixed(1)}đ/kg. Chi phí đang tăng.`);
  else html+=mkA('s','trending_down','Cost/Kg giảm',`TB gần nhất: ${rcAvg.toFixed(1)} vs trước đó: ${ocAvg.toFixed(1)}đ/kg.`);
  const maxCPNV=Math.max(...validCPNV);const minCPNV=Math.min(...validCPNV.filter(v=>v>0));
  html+=mkA('w','payments',`Biên độ CP/NVPH rộng`,`Min: ${(minCPNV/1000).toFixed(0)}K - Max: ${(maxCPNV/1000).toFixed(0)}K. Cần kiểm soát chi phí ngày cao điểm.`);
  const recentStaff=validStaff.slice(-10);const avgRS=recentStaff.reduce((a,b)=>a+b,0)/recentStaff.length;
  html+=mkA('i','people','Nhân sự gần đây',`TB 10 ngày gần nhất: ${avgRS.toFixed(0)} NVPH đi làm.`);
  const recentFL=validFL.slice(-10);const avgRFL=recentFL.reduce((a,b)=>a+b,0)/recentFL.length;
  html+=mkA(avgRFL<80?'s':'w','person_add',`FL gần đây: ${avgRFL.toFixed(0)} người/ngày`,avgRFL<80?'Số FL đã giảm đáng kể, tiết kiệm chi phí.':'FL vẫn ở mức cao, xem xét tối ưu.');
  document.getElementById('costAlerts').innerHTML=html;
}

// === PRODUCTIVITY ===
function buildProd(){
  const weeks=[...new Set(PROD_DATA.map(d=>d[0]))].sort((a,b)=>a-b);

  // Aggregate by week
  function aggByWeek(filter){
    return weeks.map(w=>{
      let d=PROD_DATA.filter(x=>x[0]===w);
      if(filter)d=filter(d);
      if(!d.length)return{donH:0,wH:0};
      return{donH:+(d.reduce((a,x)=>a+x[9],0)/d.length).toFixed(2),wH:+(d.reduce((a,x)=>a+x[11],0)/d.length).toFixed(2)};
    });
  }

  const allAgg=aggByWeek();
  const avgDonH=+(allAgg.reduce((a,x)=>a+x.donH,0)/allAgg.length).toFixed(2);
  const avgWH=+(allAgg.reduce((a,x)=>a+x.wH,0)/allAgg.length).toFixed(2);
  const lastW=allAgg[allAgg.length-1];
  const prevW=allAgg[allAgg.length-2];
  const chgD=prevW.donH?((lastW.donH-prevW.donH)/prevW.donH*100).toFixed(1):0;

  document.getElementById('prodKpis').innerHTML=`
    <div class="kpi b"><div class="kpi-label">NS Đơn/h TB</div><div class="kpi-val">${avgDonH}</div></div>
    <div class="kpi g"><div class="kpi-label">NS W/h TB</div><div class="kpi-val">${avgWH}</div></div>
    <div class="kpi o"><div class="kpi-label">Tuần ${weeks[weeks.length-1]} Đơn/h</div><div class="kpi-val">${lastW.donH}</div><div class="kpi-chg ${chgD>=0?'up':'down'}"><span class="material-icons-round">${chgD>=0?'arrow_upward':'arrow_downward'}</span>${Math.abs(chgD)}% vs tuần trước</div></div>
    <div class="kpi p"><div class="kpi-label">Tuần ${weeks[weeks.length-1]} W/h</div><div class="kpi-val">${lastW.wH}</div></div>`;

  function renderProd(){
    const sf=document.getElementById('prSlot').value;
    const tf=document.getElementById('prType').value;
    const filter=d=>{
      let r=d;
      if(sf!=='all')r=r.filter(x=>x[2]===sf);
      if(tf!=='all')r=r.filter(x=>x[3]===tf);
      return r;
    };
    const data=weeks.map(w=>{
      let d=filter(PROD_DATA.filter(x=>x[0]===w));
      if(!d.length)return{donH:0,wH:0};
      return{donH:+(d.reduce((a,x)=>a+x[9],0)/d.length).toFixed(2),wH:+(d.reduce((a,x)=>a+x[11],0)/d.length).toFixed(2)};
    });
    const lbls=weeks.map(w=>'Tuần '+w);

    dc('c9');
    CI.c9=new Chart(document.getElementById('c9'),{type:'line',data:{labels:lbls,datasets:[
      {label:'Đơn/h',data:data.map(d=>d.donH),borderColor:'#3b82f6',backgroundColor:'rgba(59,130,246,.15)',fill:true,tension:.3,pointRadius:4,pointBackgroundColor:'#3b82f6'},
      {label:'TB',data:data.map(()=>avgDonH),borderColor:'#ef4444',borderDash:[5,5],pointRadius:0}
    ]},options:{responsive:true,maintainAspectRatio:false,scales:{y:{title:{display:true,text:'Đơn/h'}}}}});

    dc('c10');
    CI.c10=new Chart(document.getElementById('c10'),{type:'line',data:{labels:lbls,datasets:[
      {label:'W/h (Kg)',data:data.map(d=>d.wH),borderColor:'#10b981',backgroundColor:'rgba(16,185,129,.15)',fill:true,tension:.3,pointRadius:4,pointBackgroundColor:'#10b981'},
      {label:'TB',data:data.map(()=>avgWH),borderColor:'#f59e0b',borderDash:[5,5],pointRadius:0}
    ]},options:{responsive:true,maintainAspectRatio:false,scales:{y:{title:{display:true,text:'Kg/h'}}}}});
  }
  document.getElementById('prSlot').onchange=renderProd;
  document.getElementById('prType').onchange=renderProd;
  renderProd();

  // Chart 11: Day vs Night shift
  dc('c11');
  const dayShift=aggByWeek(d=>d.filter(x=>x[2]==='06h-18h'));
  const nightShift=aggByWeek(d=>d.filter(x=>x[2]==='18h-06h'));
  CI.c11=new Chart(document.getElementById('c11'),{type:'bar',data:{labels:weeks.map(w=>'T'+w),datasets:[
    {label:'06h-18h',data:dayShift.map(d=>d.donH),backgroundColor:'#3b82f6cc',borderRadius:4},
    {label:'18h-06h',data:nightShift.map(d=>d.donH),backgroundColor:'#8b5cf6cc',borderRadius:4}
  ]},options:{responsive:true,maintainAspectRatio:false,scales:{y:{title:{display:true,text:'Đơn/h'}}}}});

  // Chart 12: Receive vs Deliver
  dc('c12');
  const rcv=aggByWeek(d=>d.filter(x=>x[3]==='receive'));
  const dlv=aggByWeek(d=>d.filter(x=>x[3]==='deliver'));
  CI.c12=new Chart(document.getElementById('c12'),{type:'bar',data:{labels:weeks.map(w=>'T'+w),datasets:[
    {label:'Nhận hàng',data:rcv.map(d=>d.donH),backgroundColor:'#06b6d4cc',borderRadius:4},
    {label:'Giao hàng',data:dlv.map(d=>d.donH),backgroundColor:'#f59e0bcc',borderRadius:4}
  ]},options:{responsive:true,maintainAspectRatio:false,scales:{y:{title:{display:true,text:'Đơn/h'}}}}});

  // Alerts
  let html='';
  const w13=PROD_DATA.filter(d=>d[0]===13&&d[2]==='06h-18h');
  const w13avg=w13.length?w13.reduce((a,x)=>a+x[9],0)/w13.length:0;
  if(w13avg<80)html+=mkA('d','warning',`Tuần 13 ca ngày năng suất thấp bất thường: ${w13avg.toFixed(1)} đơn/h`,`Ngày 22/03 có giờ công 2580h nhưng năng suất chỉ ~27 đơn/h. Kiểm tra sự cố hoặc lỗi dữ liệu.`);
  
  const nightAvg=nightShift.reduce((a,d)=>a+d.donH,0)/nightShift.length;
  const dayAvg=dayShift.reduce((a,d)=>a+d.donH,0)/dayShift.length;
  html+=mkA('i','nights_stay',`Ca đêm NS ${nightAvg>dayAvg?'cao':'thấp'} hơn ca ngày`,`Ca đêm: ${nightAvg.toFixed(1)} vs Ca ngày: ${dayAvg.toFixed(1)} đơn/h. ${nightAvg>dayAvg?'Ca đêm volume lớn hơn.':'Ca ngày hiệu quả hơn.'}`);

  const rcvAvg=rcv.reduce((a,d)=>a+d.donH,0)/rcv.length;
  const dlvAvg=dlv.reduce((a,d)=>a+d.donH,0)/dlv.length;
  html+=mkA('i','swap_horiz',`Nhận hàng: ${rcvAvg.toFixed(1)} vs Giao: ${dlvAvg.toFixed(1)} đơn/h`,rcvAvg>dlvAvg?'Năng suất nhận hàng cao hơn giao hàng.':'Năng suất giao hàng cao hơn nhận hàng.');

  if(parseFloat(chgD)<-5)html+=mkA('d','trending_down',`Năng suất tuần ${weeks[weeks.length-1]} giảm ${Math.abs(chgD)}%`,`Từ ${prevW.donH} xuống ${lastW.donH} đơn/h. Kiểm tra nhân sự và volume.`);
  else if(parseFloat(chgD)>5)html+=mkA('s','trending_up',`Năng suất tuần ${weeks[weeks.length-1]} tăng ${chgD}%`,`Từ ${prevW.donH} lên ${lastW.donH} đơn/h. Xu hướng tích cực.`);

  const wHtrend=allAgg.map(d=>d.wH);
  const maxWH=Math.max(...wHtrend);const minWH=Math.min(...wHtrend.filter(v=>v>0));
  html+=mkA('w','scale',`Biên độ W/h: ${minWH.toFixed(0)} - ${maxWH.toFixed(0)} kg/h`,`Năng suất kg/h dao động lớn. Cần cân bằng volume giữa các ca.`);

  document.getElementById('prodAlerts').innerHTML=html;
}

// Init
buildLT();buildCost();buildProd();
