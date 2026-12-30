import {createRoot} from 'react-dom/client'
import {useEffect,useState,FormEvent,PointerEvent} from 'react'
import {Moon,Sun,Trash2} from 'lucide-react'
import {Data,load,save,valid,empty} from './db'
import {Planner,Month} from './calendar'
import {Studio} from './studio'
import './style.css'

const day=(d=new Date())=>d.toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'})
const id=()=>crypto.randomUUID()
const pages=['Home','Weekly Planner','Monthly Calendar','12 Week Year','Beauty Studio','Vision Board','Journal','Settings']
const slug=(p:string)=>p==='Home'?'/':'/'+p.toLowerCase().replace(/ /g,'-')
const themes={giraffe:'Giraffe & pink',zebra:'Zebra & teal',leopard:'Leopard & vanilla',fawn:'Bambi & mauve'}
const questions=['What would you do this week if you trusted yourself more?','Which value did you honour today?','What feeling have you been avoiding?','Who makes you feel most like yourself?','What are you quietly proud of?','What does a purposeful day look like to you?','Where are you ready to take up more space?','What ambition deserves a first small step?','What has brought you peace lately?','Which experience changed how you see yourself?','What do you need to stop apologising for?']
const pref=(k:string,f:string)=>{try{return localStorage.getItem(k)||f}catch{return f}}
type Up=(f:(d:Data)=>Partial<Data>)=>void

function Add({label,time,onAdd}:{label:string;time?:boolean;onAdd:(t:string,at:string)=>void}){
 const submit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const f=new FormData(e.currentTarget),t=String(f.get('t')).trim();if(t){onAdd(t,String(f.get('at')||''));e.currentTarget.reset()}}
 return <form className="add" onSubmit={submit}><input name="t" placeholder={label} aria-label={label}/>{time&&<input type="time" name="at" aria-label="Time"/>}<button>Add</button></form>}
const Del=({on}:{on:()=>void})=><button className="del" aria-label="Delete" onClick={()=>confirm('Delete this?')&&on()}><Trash2 size={15}/></button>
const Star=({on,label,flip}:{on?:boolean;label:string;flip:()=>void})=><button className={'star'+(on?' on':'')} aria-pressed={!!on} onClick={flip}><i>{on?'★':'☆'}</i>{label}</button>

function Note({d,up}:{d:Data;up:Up}){
 const today=day(),q=questions[Math.floor(Date.parse(today)/864e5)%questions.length]
 const [a,setA]=useState(d.answers.find(x=>x.date===today)?.a||'')
 const tilt=(e:PointerEvent<HTMLDivElement>)=>{const r=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty('--r',((e.clientX-r.left)/r.width-.5)*7+'deg')}
 return <div className="near" onPointerMove={tilt} onPointerDown={tilt} onPointerLeave={e=>e.currentTarget.style.removeProperty('--r')}><section className="note"><span className="clip"/><h2>{q}</h2><textarea rows={4} value={a} onChange={e=>setA(e.target.value)} aria-label="Your answer"/><button disabled={!a.trim()} onClick={()=>up(d=>({answers:[{date:today,q,a},...d.answers.filter(x=>x.date!==today)]}))}>{d.answers.some(x=>x.date===today&&x.a===a)?'Saved':'Save answer'}</button></section></div>}

