import {useState,FormEvent} from 'react'
import {Data,Rec} from './db'
type P={d:Data;up:(f:(d:Data)=>Partial<Data>)=>void}
export const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'})
const plus=(s:string,n:number)=>new Date(Date.parse(s)+n*864e5).toISOString().slice(0,10)
const areas='Spirituality,Body and wellness,Beauty,Intellectual,Career and finances,Creative,Entrepreneurship,Personal and relationships'
// field syntax: key, key:type, or key=Option,Option
const tabs:Record<string,Record<string,string>>={
'12 Week Year':{'Annual vision':`Aspiration|area=${areas}|status=Someday,Active this cycle,Achieved|notes:area`,
 Cycles:'Cycle name|date:date|theme|objectives:area|status=Active,Archived',
 Goals:`Goal|cycle:cycle|category=${areas}|type=Outcome goal,Lead measure,Maintenance system,Exploratory project|why:area|outcome:area|starting position|target|deadline:date|progress %:number|status=Not started,In progress,Achieved,Partially achieved,Not achieved|habits and tasks:area`,
 'Weekly review':'Week ending|date:date|accomplished:area|commitments completed:area|not executed:area|why missed:area|distractions:area|lessons:area|do differently:area|next three priorities:area',
 'Cycle review':'Cycle reviewed|cycle:cycle|accomplishments:area|lessons:area|progress by life area:area|carry forward:area|next cycle changes:area'},
Spirit:{'100 Days of Praise':'Praise reflection|date:date|scripture or gratitude:area',Prayer:'Entry|date:date|type=Daily prayer,Journal,Request,Answered,Scripture,Gratitude|notes:area'},
Wellness:{Fitness:'Workout|date:date|type=Pilates,Strength,Walking,Rest and recovery|intensity=Gentle,Moderate,Strong|status=Planned,Done|notes:area',
 'Body progress':'Check-in|date:date|waist cm:number|other measurements|weight kg (optional):number|energy=Good,Steady,Low|photo:image|fitness wins:area',
 Meals:'Meal|date:date|meal=Breakfast,Lunch,Dinner,Snack,Water|status=Planned,Eaten|ingredients (one per line):area|notes:area',
 Groceries:'Item|quantity|category=Produce,Protein,Dairy,Pantry,Drinks,Household,Personal care|date:date|status=To buy,Bought'},
Beauty:{Maintenance:'Service|date:date|type=Hair,Nails,Lashes,Facial,Massage,Body scrub,Skincare,Body care|repeat every (weeks):number|status=Planned,Done|notes:area',
 'Inspiration library':'Title|collection=Hairstyles,Nails,Lashes,Makeup,Skincare,Outfits,References|image:image|notes:area'},
'Career and Money':{Career:'Item|type=Objective,Promotion milestone,Skill,Course,Achievement,Portfolio,Networking|date:date|status=Open,In progress,Done|notes:area',
 Applications:'Role|company|date:date|status=Saved,Applied,Interview,Offer,Rejected|link|notes:area',
 'PhD exploration':'Name|type=Field,Interest,University,Programme,Funding,Requirement,Research idea|date:date|status=Exploring,Shortlisted,Set aside|link|notes:area',
 Money:'Description|type=Income,Expense,Savings|amount:number|date:date|category=Salary,Other income,Rent,Food,Transport,Beauty,Education,Business,Savings,Other|account|notes:area',
 'Budgets and goals':'Name|type=Monthly budget,Financial goal|category=Beauty,Education,Business,Food,Rent,Transport,Savings,Other|amount:number|saved so far:number|date:date'},
Creative:{Substack:'Article|date:date|status=Idea,Researching,Drafting,Editing,Published|research:area',
 YouTube:'Video or niche|type=Niche,Content pillar,Video|date:date|status=Idea,Scripting,Filming,Editing,Published|views:number|subscribers gained:number|engagement|lessons:area',
 Modelling:'Item|type=Goal,Portfolio,Digitals,Agency,Application,Casting,Photoshoot|date:date|status=Open,Applied,Booked,Done|contact|notes:area'},
Business:{Ideas:'Idea|problem:area|customers|offer|demand 1-5:number|willingness to pay 1-5:number|startup cost ease 1-5:number|profit potential 1-5:number|simplicity 1-5:number|my interest 1-5:number|revenue possibilities:area',
 Research:'Note|type=Competitor,Market observation,Startup cost,Experiment,Customer feedback,Decision|date:date|notes:area'},
Leisure:{'Reading list':'Book|author|genre|total pages:number|current page:number|status=Want to read,Reading,Completed,Paused|finished on:date|cover:image|notes and quotes:area',
 Activities:'Activity|date:date|category=Solo date,Social,Restaurant,Travel,Event,Hobby,Class,Creative,Weekend|location|estimated cost:number|status=Saved for later,Planned,Completed|photo:image|notes:area'},
Self:{Identity:'Entry|type=Who I am becoming,Values,Standards,Strengths,To improve,To experience,Femininity and style,Confidence and communication|notes:area',
 'Marriage and relationships':'Entry|type=Qualities,Non-negotiables,Expectations,Shared values,Healthy love,My contribution,Lessons|notes:area',
 'Workplace wellbeing':'Situation|date:date|type=Reflection,Anxiety trigger,Difficult interaction,Boundary,Relationship goal|what happened:area|healthier response:area'},
Vision:{Collections:'Title|collection=Spiritual life,Dream body,Beauty,Personal style,Career,Finances,Travel,Home,Relationships,Creative career|image:image'}}
export const sections=Object.keys(tabs).filter(k=>k!=='Beauty'&&k!=='Vision')
const calendar:Record<string,string>={Activities:'Activities',Fitness:'Health',Maintenance:'Beauty',Applications:'Work',Career:'Work','PhD exploration':'Learning',Substack:'Work',YouTube:'Work',Modelling:'Work',Goals:'Personal','Budgets and goals':'Financial deadlines'}
const shrink=(f:File)=>new Promise<string>((ok,no)=>{const i=new Image();i.onload=()=>{const s=Math.min(1,1200/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d')!.drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.82));URL.revokeObjectURL(i.src)};i.onerror=no;i.src=URL.createObjectURL(f)})
const csv=(name:string,rows:object[])=>{const keys=[...new Set(rows.flatMap(Object.keys))],q=(v:unknown)=>'"'+String(v??'').replace(/^([=+\-@])/,"'$1").replace(/"/g,'""')+'"';const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([[keys,...rows.map(r=>keys.map(k=>(r as Rec)[k]))].map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}));a.download=name+'.csv';a.click()}

function Collection({d,up,tab,spec}:P&{tab:string;spec:string}){
 const fields=spec.split('|').map((s,i)=>{const [a,o]=s.split('='),[label,type]=a.split(':');return {k:i?label:'name',label,type:type||'',opts:o?.split(',')}})
 const [edit,setEdit]=useState<Rec|null>(null),[q,setQ]=useState(''),[n,setN]=useState(0)
 const all=d.records[tab]||[],cycles=d.records.Cycles||[]
 const [only,setOnly]=useState(''),[sort,setSort]=useState('new'),key=fields.find(f=>f.k==='status')?'status':'type',choices=fields.find(f=>f.k===key)?.opts
 const list=all.filter(r=>(!only||r[key]===only)&&JSON.stringify({...r,image:'',photo:'',cover:''}).toLowerCase().includes(q.toLowerCase())).sort((a,b)=>sort==='az'?a.name.localeCompare(b.name):(sort==='new'?-1:1)*(a.date||'').localeCompare(b.date||''))
 const events=(r:Rec)=>{const date=r.deadline||r.date;if(!calendar[tab]||!date)return [];const w=+r['repeat every (weeks)']||0;return Array.from({length:w>0?6:1},(_,i)=>({id:`r-${r.id}-${i}`,text:r.name,date:plus(date,i*w*7),time:'',cat:calendar[tab]}))}
 const write=(r:Rec,remove?:boolean)=>up(d=>({records:{...d.records,[tab]:remove?d.records[tab].filter(x=>x.id!==r.id):[r,...(d.records[tab]||[]).filter(x=>x.id!==r.id)]},events:[...d.events.filter(e=>!e.id.startsWith(`r-${r.id}-`)),...(remove?[]:events(r))]}))
 const submit=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const r:Rec={...edit,id:edit?.id||crypto.randomUUID()};for(const [k,v] of new FormData(e.currentTarget)){if(typeof v==='string')r[k]=v.trim();else if(v.size)try{r[k]=await shrink(v)}catch{return alert('That image could not be read.')}}if(!r.name)return;write(r);setEdit(null);setN(n+1)}
 const month=today().slice(0,7),sum=(t:string)=>all.filter(r=>r.type===t&&r.date?.startsWith(month)).reduce((s,r)=>s+(+r.amount||0),0)
 const spent=(c:string)=>(d.records.Money||[]).filter(r=>r.type==='Expense'&&r.category===c&&r.date?.startsWith(month)).reduce((s,r)=>s+(+r.amount||0),0)
 return <>{tab==='Money'&&<div className="stats">{([['Income',sum('Income')],['Expenses',sum('Expense')],['Savings',sum('Savings')],['Remaining',sum('Income')-sum('Expense')-sum('Savings')]] as const).map(([l,v])=><div key={l}><b>₦{v.toLocaleString()}</b>{l} this month</div>)}<button onClick={()=>csv('finances',all)}>Export CSV</button></div>}
 {tab==='Annual vision'&&<label className="upload">Import aspirations file<input type="file" accept=".json" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{const x:Rec[]=JSON.parse(await f.text());if(!x.every(r=>r.id&&r.name))throw 0;up(d=>({records:{...d.records,[tab]:[...(d.records[tab]||[]).filter(r=>!x.some(y=>y.id===r.id)),...x]}}))}catch{alert('That is not an aspirations file.')}}}/></label>}
 {tab==='Reading list'&&<p>{all.filter(r=>r.status==='Completed'&&r['finished on']?.startsWith(today().slice(0,4))).length} books completed this year</p>}
 {tab==='Money'&&<div className="glass"><h2>Spending this month</h2>{!sum('Expense')&&<p>No expenses entered yet.</p>}{[...new Set(all.filter(r=>r.type==='Expense').map(r=>r.category))].filter(k=>spent(k)).map(k=><p key={k}>{k}: ₦{spent(k).toLocaleString()}<progress max={sum('Expense')} value={spent(k)}/></p>)}<h2>Six months</h2>{[5,4,3,2,1,0].map(i=>{const t=new Date(month+'-01');t.setUTCMonth(t.getUTCMonth()-i);const k=t.toISOString().slice(0,7),v=(y:string)=>all.filter(r=>r.type===y&&r.date?.startsWith(k)).reduce((s,r)=>s+(+r.amount||0),0);return <p key={k}>{k}: in ₦{v('Income').toLocaleString()}, out ₦{v('Expense').toLocaleString()}, saved ₦{v('Savings').toLocaleString()}</p>})}</div>}
 {tab==='100 Days of Praise'&&<p>Current run: {(()=>{const s=new Set(all.map(r=>r.date));let n=0,t=s.has(today())?today():plus(today(),-1);while(s.has(t)){n++;t=plus(t,-1)}return n})()} consecutive days</p>}
 {tab==='100 Days of Praise'&&<div className="glass"><h2>{Math.min(100,new Set(all.map(r=>r.date)).size)} of 100 days</h2><progress max={100} value={new Set(all.map(r=>r.date)).size}/></div>}
 <div>{edit&&<div className="veil"><form className="modal fields" key={(edit?.id||'new')+n} onSubmit={submit}>{fields.map(f=><label key={f.k}>{f.label}
  {f.type==='cycle'?<select name={f.k} defaultValue={edit?.[f.k]}>{cycles.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>:f.opts?<select name={f.k} defaultValue={edit?.[f.k]}>{f.opts.map(o=><option key={o}>{o}</option>)}</select>:f.type==='area'?<textarea name={f.k} defaultValue={edit?.[f.k]}/>:<input name={f.k} required={f.k==='name'||(f.k==='date'&&tab!=='Inspiration library'&&tab!=='Activities')} type={f.type==='image'?'file':f.type||'text'} accept={f.type==='image'?'image/*':undefined} step="any" defaultValue={f.type==='image'?undefined:edit?.[f.k]||(f.k==='date'?today():'')}/>}</label>)}
  <button>{edit.id?'Save changes':'Add'}</button><button type="button" onClick={()=>setEdit(null)}>Cancel</button></form></div>}
 <button className="primary" onClick={()=>setEdit({id:''} as Rec)}>+ Add new</button><input type="search" placeholder="Search" aria-label="Search" value={q} onChange={e=>setQ(e.target.value)}/><div className="tools">{choices&&<select aria-label="Filter" value={only} onChange={e=>setOnly(e.target.value)}><option value="">All</option>{choices.map(o=><option key={o}>{o}</option>)}</select>}<select aria-label="Sort" value={sort} onChange={e=>setSort(e.target.value)}><option value="new">Newest</option><option value="old">Oldest</option><option value="az">A to Z</option></select></div>{!list.length&&<p>Nothing here yet.</p>}
  <div className="cards">{list.map(r=><article className="glass" key={r.id}>{(r.image||r.photo||r.cover)&&<img className="shot" src={r.image||r.photo||r.cover} alt={r.name}/>}<h2>{r.name}</h2>
   <small>{[r.date,r.type,r.category,r.collection,r.meal,r.status,r.amount&&'₦'+(+r.amount).toLocaleString(),r['progress %']&&r['progress %']+'%'].filter(Boolean).join(' · ')}</small>
   {r.type==='Monthly budget'&&<p>₦{spent(r.category).toLocaleString()} spent this month<progress max={+r.amount||1} value={spent(r.category)}/></p>}
   {+r['total pages']>0&&<p>{Math.min(100,Math.round((+r['current page']||0)/+r['total pages']*100))}% read<progress max={+r['total pages']} value={+r['current page']||0}/></p>}
   {r['ingredients (one per line)']&&<button onClick={()=>up(d=>({records:{...d.records,Groceries:[...r['ingredients (one per line)'].split('\n').filter(s=>s.trim()).map(s=>({id:crypto.randomUUID(),name:s.trim(),status:'To buy',category:'Pantry',date:today()})),...(d.records.Groceries||[])]}}))}>Add ingredients to groceries</button>}
   {tab==='Ideas'&&<p>Your scores: {fields.filter(f=>f.k.includes('1-5')).map(f=>`${f.k.replace(' 1-5','')} ${r[f.k]||'–'}`).join(', ')}</p>}
   {fields.some(f=>f.type==='area'&&r[f.k])&&<details><summary>Details</summary>{fields.filter(f=>f.type==='area'&&r[f.k]).map(f=><p key={f.k}><b>{f.label}:</b> {r[f.k]}</p>)}</details>}
   <div className="tools">{fields.find(f=>f.k==='status')&&<select aria-label="Status" value={r.status} onChange={e=>write({...r,status:e.target.value})}>{fields.find(f=>f.k==='status')!.opts!.map(o=><option key={o}>{o}</option>)}</select>}<button onClick={()=>setEdit(r)}>Edit</button><button onClick={()=>confirm('Delete this entry?')&&write(r,true)}>Delete</button></div></article>)}</div></div></>}

export function Section({d,up,name,bare}:P&{name:string;bare?:boolean}){
 const names=[...(name==='12 Week Year'?['Scorecard']:[]),...Object.keys(tabs[name])]
 const [tab,setTab]=useState(names[0])
 return <>{!bare&&<h1>{name==='Self'?'Personal growth':name}</h1>}<div className="tools">{names.map(t=><button key={t} className={t===tab?'sel':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
 {tab==='Scorecard'?<Score d={d} up={up}/>:<Collection key={tab} d={d} up={up} tab={tab} spec={tabs[name][tab]}/>}</>}

export function current(d:Data){const all=[...(d.records.Cycles||[])].reverse(),t=today(),c=[...all].reverse().find(c=>c.status!=='Archived'&&c.date<=t)||all[all.length-1]
 const week=c?Math.min(13,Math.max(1,Math.floor((Date.parse(t)-Date.parse(c.date))/6048e5)+1)):1
 const of=(x:Rec|undefined,w:number)=>d.actions.filter(a=>a.week===w&&(a.cycle===x?.id||(!a.cycle&&x?.id===all[0]?.id)))
 return {all,c,week,of}}
const pct=(l:{done:boolean}[])=>l.length?Math.round(l.filter(a=>a.done).length/l.length*100):0

function Score({d,up}:P){
 const {all,c,week,of}=current(d),[id,setId]=useState(c?.id),[pick,setW]=useState(0)
 const cy=all.find(x=>x.id===id)||c,w=pick||Math.min(12,week),list=of(cy,w),goals=(d.records.Goals||[]).filter(g=>g.cycle===cy?.id)
 if(!cy)return <div className="glass">Add your first cycle under the Cycles tab to start scoring.</div>
 const total=Array.from({length:12},(_,i)=>of(cy,i+1)).flat()
 return <section className="glass"><select aria-label="Cycle" value={cy.id} onChange={e=>setId(e.target.value)}>{all.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select><p>{cy.date} to {plus(cy.date,83)}, then a review week. Cycle score {pct(total)}%.</p>
 <div className="bars">{Array.from({length:12},(_,i)=><button key={i} className={w===i+1?'sel':''} onClick={()=>setW(i+1)} aria-label={`Week ${i+1}, ${pct(of(cy,i+1))}%`}><i style={{height:pct(of(cy,i+1))+'%'}}/>{i+1}</button>)}</div>
 <h2>Week {w}: {pct(list)}% executed</h2><p>{list.filter(a=>a.done).length} of {list.length} commitments complete</p>
 {list.map(a=><div className="row" key={a.id}><label><input type="checkbox" checked={a.done} onChange={()=>up(d=>({actions:d.actions.map(y=>y.id===a.id?{...y,done:!y.done}:y)}))}/> {a.text} <small>{goals.find(g=>g.id===a.goal)?.name}</small></label><button aria-label="Delete" onClick={()=>confirm('Delete?')&&up(d=>({actions:d.actions.filter(y=>y.id!==a.id)}))}>×</button></div>)}
 <form className="add" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),text=String(f.get('t')).trim();if(text){up(d=>({actions:[...d.actions,{id:crypto.randomUUID(),text,week:w,done:false,cycle:cy.id,goal:String(f.get('g'))}]}));e.currentTarget.reset()}}}><input name="t" placeholder="Weekly commitment" aria-label="Commitment"/><select name="g" aria-label="Goal"><option value="">No goal</option>{goals.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select><button>Add</button></form>
 {w>1&&!list.length&&<button onClick={()=>up(d=>({actions:[...d.actions,...of(cy,w-1).map(a=>({...a,id:crypto.randomUUID(),week:w,done:false,cycle:cy.id}))]}))}>Repeat last week’s commitments</button>}
 <h2>Cycle review summary</h2>{['Achieved','Partially achieved','Not achieved','In progress','Not started'].map(s=>{const l=goals.filter(g=>g.status===s);return l.length?<p key={s}><b>{s}:</b> {l.map(g=>g.name).join(', ')}</p>:null})}{[...new Set(goals.map(g=>g.category))].map(k=><p key={k}>{k}: {pct(total.filter(a=>goals.find(g=>g.id===a.goal)?.category===k))}% executed</p>)}
 {goals.map(g=>{const l=total.filter(a=>a.goal===g.id);return <p key={g.id}>{g.name}: {pct(l)}% of commitments done, outcome {g['progress %']||0}%<progress max={100} value={pct(l)}/></p>})}</section>}

export function Overview({d}:{d:Data}){
 const {c,week,of}=current(d),t=today(),r=d.records,recent=(k:string,ok:(x:Rec)=>boolean=()=>true)=>(r[k]||[]).filter(x=>x.date>plus(t,-7)&&x.date<=t&&ok(x)).length
 const due=d.tasks.filter(x=>x.date===t&&!x.done),goals=(r.Goals||[]).filter(g=>g.cycle===c?.id&&g.status!=='Achieved')
 return <div className="grid"><section className="glass"><h2>{c?c.name:'Your 12 weeks'}</h2>{c?<><p>Week {week>12?'13 (review)':week} · {Math.max(0,Math.round((Date.parse(plus(c.date,83))-Date.parse(t))/864e5))} days left · {pct(of(c,week))}% this week</p>{goals.map(g=><p key={g.id}>{g.name}<progress max={100} value={+g['progress %']||0}/></p>)}</>:<p>Create a cycle in 12 Week Year.</p>}</section>
 <section className="glass"><h2>Tasks due today</h2>{!due.length&&<p>Nothing due.</p>}{due.map(x=><p key={x.id}>{x.text}</p>)}</section>
 <section className="glass"><h2>This week</h2><h3>Wins</h3>{of(c,week).filter(a=>a.done).map(a=><p key={a.id}>{a.text}</p>)}<h3>Needs attention</h3>{of(c,week).filter(a=>!a.done).map(a=><p key={a.id}>{a.text}</p>)}{d.tasks.filter(x=>!x.done&&x.date<t&&!x.date.startsWith('W')).slice(0,5).map(x=><p key={x.id}>Overdue: {x.text}</p>)}</section>
 <section className="glass"><h2>Last seven days</h2>{[['Praise and prayer',recent('100 Days of Praise')+recent('Prayer')],['Workouts done',recent('Fitness',x=>x.status==='Done')],['Meals eaten',recent('Meals',x=>x.status==='Eaten'&&x.meal!=='Water')],['Articles published',recent('Substack',x=>x.status==='Published')],['Beauty care done',recent('Maintenance',x=>x.status==='Done')],['Career entries',recent('Career')+recent('Applications')]].map(([l,v])=><div className="row" key={l}><span>{l}</span><b>{v}</b></div>)}</section></div>}

export const due=(h:{on?:number[]},date=today())=>!h.on?.length||h.on.includes(new Date(date).getUTCDay())
export function Habits({d,up}:P){
 const t=today(),week=[6,5,4,3,2,1,0].map(i=>plus(t,-i))
 const patch=(id:string,p:object)=>up(d=>({habits:d.habits.map(h=>h.id===id?{...h,...p}:h)}))
 return <><h1>Habits</h1><p>Choose days for each habit; none chosen means every day. Reminder times show here and on Home only.</p><form className="add" onSubmit={e=>{e.preventDefault();const text=String(new FormData(e.currentTarget).get('t')).trim();if(text){up(d=>({habits:[...d.habits,{id:crypto.randomUUID(),text,days:[]}]}));e.currentTarget.reset()}}}><input name="t" placeholder="New habit" aria-label="New habit"/><button>Add</button></form>
 <div className="grid">{d.habits.map(h=><section className="glass" key={h.id}><h2>{h.text}</h2><div className="tools">{['Su','Mo','Tu','We','Th','Fr','Sa'].map((n,i)=><button key={n} className={h.on?.includes(i)?'sel':''} onClick={()=>patch(h.id,{on:h.on?.includes(i)?h.on.filter(x=>x!==i):[...(h.on||[]),i]})}>{n}</button>)}<input type="time" aria-label="Reminder" value={h.time||''} onChange={e=>patch(h.id,{time:e.target.value})}/></div>
 <div className="tools">{week.map(x=><label key={x}><input type="checkbox" checked={h.days.includes(x)} onChange={()=>patch(h.id,{days:h.days.includes(x)?h.days.filter(y=>y!==x):[...h.days,x]})}/>{x.slice(8)}</label>)}</div>
 <p>{h.days.filter(x=>x>plus(t,-30)).length} completions in 30 days, {h.days.length} in total</p><button onClick={()=>confirm('Delete this habit?')&&up(d=>({habits:d.habits.filter(x=>x.id!==h.id)}))}>Delete</button></section>)}</div></>}
export function WeekNotes({d,up,mon}:P&{mon:string}){
 const r=(d.records['Week notes']||[]).find(x=>x.id===mon),{of,all}=current(d)
 const c=all.filter(x=>x.date<=plus(mon,6)).pop(),l=c?of(c,Math.floor((Date.parse(mon)-Date.parse(c.date))/6048e5)+1):[]
 const set=(k:string,v:string)=>up(d=>({records:{...d.records,'Week notes':[...(d.records['Week notes']||[]).filter(x=>x.id!==mon),{...r,id:mon,name:mon,[k]:v}]}}))
 return <section className="glass fields" key={mon}><label>weekly theme<input defaultValue={r?.theme} onBlur={e=>set('theme',e.target.value)}/></label><label>weekly notes<textarea defaultValue={r?.notes} onBlur={e=>set('notes',e.target.value)}/></label><p>Commitments: {l.filter(a=>a.done).length} of {l.length}{l.length>0&&` (${Math.round(l.filter(a=>a.done).length/l.length*100)}%)`}</p>{l.map(a=><label key={a.id}><input type="checkbox" checked={a.done} onChange={()=>up(d=>({actions:d.actions.map(y=>y.id===a.id?{...y,done:!y.done}:y)}))}/> {a.text}</label>)}{d.habits.map(h=><p key={h.id}>{h.text}: {h.days.filter(x=>x>=mon&&x<=plus(mon,6)).length} this week</p>)}</section>}

export function Water({d,up}:P){
 const t=today(),n=+((d.records.Water||[]).find(x=>x.id===t)?.glasses||0)
 const set=(v:number)=>up(d=>({records:{...d.records,Water:[...(d.records.Water||[]).filter(x=>x.id!==t),{id:t,name:t,glasses:String(v)}]}}))
 return <div className="water"><div>{[1,2,3,4,5,6,7,8].map(i=><button key={i} className={i<=n?'full-drop':''} aria-label={`${i} glasses`} onClick={()=>set(i===n?i-1:i)}/>)}</div>Water, {n} of 8 glasses</div>}
