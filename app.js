const $ = id => document.getElementById(id);
const observationGroups = [
  ["精神",["和平常一樣","恍神","特別嗜睡","躁動"]],
  ["說話",["和平常一樣","答非所問","說不清楚","說不出話"]],
  ["吃飯",["正常","半碗","很少","沒吃"]],
  ["吃飯咳嗽／嗆到",["沒有","有"]],
  ["排尿",["正常","失禁","尿量變少","尿痛／異常"]],
  ["排便",["正常","失禁","便祕","腹瀉"]],
  ["走路",["和平常一樣","不穩","需要攙扶"]]
];
const alerts = ["發燒","呼吸不順","跌倒","疼痛","食慾明顯變差"];
let auth, db, currentUser, cachedRecords = [];

function today(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function buildChoices(){
  $("observations").innerHTML=observationGroups.map(([title,opts],i)=>`
    <div class="obs-row"><div class="obs-title">${title}</div><div class="choices">
    ${opts.map(v=>`<label class="choice"><input type="checkbox" name="obs${i}" value="${esc(v)}"><span>${esc(v)}</span></label>`).join("")}
    </div></div>`).join("");

  $("alerts").innerHTML=alerts.map((v,i)=>`<label class="choice"><input type="checkbox" id="alert${i}"><span>${v}</span></label>`).join("");
}
function configReady(){
  return window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey &&
    !window.FIREBASE_CONFIG.apiKey.startsWith("請填入") &&
    window.FIREBASE_CONFIG.appId && !window.FIREBASE_CONFIG.appId.startsWith("請填入");
}
function initFirebase(){
  if(!configReady()){ $("loginMsg").textContent="尚未完成 Firebase 網頁設定。請先填入 firebase-config.js，再重新整理頁面。"; $("loginBtn").disabled=true; return false; }
  firebase.initializeApp(window.FIREBASE_CONFIG);
  auth=firebase.auth(); db=firebase.firestore();
  auth.onAuthStateChanged(user=>{
    currentUser=user;
    $("loginView").classList.toggle("hidden",!!user);
    $("mainView").classList.toggle("hidden",!user);
    $("logoutBtn").classList.toggle("hidden",!user);
    if(user){loadRecordForDate();loadHistory();}
  });
  return true;
}
function getValue(id){const v=$(id).value;return v===""?null:Number(v);}
function setValue(id,v){$(id).value=v??"";}
function getSelected(name){
  return [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(x=>x.value);
}

function setSelected(name,values){
  if(!Array.isArray(values)) values=values?[values]:[];
  document.querySelectorAll(`input[name="${name}"]`).forEach(x=>{
    x.checked=values.includes(x.value);
  });
}
function collect(){
  const observations={};
  observationGroups.forEach(([title],i)=>{
    observations[title]=getSelected(`obs${i}`);
  });

  const selectedAlerts=alerts.filter((_,i)=>$(`alert${i}`).checked);

  return {
    date:$("recordDate").value,
    recorder:$("recorder").value.trim(),
    weight:getValue("weight"),
    sleep:getValue("sleep"),
    morning:{
      systolic:getValue("amSys"),
      diastolic:getValue("amDia"),
      temperature:getValue("amTemp"),
      oxygen:getValue("amO2"),
      pulse:getValue("amPulse")
    },
    evening:{
      systolic:getValue("pmSys"),
      diastolic:getValue("pmDia"),
      temperature:getValue("pmTemp"),
      oxygen:getValue("pmO2"),
      pulse:getValue("pmPulse")
    },
    observations,
    alerts:selectedAlerts,
    otherAlert:$("otherAlert").value.trim(),
    notes:$("notes").value.trim(),
    updatedAt:firebase.firestore.FieldValue.serverTimestamp(),
    updatedBy:currentUser.email||"家庭成員"
  };
}
function clearForm(){
  ["recorder","weight","sleep","amSys","amDia","amTemp","amO2","amPulse","pmSys","pmDia","pmTemp","pmO2","pmPulse","otherAlert","notes"].forEach(id=>setValue(id,""));
  document.querySelectorAll('input[type="radio"],input[type="checkbox"]').forEach(x=>x.checked=false);
}
function fillForm(d){
  clearForm(); if(!d)return;
  ["recorder","weight","sleep","otherAlert","notes"].forEach(id=>setValue(id,d[id]));
  [["amSys",d.morning?.systolic],["amDia",d.morning?.diastolic],["amTemp",d.morning?.temperature],["amO2",d.morning?.oxygen],["amPulse",d.morning?.pulse],
   ["pmSys",d.evening?.systolic],["pmDia",d.evening?.diastolic],["pmTemp",d.evening?.temperature],["pmO2",d.evening?.oxygen],["pmPulse",d.evening?.pulse]].forEach(([id,v])=>setValue(id,v));
  observationGroups.forEach(([title],i)=>{
  const oldValue=d.observations?.[title]||[];
  setSelected(`obs${i}`,oldValue);
});
  alerts.forEach((a,i)=>$(`alert${i}`).checked=(d.alerts||[]).includes(a));
}
async function loadRecordForDate(){
  const date=$("recordDate").value;if(!date||!db)return;
  try{const snap=await db.collection("health_records").doc(date).get();fillForm(snap.exists?snap.data():null);$("saveMsg").textContent=snap.exists?"已載入這一天的紀錄，可修改後重新儲存。":"這一天尚無紀錄，可以開始填寫。";}
  catch(e){$("saveMsg").textContent="讀取失敗："+e.message;}
}
async function saveRecord(){
  const date=$("recordDate").value;if(!date){$("saveMsg").textContent="請先選擇日期。";return;}
  const data=collect();
  $("saveBtn").disabled=true;$("saveMsg").textContent="正在儲存…";
  try{await db.collection("health_records").doc(date).set(data,{merge:true});$("saveMsg").textContent="已儲存！全家登入後即可查看這筆紀錄。";await loadHistory();}
  catch(e){$("saveMsg").textContent="儲存失敗："+e.message;}
  finally{$("saveBtn").disabled=false;}
}
function bpStatus(v){
  if(!v || (v.systolic == null && v.diastolic == null)){
    return "未測量";
  }

  const s = v.systolic == null ? null : Number(v.systolic);
  const d = v.diastolic == null ? null : Number(v.diastolic);

  if((s !== null && s >= 135) || (d !== null && d >= 85)){
    return "偏高";
  }

  if((s !== null && s < 90) || (d !== null && d < 60)){
    return "偏低";
  }

  return "正常";
}

function bpBadge(v){
  const status = bpStatus(v);
  if(status === "未測量") return "";

  const cls = status === "偏高" ? "bp-high"
    : status === "偏低" ? "bp-low" : "bp-normal";

  const emoji = status === "偏高" ? "🔴"
    : status === "偏低" ? "🔵" : "🟢";

  return `<span class="bp-status ${cls}">${emoji}${status}</span>`;
}

function fmtVitals(v){
  if(!v)return "—";
  const bp=(v.systolic||v.diastolic)
    ?`${v.systolic??"—"}/${v.diastolic??"—"}`:"—";
  return `${bp} mmHg${v.pulse?` · 心跳 ${v.pulse}`:""}`;
}
function recordSummary(d){
  const obs=Object.entries(d.observations||{})
    .filter(([,v])=>Array.isArray(v)?v.length>0:!!v)
    .map(([k,v])=>`${k}：${Array.isArray(v)?v.join("、"):v}`)
    .join("、");

  return `${obs}${d.alerts?.length?`；異常：${d.alerts.join("、")}`:""}`;
}
async function loadHistory(){
  if(!db)return;
  $("historyList").innerHTML='<p class="muted">載入中…</p>';
  try{
    const snap=await db.collection("health_records").orderBy("date","desc").limit(90).get();
    cachedRecords=snap.docs.map(x=>x.data()).sort((a,b)=>b.date.localeCompare(a.date));
    if(!cachedRecords.length){$("historyList").innerHTML='<p class="muted">目前還沒有紀錄。</p>';$("trendList").innerHTML="—";return;}
    $("historyList").innerHTML=cachedRecords.map(d=>`<div class="history-item">
      <div class="history-date">${esc(d.date)}　${esc(d.recorder||"未填記錄者")}</div>
      <div class="history-meta">
  早上 ${esc(fmtVitals(d.morning))} ${bpBadge(d.morning)}<br>
  晚上 ${esc(fmtVitals(d.evening))} ${bpBadge(d.evening)}<br>
  ${esc(recordSummary(d)||"未填觀察項目")}
</div>
      <div class="history-actions"><button class="mini" data-edit="${esc(d.date)}">查看／修改</button></div>
    </div>`).join("");
    $("historyList").querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>{$("recordDate").value=b.dataset.edit;switchTab("entry");loadRecordForDate();window.scrollTo({top:0,behavior:"smooth"});}));
    $("trendList").innerHTML=cachedRecords.slice(0,14).map(d=>`<div class="trend-row"><strong>${esc(d.date)}</strong><span>早 ${esc(fmtVitals(d.morning))}<br>晚 ${esc(fmtVitals(d.evening))}</span></div>`).join("");
  }catch(e){$("historyList").innerHTML=`<p class="muted">載入失敗：${esc(e.message)}</p>`;}
}
function switchTab(tab){
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
  $("entryTab").classList.toggle("hidden",tab!=="entry");$("historyTab").classList.toggle("hidden",tab!=="history");
}
$("loginBtn").addEventListener("click",async()=>{
  $("loginMsg").textContent="登入中…";
  try{await auth.signInWithEmailAndPassword($("email").value.trim(),$("password").value);}
  catch(e){$("loginMsg").textContent="登入失敗："+e.code+"："+e.message;}
});
$("logoutBtn").addEventListener("click",()=>auth.signOut());
$("saveBtn").addEventListener("click",saveRecord);
$("recordDate").addEventListener("change",loadRecordForDate);
$("refreshBtn").addEventListener("click",loadHistory);
$("printBtn").addEventListener("click",()=>window.print());
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{switchTab(b.dataset.tab);if(b.dataset.tab==="history")loadHistory();}));
buildChoices();$("recordDate").value=today();initFirebase();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