function Home({d,up}:{d:Data;up:Up}){
 const t=day(),h=+new Intl.DateTimeFormat('en',{hour:'numeric',hourCycle:'h23',timeZone:'Africa/Lagos'}).format(new Date())
 const p=d.priorities.filter(x=>x.date===t),ev=d.events.filter(x=>x.date>=t).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,5)
 const wk=d.actions.filter(a=>a.week===Math.min(12,Math.max(1,Math.floor((Date.parse(t)-Date.parse(d.cycle||t))/6048e5)+1)))
 return <><header className="hero"><h1>Good {h<12?'morning':h<17?'afternoon':'evening'}, Esther.</h1><p>{new Date().toLocaleDateString('en-GB',{dateStyle:'full',timeZone:'Africa/Lagos'})}</p></header>
 <div className="stats">{[[`${p.filter(x=>x.done).length}/${p.length}`,'priorities'],[`${d.habits.filter(x=>x.days.includes(t)).length}/${d.habits.length}`,'habits today'],[wk.length?Math.round(wk.filter(a=>a.done).length/wk.length*100)+'%':'–','week score'],[d.events.filter(x=>x.date===t).length,'events today']].map(([v,l])=><div key={l}><b>{v}</b>{l}</div>)}</div>
 <div className="grid"><section className="glass"><h2>Today’s three</h2><progress max={3} value={p.filter(x=>x.done).length}/>
  {p.map(x=><div className="row" key={x.id}><Star on={x.done} label={x.text} flip={()=>up(d=>({priorities:d.priorities.map(y=>y.id===x.id?{...y,done:!y.done}:y)}))}/><Del on={()=>up(d=>({priorities:d.priorities.filter(y=>y.id!==x.id)}))}/></div>)}
  {p.length<3&&<Add label="Add a priority" onAdd={text=>up(d=>({priorities:[...d.priorities,{id:id(),text,date:t}]}))}/>}</section>
 <Note d={d} up={up}/>
 <section className="glass"><h2>Coming up</h2>{!ev.length&&<p>Your calendar is clear.</p>}{ev.map(x=><div className="row" key={x.id}><span>{x.date===t?'Today':x.date} {x.time} · {x.text}</span><Del on={()=>up(d=>({events:d.events.filter(y=>y.id!==x.id)}))}/></div>)}<Add time label="Add an event today" onAdd={(text,time)=>up(d=>({events:[...d.events,{id:id(),text,time,date:t}]}))}/></section>
 <section className="glass"><h2>Daily habits</h2>{d.habits.map(x=><div className="row" key={x.id}><Star on={x.days.includes(t)} label={`${x.text} (${x.days.length} days)`} flip={()=>up(d=>({habits:d.habits.map(y=>y.id===x.id?{...y,days:y.days.includes(t)?y.days.filter(z=>z!==t):[...y.days,t]}:y)}))}/><Del on={()=>up(d=>({habits:d.habits.filter(y=>y.id!==x.id)}))}/></div>)}<Add label="Add a habit" onAdd={text=>up(d=>({habits:[...d.habits,{id:id(),text,days:[]}]}))}/></section></div></>}

function Year({d,up}:{d:Data;up:Up}){
 const now=d.cycle?Math.min(12,Math.max(1,Math.floor((Date.parse(day())-Date.parse(d.cycle))/6048e5)+1)):1
 const [pick,setW]=useState(0),w=pick||now,list=d.actions.filter(a=>a.week===w)
 const score=(n:number)=>{const l=d.actions.filter(a=>a.week===n);return l.length?Math.round(l.filter(a=>a.done).length/l.length*100):0}
 return <><h1>My 12 week year</h1><section className="glass"><label>Cycle starts <input type="date" value={d.cycle} onChange={e=>up(()=>({cycle:e.target.value}))}/></label>
 <div className="bars">{Array.from({length:12},(_,i)=><button key={i} className={w===i+1?'sel':''} onClick={()=>setW(i+1)} aria-label={`Week ${i+1}, ${score(i+1)}%`}><i style={{height:score(i+1)+'%'}}/>{i+1}</button>)}</div>
 <h2>Week {w}: {score(w)}% executed</h2><p>{list.filter(a=>a.done).length} of {list.length} lead actions complete</p>
 {list.map(x=><div className="row" key={x.id}><Star on={x.done} label={x.text} flip={()=>up(d=>({actions:d.actions.map(y=>y.id===x.id?{...y,done:!y.done}:y)}))}/><Del on={()=>up(d=>({actions:d.actions.filter(y=>y.id!==x.id)}))}/></div>)}
 <Add label="Add a lead action" onAdd={text=>up(d=>({actions:[...d.actions,{id:id(),text,week:w,done:false}]}))}/></section></>}

function Board({d,up}:{d:Data;up:Up}){
 const [full,setFull]=useState(''),[zoom,setZoom]=useState(false)
 const pickFiles=(fs:FileList|null)=>Array.from(fs||[]).forEach(f=>{const r=new FileReader();r.onload=()=>up(d=>({boards:[...d.boards,{id:id(),src:String(r.result)}]}));r.readAsDataURL(f)})
 return <><h1>Vision board</h1><label className="upload">Upload images<input type="file" accept="image/*" multiple onChange={e=>pickFiles(e.target.files)}/></label>
 <div className="boards">{d.boards.map(b=><figure key={b.id}><img src={b.src} alt="Vision board" onClick={()=>setFull(b.src)}/><Del on={()=>up(d=>({boards:d.boards.filter(x=>x.id!==b.id)}))}/></figure>)}</div>
 {full&&<div className="full"><div><button onClick={()=>setZoom(!zoom)}>{zoom?'Fit to screen':'Zoom in'}</button><button onClick={()=>{setFull('');setZoom(false)}}>Close</button></div><img className={zoom?'zoom':''} src={full} alt="Vision board full screen"/></div>}</>}

