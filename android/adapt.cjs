const fs = require("node:fs");
const root = __dirname + "/../flex-extension 8/";
function bundle(src, css) {
  const part=(a,b)=>{
    const i=src.indexOf(a), j=src.indexOf(b,i+1);
    if(i<0||j<i)throw Error("Check extension source near "+a);
    return src.slice(i,j);
  };
  const shared=part("  const GP =","  const path =")+
    part("  function parseRGBA","  async function loadSettings")+
    part("  function toast","  function openPanel")+
    part("  /* Where to put","  async function currentCoursesFromOtherPages")+
    part("  async function buildGpaPlanner","  const PAGES =")+
    part("  function getAttendance()","  const marksLine =");
  const components=shared
    .replace("if (g.merged) anchorFor(g.tables[0]).before(b);","if (g.merged || g.el.matches('table')) g.tables[0].before(b);")
    .replace(/  const hasFeedbackForm = .*;/,"  const hasFeedbackForm = () => /feedback|evaluation|survey|questionnaire/i.test(location.pathname+' '+document.title) && radioGroups().length>=3;")
    .replace('    const groups = radioGroups();\n    let n = 0;', "    const groups = radioGroups();\n    const form = groups[0][0].closest('form');\n    let n = 0;")
    .replace('      let pick;', "      if(inputs[0].closest('form')!==form)return;\n      let pick;")
    .replace('$$("select").forEach((sel)',()=>'$$("select", form || document).forEach((sel)')
    .replace('$$("textarea").forEach((ta)',()=>'$$("textarea", form || document).forEach((ta)')
    .replace('class="fh-cr"','aria-label="Credits" inputmode="decimal" class="fh-cr"')
    .replace('class="fh-gr"','aria-label="Expected grade" class="fh-gr"');
  const code=mobile.toString().replace("/*MODULES*/",()=>components)
    .replace('/*THEME*/""',()=>JSON.stringify(css));
  return "("+code+")()";
}

