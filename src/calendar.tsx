import {useState,useRef,useEffect,FormEvent,PointerEvent as PE} from 'react'
import {Data,Item} from './db'
import {WeekNotes} from './modules'
type Up=(f:(d:Data)=>Partial<Data>)=>void
type P={d:Data;up:Up}
const colors:Record<string,string>={Personal:'#8d5570',Work:'#0d7377',Beauty:'#c02f74',Health:'#4f7a46',Social:'#a85b16',Activities:'#6b4fa0',Learning:'#2f5f9e','Financial deadlines':'#7a1b1b'}
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'})
const add=(s:string,n:number)=>new Date(Date.parse(s)+n*864e5).toISOString().slice(0,10)
const monday=(s:string)=>add(s,-((new Date(s).getUTCDay()+6)%7))
const fmt=(s:string,o:Intl.DateTimeFormatOptions)=>new Date(s).toLocaleDateString('en-GB',{...o,timeZone:'UTC'})
const mins=(t:string)=>+t.slice(0,2)*60+ +t.slice(3)
const clock=(m:number)=>{m=Math.max(0,Math.min(1439,m));return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
const length=(e:Item)=>e.end?mins(e.end)-mins(e.time!):60
const color=(e:Item)=>e.color||colors[e.cat||'Personal']||'#6e5a4e'
const blank=(date:string,time=''):Item=>({id:crypto.randomUUID(),text:'',date,time,end:time&&clock(mins(time)+60),cat:'Personal'})
const put=(up:Up,e:Item)=>up(d=>({events:[...d.events.filter(x=>x.id!==e.id),e]}))

function Modal({e,up,close}:{e:Item;up:Up;close:()=>void}){
 const [v,set]=useState(e),[err,setErr]=useState('')
 const save=(ev:FormEvent)=>{ev.preventDefault();if(!v.text.trim())return setErr('Give the event a title.');if(v.time&&v.end&&v.end<=v.time)return setErr('End time must be after the start.');put(up,v);const f=new FormData(ev.currentTarget as HTMLFormElement),r=f.get('repeat'),n=Math.min(52,+(f.get('times')||0));if(r)for(let i=1;i<n;i++){const t=new Date(v.date);if(r==='month'){t.setUTCDate(1);t.setUTCMonth(t.getUTCMonth()+i);t.setUTCDate(Math.min(+v.date.slice(8),new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate()))}put(up,{...v,id:crypto.randomUUID(),date:r==='month'?t.toISOString().slice(0,10):add(v.date,i*(r==='week'?7:1))})}close()}
 return <div className="veil" onClick={close}><form className="glass modal" onClick={x=>x.stopPropagation()} onSubmit={save}>
 <input autoFocus placeholder="Title" value={v.text} onChange={x=>set({...v,text:x.target.value})}/>
 <input type="date" required value={v.date} onChange={x=>set({...v,date:x.target.value})}/>
 <label><input type="checkbox" checked={!v.time} onChange={x=>set({...v,time:x.target.checked?'':'09:00',end:x.target.checked?'':'10:00'})}/> All day</label>
 {v.time&&<div className="row"><input type="time" required aria-label="Start" value={v.time} onChange={x=>set({...v,time:x.target.value})}/><input type="time" aria-label="End" value={v.end||''} onChange={x=>set({...v,end:x.target.value})}/></div>}
 <div className="row"><input aria-label="Category (pick or type your own)" list="cats" value={v.cat??'Personal'} onChange={x=>set({...v,cat:x.target.value,color:undefined})}/><datalist id="cats">{Object.keys(colors).map(c=><option key={c} value={c}/>)}</datalist><input type="color" aria-label="Colour" value={color(v)} onChange={x=>set({...v,color:x.target.value})}/></div>
 <div className="row"><select name="repeat" aria-label="Repeat"><option value="">Does not repeat</option><option value="day">Daily</option><option value="week">Weekly</option><option value="month">Monthly</option></select><input name="times" type="number" min="2" max="52" defaultValue="4" aria-label="Number of times"/></div>
 <textarea placeholder="Description" value={v.note||''} onChange={x=>set({...v,note:x.target.value})}/>
 {err&&<p role="alert">{err}</p>}
 <div className="row"><button type="button" onClick={()=>{if(confirm('Delete this event?')){up(d=>({events:d.events.filter(x=>x.id!==v.id)}));close()}}}>Delete</button><button type="button" onClick={close}>Cancel</button><button>Save event</button></div></form></div>}

function Tasks({d,up,date,max=99}:P&{date:string;max?:number}){
 const list=(d.tasks||[]).filter(t=>t.date===date),week=date.startsWith('W')
 const patch=(id:string,p:Partial<Item>)=>up(d=>({tasks:d.tasks.map(t=>t.id===id?{...t,...p}:t)}))
 return <>{list.map(t=><div className="task" key={t.id}>
  <button className="star" aria-label="Complete" aria-pressed={!!t.done} onClick={()=>patch(t.id,{done:!t.done})}><i>{t.done?'★':'☆'}</i></button>
  <input key={t.text} aria-label="Task" className={t.done?'done':''} defaultValue={t.text} onBlur={e=>e.target.value.trim()&&patch(t.id,{text:e.target.value.trim()})}/>
  {!week&&!t.done&&<input type="date" className="move" aria-label="Move to another day" value={t.date} onChange={e=>e.target.value&&patch(t.id,{date:e.target.value})}/>}
  <button className="del" aria-label="Delete" onClick={()=>confirm('Delete this?')&&up(d=>({tasks:d.tasks.filter(x=>x.id!==t.id)}))}>×</button></div>)}
 {list.length<max&&<form onSubmit={e=>{e.preventDefault();const i=e.currentTarget.elements[0] as HTMLInputElement,text=i.value.trim();if(text){up(d=>({tasks:[...(d.tasks||[]),{id:crypto.randomUUID(),text,date}]}));i.value=''}}}><input className="new" placeholder="Write and press Enter" aria-label="New task"/></form>}</>}

export function Planner({d,up}:P){
 const [date,setDate]=useState(today()),[view,setView]=useState('Week'),[edit,setEdit]=useState<Item|null>(null),[dir,setDir]=useState('next')
 const scroll=useRef<HTMLDivElement>(null),mon=monday(date),week=[0,1,2,3,4,5,6].map(i=>add(mon,i)),days=view==='Day'?[date]:week
 useEffect(()=>{if(scroll.current)scroll.current.scrollTop=280},[view])
 const go=(n:number)=>{setDir(n>0?'next':'prev');setDate(add(date,view==='Day'?n:n*7))}
 const resize=(start:PE,e:Item)=>{start.preventDefault();start.stopPropagation();const y=start.clientY;addEventListener('pointerup',x=>{const step=Math.round((x.clientY-y)/20)*30;put(up,{...e,end:clock(mins(e.time!)+Math.max(30,length(e)+step))})},{once:true})}
 const page=(list:string[],first?:boolean)=><div className="page">{first&&<><h2>Top three this week</h2><Tasks d={d} up={up} date={'W'+mon} max={3}/></>}{list.map(x=><section key={x}><h3>{fmt(x,{weekday:'long',day:'numeric',month:'short'})}</h3><Tasks d={d} up={up} date={x}/></section>)}</div>
 return <><h1>Weekly planner</h1><WeekNotes d={d} up={up} mon={mon}/><div className="tools">{['Week','Day','Notebook'].map(v=><button key={v} className={v===view?'sel':''} onClick={()=>setView(v)}>{v}</button>)}<button onClick={()=>go(-1)}>Previous</button><button onClick={()=>setDate(today())}>Today</button><button onClick={()=>go(1)}>Next</button><button onClick={()=>setEdit(blank(date,'09:00'))}>New event</button></div>
 {view==='Notebook'?<div className={'book '+dir} key={mon}>{page(week.slice(0,3),true)}{page(week.slice(3))}</div>:<>
 <section className="glass"><h2>Top three this week</h2><Tasks d={d} up={up} date={'W'+mon} max={3}/></section>
 <div className="glass time" ref={scroll}><div className="cols" style={{minWidth:days.length*110}}>{days.map(x=><div key={x}><div className="head"><b onClick={()=>{setDate(x);setView('Day')}}>{fmt(x,{weekday:'short',day:'numeric'})}</b>{d.events.filter(e=>e.date===x&&!e.time).map(e=><button key={e.id} className="chip" style={{background:color(e)}} onClick={()=>setEdit(e)}>{e.text}</button>)}</div>
  <div className="slots">{Array.from({length:24},(_,h)=><button key={h} aria-label={`Add at ${h}:00`} onClick={()=>setEdit(blank(x,clock(h*60)))} onDragOver={e=>e.preventDefault()} onDrop={ev=>{const e=d.events.find(z=>z.id===ev.dataTransfer.getData('text'));if(e)put(up,{...e,date:x,time:clock(h*60),end:clock(h*60+(e.time?length(e):60))})}}>{clock(h*60)}</button>)}
  {d.events.filter(e=>e.date===x&&e.time).map(e=><div key={e.id} className="ev" draggable onDragStart={v=>v.dataTransfer.setData('text',e.id)} onClick={()=>setEdit(e)} style={{top:mins(e.time!)/1.5,height:Math.max(20,length(e)/1.5),background:color(e)}}>{e.time} {e.text}<span className="grip" onPointerDown={v=>resize(v,e)} onClick={v=>v.stopPropagation()}/></div>)}</div></div>)}</div></div>
 <div className="days">{days.map(x=><section className="glass" key={x}><h2>{fmt(x,{weekday:'long'})}</h2><Tasks d={d} up={up} date={x}/></section>)}</div></>}
 {edit&&<Modal e={edit} up={up} close={()=>setEdit(null)}/>}</>}

export function Month({d,up}:P){
 const [m,setM]=useState(today().slice(0,7)),[sel,setSel]=useState(today()),[off,setOff]=useState<string[]>([]),[edit,setEdit]=useState<Item|null>(null)
 const start=monday(m+'-01'),shown=d.events.filter(e=>!off.includes(e.cat||'Personal')).sort((a,b)=>(a.time||'').localeCompare(b.time||''))
 const shift=(n:number)=>{const x=new Date(m+'-01');x.setUTCMonth(x.getUTCMonth()+n);setM(x.toISOString().slice(0,7))}
 return <><h1>{fmt(m+'-01',{month:'long',year:'numeric'})}</h1><div className="tools"><button onClick={()=>shift(-1)}>Previous</button><button onClick={()=>{setM(today().slice(0,7));setSel(today())}}>Today</button><button onClick={()=>shift(1)}>Next</button></div>
 <div className="tools">{Object.entries({...Object.fromEntries(d.events.map(e=>[e.cat||'Personal','#6e5a4e'])),...colors}).map(([c,k])=><button key={c} aria-pressed={!off.includes(c)} style={{borderBottom:`5px solid ${k}`,opacity:off.includes(c)?.4:1}} onClick={()=>setOff(off.includes(c)?off.filter(x=>x!==c):[...off,c])}>{c}</button>)}</div>
 <div className="month">{Array.from({length:42},(_,i)=>add(start,i)).map(x=><button key={x} className={(x===sel?'sel ':'')+(x===today()?'now ':'')+(x.startsWith(m)?'':'dim')} onClick={()=>setSel(x)}><b>{+x.slice(8)}</b>{shown.filter(e=>e.date===x).slice(0,3).map(e=><span key={e.id} style={{background:color(e)}}>{e.text}</span>)}</button>)}</div>
 <section className="glass"><h2>{fmt(sel,{dateStyle:'full'} as Intl.DateTimeFormatOptions)}</h2>{shown.filter(e=>e.date===sel).map(e=><button key={e.id} className="line" style={{borderLeft:`8px solid ${color(e)}`}} onClick={()=>setEdit(e)}>{e.time||'All day'} {e.text}</button>)}<button onClick={()=>setEdit(blank(sel))}>Add event</button></section>
 {edit&&<Modal e={edit} up={up} close={()=>setEdit(null)}/>}</>}
