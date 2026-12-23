const {JSDOM}=require('jsdom');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const path=require('node:path');
const apk=process.argv[2] || path.join(__dirname,'../pilot/FLEX-for-Friends.apk');
const code=execFileSync('unzip',['-p',apk,'assets/friends.js'],{encoding:'utf8'});
function visit(route,html,host='flexstudent.nu.edu.pk'){
  const {window:w}=new JSDOM('<!doctype html><html><head></head><body>'+html+'</body></html>',{
    runScripts:'outside-only',url:'https://'+host+route});
  Object.defineProperty(w.document.body,'innerText',{get(){return this.textContent}});
  w.CSS={escape:s=>s};
  return {w,q:s=>w.document.querySelector(s),run:()=>w.eval(code)};
}
function table(headers,values){
  return '<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
    values.map(a=>'<tr>'+a.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
(async()=>{
  for(const args of [['/Login',''],['/','<input type=password>'],['/Student/Transcript','','other.test']]){
    const {run,q,w}=visit(...args);assert.equal(run(),false);assert(!q('#friends-skin'));w.close();
  }
  {
    const {run,q,w}=visit('/Student/StudentMarks',table(['Item','Weightage','Total Marks','Obtained Marks'],[['Quiz 1',10,20,16],['Quiz 2',10,20,'-']]));
    assert(run());assert(run());assert.equal(w.document.querySelectorAll('#flexh-bar').length,1);
    assert.equal(q('.flexh-num').textContent,'8 / 10');
    q('#flexh-bar button').click();assert.equal(w.localStorage.getItem('friends.dark'),'off');
    q('tbody').insertAdjacentHTML('beforeend','<tr><td>Quiz 3</td><td>5</td><td>10</td><td>4</td></tr>');
    await new Promise(r=>setTimeout(r,450));assert.equal(q('.flexh-num').textContent,'10 / 15');w.close();
  }
  {
    const {run,q,w}=visit('/Student/StudentAttendance',table(['Lecture','Duration','Presence'],[[1,3,'P'],[2,1,'A']]));
    assert(run());assert.match(q('.fff-att').textContent,/75%/);w.close();
  }
  {
    const {run,q,w}=visit('/Student/Transcript',table(['Code','Course','Credits','Grade'],[['C1','Math',3,'B'],['C2','CS',3,'-']]));
    assert(run());assert.match(q('#fh-out').textContent,/3\.50/);
    q('.fh-gr').value='C';q('.fh-gr').dispatchEvent(new w.Event('change',{bubbles:true}));
    assert.match(q('#fh-out').textContent,/2\.50/);
    q('#fh-add').click();assert.match(q('#fh-out').textContent,/3\.00/);
    q('[data-code=""] .fh-del').click();assert.match(q('#fh-out').textContent,/2\.50/);w.close();
  }
  {
    const {run,q,w}=visit('/Student/CourseFeedback','<form>'+[1,2,3].map(n=>'<label><input type=radio name=q'+n+' value=A>Agree</label><label><input type=radio name=q'+n+' value=B>Neutral</label>').join('')+'<textarea></textarea><button type=submit>Send</button></form>');
    let sent=false;q('form').onsubmit=e=>{e.preventDefault();sent=true};
    assert(run());assert.equal(w.document.querySelectorAll('input:checked').length,0);
    q('#fb-go').click();assert.equal(w.document.querySelectorAll('input:checked').length,3);
    assert.equal(sent,false);assert.equal(q('textarea').value,'');w.close();
  }
  console.log('Bundled helper passed DOM checks for login, host, marks refresh, theme, attendance, GPA and feedback drafts.');
})().catch(e=>{ console.error(e);process.exitCode=1; });
