export type Item={id:string;text:string;date:string;done?:boolean;time?:string;end?:string;cat?:string;color?:string;note?:string;zone?:string;place?:string;cost?:string;status?:string}
export type Data={version:1;priorities:Item[];tasks:Item[];events:Item[];habits:{id:string;text:string;days:string[]}[];actions:{id:string;text:string;week:number;done:boolean}[];cycle:string;answers:{date:string;q:string;a:string}[];boards:{id:string;src:string}[]}
export const empty:Data={version:1,priorities:[],tasks:[],events:[],habits:[],actions:[],cycle:'',answers:[],boards:[]}
const open=()=>new Promise<IDBDatabase>((ok,no)=>{const r=indexedDB.open('sanctuary',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
export async function load():Promise<Data>{const db=await open();return new Promise((ok,no)=>{const r=db.transaction('kv').objectStore('kv').get('data');r.onsuccess=()=>ok({...empty,...r.result});r.onerror=()=>no(r.error)})}
export async function save(d:Data){const db=await open();return new Promise<void>((ok,no)=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(d,'data');t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error)})}
export function valid(x:any):x is Data{return x?.version===1&&['priorities','events','habits','actions','answers','boards'].every(k=>Array.isArray(x[k]))}
