import {createRoot} from 'react-dom/client'
import {useEffect,useState,FormEvent,PointerEvent} from 'react'
import {Moon,Sun,Trash2} from 'lucide-react'
import {Data,load,save,valid,empty} from './db'
import {Planner,Month} from './calendar'
import {Studio} from './studio'
import {Section,Overview,Water,sections,Habits,due} from './modules'
import '@fontsource-variable/outfit'
import './style.css'

const day=(d=new Date())=>d.toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'})
const id=()=>crypto.randomUUID()
const pages=['Home','Weekly Planner','Monthly Calendar','Beauty Studio','Habits',...sections,'Vision Board','Journal','Settings']
const slug=(p:string)=>p==='Home'?'/':'/'+p.toLowerCase().replace(/ /g,'-')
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
 const [view,setView]=useState('Today')
 const [,tick]=useState(0);useEffect(()=>{const i=setInterval(()=>tick(n=>n+1),30000);return ()=>clearInterval(i)},[])
 const t=day(),h=+new Intl.DateTimeFormat('en',{hour:'numeric',hourCycle:'h23',timeZone:'Africa/Lagos'}).format(new Date())
 const p=d.priorities.filter(x=>x.date===t),ev=d.events.filter(x=>x.date>=t).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,5)
 return <><header className="hero"><h1>Good {h<12?'morning':h<17?'afternoon':'evening'}, Esther.</h1><p>{new Date().toLocaleDateString('en-GB',{dateStyle:'full',timeZone:'Africa/Lagos'})} · {new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Lagos'})}</p></header>
 <div className="rings">{([['Priorities',p.filter(x=>x.done).length,p.length],['Habits',d.habits.filter(x=>due(x)&&x.days.includes(t)).length,d.habits.filter(x=>due(x)).length],['Tasks',d.tasks.filter(x=>x.date===t&&x.done).length,d.tasks.filter(x=>x.date===t).length]] as const).map(([l,v,n])=><div className="ring" key={l} style={{'--p':n?v/n*100:0} as object}><i>{v}/{n}</i>{l}</div>)}<Water d={d} up={up}/></div>
 <div className="tools seg">{['Today','Progress'].map(v=><button key={v} className={v===view?'sel':''} onClick={()=>setView(v)}>{v}</button>)}</div>
 {view==='Today'?<div className="grid"><section className="glass"><h2>Today’s three</h2><progress max={3} value={p.filter(x=>x.done).length}/>
  {p.map(x=><div className="row" key={x.id}><Star on={x.done} label={x.text} flip={()=>up(d=>({priorities:d.priorities.map(y=>y.id===x.id?{...y,done:!y.done}:y)}))}/><Del on={()=>up(d=>({priorities:d.priorities.filter(y=>y.id!==x.id)}))}/></div>)}
  {p.length<3&&<Add label="Add a priority" onAdd={text=>up(d=>({priorities:[...d.priorities,{id:id(),text,date:t}]}))}/>}</section>
 <Note d={d} up={up}/>
 <section className="glass"><h2>Coming up</h2>{!ev.length&&<p>Your calendar is clear.</p>}{ev.map(x=><div className="row" key={x.id}><span>{x.date===t?'Today':x.date} {x.time} · {x.text}</span><Del on={()=>up(d=>({events:d.events.filter(y=>y.id!==x.id)}))}/></div>)}<Add time label="Add an event today" onAdd={(text,time)=>up(d=>({events:[...d.events,{id:id(),text,time,date:t}]}))}/></section>
 <section className="glass"><h2>Daily habits</h2>{d.habits.filter(h=>due(h)).map(x=><div className="row" key={x.id}><Star on={x.days.includes(t)} label={`${x.time||''} ${x.text} (${x.days.length} days)`} flip={()=>up(d=>({habits:d.habits.map(y=>y.id===x.id?{...y,days:y.days.includes(t)?y.days.filter(z=>z!==t):[...y.days,t]}:y)}))}/><Del on={()=>up(d=>({habits:d.habits.filter(y=>y.id!==x.id)}))}/></div>)}<Add label="Add a habit" onAdd={text=>up(d=>({habits:[...d.habits,{id:id(),text,days:[]}]}))}/></section></div>:<Overview d={d}/>}</>}

function Board({d,up}:{d:Data;up:Up}){
 const [full,setFull]=useState(''),[zoom,setZoom]=useState(false)
 const pickFiles=(fs:FileList|null)=>Array.from(fs||[]).forEach(f=>{const r=new FileReader();r.onload=()=>up(d=>({boards:[...d.boards,{id:id(),src:String(r.result)}]}));r.readAsDataURL(f)})
 return <><h1>Vision board</h1><label className="upload">Upload images<input type="file" accept="image/*" multiple onChange={e=>pickFiles(e.target.files)}/></label>
 <div className="boards">{d.boards.map(b=><figure key={b.id}><img src={b.src} alt="Vision board" onClick={()=>setFull(b.src)}/><button onClick={()=>up(d=>{const a=[...d.boards],i=a.findIndex(x=>x.id===b.id);if(i>0)[a[i-1],a[i]]=[a[i],a[i-1]];return {boards:a}})}>Move earlier</button><Del on={()=>up(d=>({boards:d.boards.filter(x=>x.id!==b.id)}))}/></figure>)}</div>
 {full&&<div className="full"><div><button onClick={()=>setZoom(!zoom)}>{zoom?'Fit to screen':'Zoom in'}</button><button onClick={()=>{setFull('');setZoom(false)}}>Close</button></div><img className={zoom?'zoom':''} src={full} alt="Vision board full screen"/></div>}</>}