function mobile(){
  "use strict";
  if(window.top!==window.self || location.origin!=="https://flexstudent.nu.edu.pk" ||
    !document.body || document.querySelector('input[type=password]') ||
    /\/(login|logout|signin|signout|forgotpassword|resetpassword|changepassword)(\/|$)/i.test(location.pathname))return false;
  if(document.getElementById("friends-skin"))return true;
  const style=document.createElement("style");
  style.id="friends-skin";
  style.textContent=/*THEME*/"";
  document.head.appendChild(style);
  if(!style.sheet){style.remove();return null;}
  if(!document.querySelector('meta[name=viewport]')){
    const v=document.createElement("meta");
    v.name="viewport";v.content="width=device-width,initial-scale=1";
    document.head.appendChild(v);
  }
  const settings={dark:true,fillComments:false,comments:[""]};
  try{settings.dark=localStorage.getItem("friends.dark")!=="off";}catch{}
  let COURSE_NAMES={};
  const store={set(){}}, DEFAULT_LINKS={};
  async function currentCoursesFromOtherPages(){return [];}
  /*MODULES*/
  const bar=document.createElement("div");
  bar.id="flexh-bar";
  const theme=document.createElement("button");
  theme.type="button";
  function paint(){
    applyDark();
    theme.textContent=settings.dark?"Light mode":"Dark mode";
  }
  theme.onclick=()=>{
    settings.dark=!settings.dark;
    try{localStorage.setItem("friends.dark",settings.dark?"on":"off");}catch{}
    paint();
  };
  bar.appendChild(theme);document.body.appendChild(bar);
  paint();
  function refresh(){
    if(document.querySelector("input[type=password]"))return;
    if(!$("#flexh-gpa") && $$("table").some(headerMapTranscript))buildGpaPlanner();
    if(!$("#flexh-gpa")&&!$(".flexh-banner:not(.fff-att)"))runMarks();
    if(/attendance/i.test(location.pathname)){
      const rows=getAttendance();
      let k=0;
      for(const t of $$("table")){
        if(t.closest(".flexh-box"))continue;
        const head=$("thead tr",t)||$("tr",t);
        if(!head)continue;
        const pos=$$("th,td",head).findIndex(c=>/presence|status/i.test(txt(c)));
        if(pos<0||!$$("tr",t).some(r=>r!==head&&/^[pa]$/i.test(txt($$("td",r)[pos]))))continue;
        const row=rows[k++];
        if(!row||t.previousElementSibling?.classList.contains("fff-att"))continue;
        const card=document.createElement("div");
        card.className="flexh-banner fff-att";
        card.textContent="Attendance "+fmt(row.pct)+"% · "+row.abs+" missed of "+row.lec+" classes";
        t.before(card);
      }
    }
    buildFeedbackBot();
    const comments=$("#fb-comments");
    if(comments)comments.closest("label").hidden=true;
  }
  refresh();
  let timer;
  new MutationObserver(events=>{
    if(!events.some(e=>[...e.addedNodes].some(n=>n.nodeType===1&&
      !n.closest(".flexh-box,.flexh-banner,#flexh-bar") &&
      (n.matches("table,tr,input[type=radio]")||n.querySelector("table,tr,input[type=radio]")))))return;
    clearTimeout(timer);
    timer=setTimeout(()=>{ $$(".flexh-banner").forEach(b=>b.remove());refresh(); },250);
  }).observe(document.body,{childList:true,subtree:true});
  return true;
}
function checkAsset(code){
  function ok(b,label){if(!b)throw Error(label);}
  ok(!/chrome\.storage|navigator\.clipboard|\bfetch\(|\.submit\(|\.requestSubmit\(|btn\.click\(|XMLHttpRequest|\/\*MODULES\*\//.test(code),"Unexpected desktop or network dependency");
  ok(code.includes('$$("select", form || document)')&&code.includes('const form = groups[0][0].closest'),"feedback scope");
  const start=new Function("window","location","document","localStorage","MutationObserver","setTimeout","clearTimeout","return "+code);
  const url={origin:"https://flexstudent.nu.edu.pk",pathname:"/Student/StudentMarks"};
  const tab={top:1,self:1};
  ok(start(tab,{...url,origin:"https://example.org"},{})===false,"domain");
  ok(start(tab,url,{body:{},querySelector:()=>true})===false,"password");
  ok(start(tab,{...url,pathname:"/Login"},{body:{},querySelector:()=>null})===false,"login");
  ok(start({top:1,self:2},url,{})===false,"subframe");
  let banner=null,style=null,count=0;
  const fixture=(header,...entries)=>{
    const rows=[header,...entries].map((cells,k)=>({
      classList:{contains:()=>false},className:"",
      querySelectorAll:q=>q==="td"&&!k?[]:cells.map(value=>({textContent:String(value)}))
    }));
    const t={closest:()=>null,querySelector:q=>q==="tr"?rows[0]:null,
      querySelectorAll:q=>q==="tr"?rows:[],matches:q=>q==="table",contains:v=>v===t,before:b=>banner=b};
    t.parentElement={children:[t],contains:v=>v===t};
    return t;
  };
  let table=fixture(["Task","Weight","Total","Obtained"],["A",10,20,16],["B",10,20,"-"]);
  const doc={head:{appendChild:s=>{if(s.id==="friends-skin")style=s;}},
    body:{appendChild:()=>count++},documentElement:{classList:{toggle(){}}},
    getElementById:()=>style,querySelector:q=>q.includes("viewport")?{}:null,
    querySelectorAll:q=>q==="table"?[table]:[],
    createElement:()=>({sheet:{},appendChild(){}}),title:"Student"};
  const run=()=>start(tab,url,doc,{getItem:()=>null},class {observe(){}},()=>{},()=>{});
  ok(run()===true&&banner.innerHTML.includes("8 / 10")&&banner.innerHTML.includes("80%"),"weighted total");
  ok(run()===true&&count===1,"duplicate controls");
  style=null;banner=null;
  url.pathname="/Student/StudentAttendance";
  table=fixture(["Lecture","Hours","Presence"],["1",3,"P"],["2",1,"A"]);
  ok(run()===true&&banner.textContent.includes("75%"),"attendance");
  style=null;
  url.pathname="/Student/Transcript";
  table=fixture(["Code","Course","Credits","Grade"],["CS1","Logic",3,"B"],["CS2","Algorithms",3,"-"]);
  doc.body.innerText="";
  const grade={value:"A"}, credits={value:3}, results={}, listeners={};
  const row={dataset:{code:"CS2"},querySelector:q=>q===".fh-cr"?credits:grade};
  const planner={querySelectorAll:()=>[{},row]};
  doc.createElement=()=>({sheet:{},appendChild(){},addEventListener:(name,fn)=>listeners[name]=fn,
    querySelector:q=>q==="#fh-table"?planner:results});
  ok(run()===true && results.innerHTML.includes("3.50"),"GPA projection");
  grade.value="C";listeners.change();
  ok(results.innerHTML.includes("2.50"),"GPA recalculation");
  console.log("Portal guards, weighted marks, attendance, GPA and duplicate start checks passed.");
}
const asset = bundle(fs.readFileSync(root+"content.js","utf8").replace(/\r\n/g,"\n"),
  fs.readFileSync(root+"styles.css","utf8")+"\n"+fs.readFileSync(__dirname+"/mobile.css","utf8"));
checkAsset(asset);
fs.writeFileSync("assets/friends.js",asset);