function App(){
 const [d,setD]=useState<Data|null>(null),[err,setErr]=useState(''),[path,setPath]=useState(location.pathname)
 const [theme,setTheme]=useState(pref('theme2','leopard')),[dark,setDark]=useState(pref('dark','')),[loud,setLoud]=useState(pref('loud',''))
 useEffect(()=>{load().then(setD,()=>setErr('Your browser blocked local storage. Nothing has been changed.'));onpopstate=()=>setPath(location.pathname)},[])
 useEffect(()=>{if(d)save(d).catch(()=>setErr('That change could not be saved. Download a backup now.'))},[d])
 useEffect(()=>{Object.assign(document.documentElement.dataset,{theme,dark,loud});try{Object.entries({theme2:theme,dark,loud}).forEach(([k,v])=>localStorage.setItem(k,v))}catch{}},[theme,dark,loud])
 const up:Up=f=>setD(d=>d&&{...d,...f(d)})
 const backup=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download=`sanctuary-backup-${day()}.json`;a.click()}
 const restore=async(f?:File)=>{if(!f)return;try{const x=JSON.parse(await f.text());if(!valid(x))throw 0;if(confirm('Replace everything here with this backup?'))setD({...empty,...x})}catch{setErr('That file is not a Sanctuary backup.')}}
 const page=pages.find(p=>slug(p)===path)||'Home'
 return <> <nav><b>Esther’s Sanctuary</b>{pages.map(p=><button key={p} className={p===page?'sel':''} onClick={()=>{history.pushState(null,'',slug(p));setPath(slug(p))}}>{p}</button>)}</nav>
 <div className="styles" role="group" aria-label="Style">{Object.entries(themes).map(([k,v])=><button key={k} title={v} aria-label={v} aria-pressed={theme===k} style={{backgroundImage:`url(/${k}.jpg)`}} onClick={()=>setTheme(k)}/>)}</div>
 <button className="mode" aria-label="Toggle dark mode" onClick={()=>setDark(dark?'':'1')}>{dark?<Sun/>:<Moon/>}</button>
 <main key={page}>{err&&<p role="alert">{err}</p>}{d&&(page==='Home'?<Home d={d} up={up}/>:page==='Beauty Studio'?<Studio d={d} up={up}/>:page==='Weekly Planner'?<Planner d={d} up={up}/>:page==='Monthly Calendar'?<Month d={d} up={up}/>:page==='12 Week Year'?<Year d={d} up={up}/>:page==='Vision Board'?<Board d={d} up={up}/>:page==='Journal'?<><h1>Journal</h1>{!d.answers.length&&<p>Answer today’s question on Home to begin.</p>}{d.answers.map(x=><article className="glass" key={x.date}><h2>{x.q}</h2><small>{x.date}</small><p>{x.a}</p></article>)}</>:
 <><h1>Settings</h1><section className="glass"><h2>Style studio</h2>{Object.entries(themes).map(([k,v])=><button key={k} className={'swatch'+(theme===k?' sel':'')} style={{backgroundImage:`url(/${k}.jpg)`}} onClick={()=>setTheme(k)}><span>{v}</span></button>)}<p><button onClick={()=>setLoud(loud?'':'1')}>Patterns: {loud?'expressive':'understated'}</button></p></section>
 <section className="glass"><h2>Your data</h2><p>Everything stays in this browser, so back it up often.</p><button onClick={backup}>Download backup</button><label className="upload">Restore backup<input type="file" accept=".json" onChange={e=>{restore(e.target.files?.[0]);e.target.value=''}}/></label><button onClick={()=>confirm('Permanently clear all your data?')&&setD(empty)}>Clear all data</button></section></>)}</main></>}
createRoot(document.getElementById('root')!).render(<App/>)
