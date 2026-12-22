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
 '({snapshot,parseBackup,combine,persistBackup})',{storageKey,byId,saved,hiddenEvents,plan,localStorage});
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
