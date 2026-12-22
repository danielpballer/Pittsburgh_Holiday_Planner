const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const edition=JSON.parse(html.split('id="edition">')[1].split('</script>')[0]);
const src=html.slice(html.indexOf('const edition=JSON')).split('</script>')[0];
new vm.Script(src);
const section=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
const values=new Map(),localStorage={
 getItem:k=>values.get(k)??null,removeItem:k=>values.delete(k),
 setItem(k,v){if(this.fail===k)throw Error('quota');values.set(k,v)}
};
const {storageKey,events}=edition,byId=Object.fromEntries(events.map(e=>[e.id,e]));
const [a,b]=events,visit={id:a.id,day:a.dateKeys[0],time:'12:30',minutes:60};
const saved=new Set([a.id]),hiddenEvents=new Set([b.id]),plan=new Map([['test',visit]]);
const {snapshot,parseBackup,combine,persistBackup}=vm.runInNewContext(
 section('const hiddenKey=', 'const hiddenEvents=')+section('const itineraryKey=', 'const plan=')+
 section('const entryKey=', 'try{')+section('const snapshot=()=>', 'let pending=')+
 section('function parseBackup(', "el('backupFile').onchange=")+section('function combine(', "el('applyBackup').onclick=")+
 '({snapshot,parseBackup,combine,persistBackup})',{storageKey,events,byId,saved,hiddenEvents,plan,localStorage});
const x=snapshot(),restore=v=>parseBackup(JSON.stringify(v));
assert.equal(x.format,'family-planner');assert.equal(x.version,1);assert.equal(x.edition,storageKey);
const copy=restore(x);
assert.equal(JSON.stringify(copy),JSON.stringify({stars:[a.id],hidden:[b.id],visits:[visit]}));
for(const v of [{edition:'wrong'},{stars:['missing']},{hidden:[null]},{version:2},{visits:[visit,visit]},
 {visits:[{...visit,day:'1900-01-01'}]},{visits:[{...visit,time:'99:60'}]},{visits:[{...visit,minutes:-1}]}])
 assert.throws(()=>restore({...x,...v}));
assert.throws(()=>parseBackup('{'));
const merged=combine(copy,{stars:[b.id],hidden:[],visits:[{...visit,time:'14:00'}]});
assert.equal(merged.visits.length,1);assert.equal(merged.visits[0].time,visit.time);assert.equal(merged.stars.length,2);
persistBackup(copy);
assert.equal(values.get(storageKey),JSON.stringify([a.id]));
assert.equal(values.get(storageKey+'-hidden'),JSON.stringify([b.id]));
assert.equal(values.get(storageKey+'-itinerary'),JSON.stringify([visit]));
const old=new Map(values);
localStorage.fail=storageKey+'-itinerary';
assert.throws(()=>persistBackup({stars:[],hidden:[],visits:[]}));
assert.deepEqual(values,old);
console.log('Backup round trip, input validation, merge, storage and rollback passed');

const {parseWeather,normalizeForecast}=vm.runInNewContext(
 section('function normalizeForecast','const wxLifetime=')+'({parseWeather,normalizeForecast})',
 {todayKey:'2026-12-22',key:d=>d.toISOString().slice(0,10),date:s=>new Date(s+"T12:00:00Z"),weatherIssue:()=>''});
const forecast={daily:{time:['2026-12-22'],weather_code:[1],temperature_2m_max:[42],temperature_2m_min:[30],precipitation_probability_max:[5]},
 hourly:{time:['2026-12-22T12:00'],weather_code:[1],temperature_2m:[39],precipitation_probability:[10]}};
const cached=parseWeather(forecast);
assert.equal(cached.days[0].high,42);
cached.days[0].issue='untrusted';
assert.equal(normalizeForecast(cached).days[0].issue,'');
cached.hours[0].temp='39';
assert.throws(()=>normalizeForecast(cached));
forecast.daily.weather_code=['1'];
assert.throws(()=>parseWeather(forecast));
forecast.daily.weather_code=[];
assert.throws(()=>parseWeather(forecast));
console.log('Forecast validation passed');
