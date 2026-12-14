import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
import { courseDateIso, courseDateLabel, stockholmToday, englishCourseDates } from '../lib/course-dates.ts';
import { validateCourseApplication } from '../lib/course-application-validation.ts';
const script=readFileSync(new URL('../public/js/vivaci-course-enroll.js',import.meta.url),'utf8');
function run(label:string,language='sv',seats='6 platser') {
  const row={hidden:false};
  const attributes:Record<string,string>={'data-course-date':label,'data-course-time':'09:00 – 17:00','data-course-seats':seats};
  const application={href:'',textContent:'',getAttribute:(key:string)=>attributes[key]||'',setAttribute:(key:string,value:string)=>{attributes[key]=value;},closest:()=>row};
  const scrollLabel={textContent:''};
  const scroll={href:'',querySelector:()=>scrollLabel};
  const list={id:'vivaci-course-dates',querySelector:()=>null,appendChild:()=>{}};
  const document={
    readyState:'complete',documentElement:{lang:language,getAttribute:()=> 'Botox & fillers'},
    querySelectorAll:(selector:string)=>selector==='[data-vivaci-course-enroll][data-course-date]'?[application]:selector==='[data-vivaci-course-scroll-dates]'?[scroll]:[],
    querySelector:(selector:string)=>selector==='[data-vivaci-field="dates-list"]'?list:null,
    createElement:()=>({className:'',textContent:'',setAttribute:()=>{}}),addEventListener:()=>{},
  };
  class Clock extends Date { constructor(value?:string|number) { super(value??'2026-12-14T10:00:00Z'); } }
  vm.runInNewContext(script,{window:{},document,location:{pathname:language==='en'?'/en/utbildning/botox':'/utbildning/botox'},Date:Clock,Intl});
  return {row,application,scroll,list};
}
test('available sessions open an application dialog and use a course-local schedule anchor',()=>{
  const state=run('14 mar 2027');
  assert.equal(state.row.hidden,false);
  assert.equal(state.application.href,'/utbildning/botox#kursanmalan');
  assert.equal(state.application.getAttribute('aria-haspopup'),'dialog');
  assert.equal(state.scroll.href,'/utbildning/botox#kurstillfallen');
  assert.equal(run('14 mar 2027','sv','Reservlista').application.textContent,'Anmäl till reservlista');
  assert.equal(run('Mar 14, 2027','en').application.href,'/en/utbildning/botox#course-application');
});
test('past or invalid dates offer an interest application instead of a bookable date',()=>{
  for(const [label,language] of [['14 mar 2026','sv'],['Mar 14, 2026','en'],['invalid date','sv']]) {
    const state=run(label!,language);
    assert.equal(state.row.hidden,true);
    assert.ok(state.scroll.href.endsWith(language==='en'?'#course-application':'#kursanmalan'));
    assert.ok(state.scroll.querySelector().textContent.includes(language==='en'?'interest':'intresse'));
  }
});
test('date picker values round-trip Swedish and English content without timezone shifts',()=>{
  assert.equal(courseDateIso('14 mar 2027'),'2027-03-14');
  assert.equal(courseDateIso('May 16, 2027'),'2027-05-16');
  assert.equal(courseDateIso(courseDateLabel('2028-02-29')),'2028-02-29');
  for(const value of ['31 apr 2027','2027-02-29','2027-13-01','next Tuesday','']) assert.equal(courseDateIso(value),'');
  assert.equal(stockholmToday(new Date('2026-12-14T23:30:00Z')),'2026-12-15');
});
const now=new Date('2026-12-14T10:00:00Z');
const course={slug:'botox-grundkurs',title:'Botox — grundkurs',dates:[{label:'14 mar 2027',time:'09:00 – 17:00',seats:'Reservlista'}]};
const input={id:'00000000-0000-4000-8000-000000000001',courseSlug:course.slug,name:'QA Applicant',email:'qa@example.com',phone:'+46 70 123 4567',organisation:'QA clinic',role:'nurse',message:'Test application',consent:true,date:'2027-03-14',time:'09:00 – 17:00'};
test('applications take the course title, time and waitlist status from canonical content',()=>{
  const application=validateCourseApplication({...input,courseTitle:'Tampered',waitlist:false},course,now);
  assert.equal(application.courseTitle,course.title);
  assert.equal(application.waitlist,true);
  assert.equal(application.date,'2027-03-14');
});
test('application validation rejects stale sessions, past dates, bad input and absent consent',()=>{
  for(const patch of [{date:'2027-03-15'},{date:'2026-03-14'},{date:'2027-02-30'},{date:''},{time:'01:00'}, {courseSlug:'../private'}, {email:'bad'}, {email:'bad\r\n@example.com'}, {name:''}, {phone:'abc'}, {message:'x'.repeat(2001)}, {consent:false}, {role:'administrator'}, {id:'not-a-uuid'}]) {
    assert.throws(()=>validateCourseApplication({...input,...patch},course,now));
  }
});
test('courses without upcoming dates accept interest with an optional future preferred date',()=>{
  const noDates={...course,dates:[{label:'14 mar 2026'}]};
  assert.equal(validateCourseApplication({...input,date:'',time:''},noDates,now).date,'');
  assert.equal(validateCourseApplication(input,noDates,now).time,'');
});