function App(){
 const [d,setD]=useState<Data|null>(null),[err,setErr]=useState(''),[path,setPath]=useState(location.pathname)
 const [dark,setDark]=useState(pref('dark','')),[shut,setShut]=useState<string[]>([])
 useEffect(()=>{const f=(e:globalThis.PointerEvent)=>{const c=(e.target as Element).closest?.('.glass') as HTMLElement|null;if(!c)return;const r=c.getBoundingClientRect();c.style.setProperty('--x',e.clientX-r.left+'px');c.style.setProperty('--y',e.clientY-r.top+'px')};addEventListener('pointermove',f);return ()=>removeEventListener('pointermove',f)},[])
 useEffect(()=>{load().then(setD,()=>setErr('Your browser blocked local storage. Nothing has been changed.'));onpopstate=()=>setPath(location.pathname)},[])
 useEffect(()=>{if(d)save(d).catch(()=>setErr('That change could not be saved. Download a backup now.'))},[d])
 useEffect(()=>{document.documentElement.dataset.dark=dark;try{localStorage.setItem('dark',dark)}catch{}},[dark])
 const up:Up=f=>setD(d=>d&&{...d,...f(d)})
 const backup=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download=`sanctuary-backup-${day()}.json`;a.click()}
 const restore=async(f?:File)=>{if(!f)return;try{const x=JSON.parse(await f.text());if(!valid(x))throw 0;if(confirm('Replace everything here with this backup?'))setD({...empty,...x})}catch{setErr('That file is not a Sanctuary backup.')}}
 const page=pages.find(p=>slug(p)===path)||'Home'
 const go=(p:string)=>{history.pushState(null,'',slug(p));setPath(slug(p));scrollTo(0,0)}
 const groups:[string,string[]][]=[['Today',['Home']],['Plan',['Weekly Planner','Monthly Calendar','12 Week Year','Habits']],['Life',['Beauty Studio','Spirit','Wellness','Leisure']],['Grow',['Career and Money','Creative','Business']],['Me',['Self','Vision Board','Journal','Settings']]]
 return <> <nav><b>Esther’s Sanctuary</b><input list="pages" placeholder="Jump to…" aria-label="Jump to a page" onChange={e=>{const v=e.target.value;if(pages.includes(v)){go(v);e.target.value='';e.target.blur()}}}/><datalist id="pages">{pages.map(p=><option key={p} value={p}/>)}</datalist>
 {groups.map(([g,l])=><div className="group" key={g}><button className="label" aria-expanded={!shut.includes(g)} onClick={()=>setShut(shut.includes(g)?shut.filter(y=>y!==g):[...shut,g])}>{g}</button>{!shut.includes(g)&&l.map(p=><button key={p} className={p===page?'sel':''} onClick={()=>go(p)}>{p}</button>)}</div>)}</nav>
  <button className="mode" aria-label="Toggle dark mode" onClick={()=>setDark(dark?'':'1')}>{dark?<Sun/>:<Moon/>}</button>
 <main key={page}>{err&&<p role="alert">{err}</p>}{d&&(page==='Home'?<Home d={d} up={up}/>:page==='Beauty Studio'?<><Studio d={d} up={up}/><Section name="Beauty" bare d={d} up={up}/></>:page==='Weekly Planner'?<Planner d={d} up={up}/>:page==='Monthly Calendar'?<Month d={d} up={up}/>:page==='Habits'?<Habits d={d} up={up}/>:sections.includes(page)?<Section key={page} name={page} d={d} up={up}/>:page==='Vision Board'?<><Board d={d} up={up}/><Section name="Vision" bare d={d} up={up}/></>:page==='Journal'?<><h1>Journal</h1>{!d.answers.length&&<p>Answer today’s question on Home to begin.</p>}{d.answers.map(x=><article className="glass" key={x.date}><h2>{x.q}</h2><small>{x.date}</small><p>{x.a}</p></article>)}</>:
 <><h1>Settings</h1><section className="glass"><h2>Your data</h2><p>Everything stays in this browser, so back it up often.</p><button onClick={backup}>Download backup</button><label className="upload">Restore backup<input type="file" accept=".json" onChange={e=>{restore(e.target.files?.[0]);e.target.value=''}}/></label><button onClick={()=>confirm('Permanently clear all your data?')&&setD(empty)}>Clear all data</button></section></>)}</main></>}
createRoot(document.getElementById('root')!).render(<App/>)