test('English schedules use canonical dates and seat availability',()=>{
  assert.deepEqual(englishCourseDates([{label:'14 mar 2027',time:'09:00',seats:'6 platser kvar'},{label:'11 apr 2027',seats:'Reservlista'}]),[{label:'14 Mar 2027',time:'09:00',seats:'6 places remaining'},{label:'11 Apr 2027',seats:'Waitlist'}]);
});

test('local content resolution prefers the editable monorepo over its generated build copy',()=>{
  const code=stripTypeScriptTypes(readFileSync(new URL('../lib/content-path.ts',import.meta.url),'utf8')
    .replace(/import "server-only";/,'')
    .replace(/import \{[\s\S]*?\} from "\.\/fs-path";/,'')
    .replace(/export /g,''));
  const pathJoin=(...parts:string[])=>parts.join('/').replace(/\/+/g,'/');
  const resolve=(base:string,part?:string)=>part==='..'?base.slice(0,base.lastIndexOf('/')):base;
  for(const [cwd,files,expected] of [
    ['/repo/content-admin',['/repo/content-admin/package.json','/repo/content/utbildning','/repo/content-admin/content/utbildning'],'/repo'],
    ['/deployment',['/deployment/content/utbildning'],'/deployment'],
  ] as [string,string[],string][]) {
    const result=vm.runInNewContext(code+';REPO_ROOT',{process:{cwd:()=>cwd,env:{}},joinContentPath:pathJoin,resolveContentPath:resolve,contentPathExists:(file:string)=>files.includes(file)});
    assert.equal(result,expected);
  }
});


test('a chosen course session is a fixed summary, with hidden date and time for submission',()=>{
  const start=script.indexOf('  function sessionFields(');
  const end=script.indexOf('  function openApplication(',start);
  const sessionFields=vm.runInNewContext(script.slice(start,end)+';sessionFields',{t:(sv:string)=>sv,escape:(value:string)=>value,today:()=> '2026-12-14'});
  const html=sessionFields({date:'2027-03-14',label:'14 mar 2027',time:'09:00 – 17:00',waitlist:false});
  assert.match(html,/Valt kurstillfälle/);
  assert.match(html,/14 mar 2027/);
  assert.match(html,/type="hidden" name="date" value="2027-03-14"/);
  assert.match(html,/type="hidden" name="time" value="09:00 – 17:00"/);
  assert.doesNotMatch(html,/type="date"|Tillgängliga datum/);
  assert.match(sessionFields({date:'2027-04-11',label:'11 apr 2027',time:'09:00',waitlist:true}),/Reservlista/);
  assert.match(sessionFields(null),/type="date"/);
  assert.match(sessionFields(null),/Önskat datum \(valfritt\)/);
});
