'use client'
import {createRoot} from 'react-dom/client';import {useState as state,useEffect as effect,useRef} from 'react'
import {Layers3,Boxes,ClipboardCheck,CalendarDays,CheckCheck,Store,Search,Plus,Download,ChevronRight,ChevronLeft,ChevronsUpDown,CloudCheck,RefreshCw,BookOpen,Calculator,PackageOpen,List,Columns3,X,Check,ChevronDown,Link2,FileSpreadsheet,Image,FolderArchive,Package,Filter,Copy,ArrowUpRight,SlidersHorizontal,Clock3,Database,Trash2,Upload,Info,PauseCircle,LayoutDashboard,Menu,Box,Save,AlertCircle,Tags,FileText,PanelLeft,ShieldCheck,ShoppingBag,Globe,BookMarked} from 'lucide-react'

const seed=[]
const key='laserdesk-public-edition-v1'
const defaults={rate:'',fee:'',coins:'',risk:'',target:'',bands:[]}
let pricing={...defaults}
function settings(input){
 const d={...defaults}
 if(!input)return d
 for(const k of ['rate','fee','coins','risk','target'])if(Number.isFinite(input[k])&&input[k]>=0)d[k]=input[k]
 if(Array.isArray(input.bands)&&input.bands.every(row=>Array.isArray(row)&&row.length===3&&row.every(n=>Number.isFinite(n)&&n>=0)))d.bands=input.bands
 return d
}
async function offline(_,opts){
 let cur=JSON.parse(localStorage.getItem(key)||'null')||{rows:seed,rev:0}
 if(!opts?.body){pricing=settings(cur.pricing);return Response.json(cur)}
 let next=JSON.parse(opts.body)
 if(next.rev!==cur.rev)return Response.json({},{status:409})
 next.rev++;next.pricing=settings(next.pricing)
 localStorage.setItem(key,JSON.stringify(next))
 pricing=next.pricing;return Response.json({rev:next.rev})
}
const shops=['BOLI','HAOJIAYI','QDLASER'],desc=['速卖通新店','速卖通老店','阿里国际站'],stages=['选品中','待核价','制作中','待审核','已审图','待发布','已发布','暂缓']
const pages=['新品总览','共用产品库','定价试算','暂缓清单'],symbols=[LayoutDashboard,Boxes,Calculator,PauseCircle]
const clone=x=>JSON.parse(JSON.stringify(x)),now=()=>new Date(Date.now()+28800000).toISOString().slice(0,16),uid=()=>crypto.randomUUID()
const blank=()=>({sku:'',label:'',c:'',w:'',p:''}),listing=(shop,code)=>({shop,code,day:now(),note:'',stage:'选品中',skus:[blank()]})
const money=x=>Number.isFinite(x)?x.toFixed(2):'—'
const freight=g=>{
 const band=pricing.bands.find(b=>+g>0 && +g<=b[0])
 return band?+(band[2]+g*band[1]/1000).toFixed(4):null
}
const marginHint=(v,l)=>{
 if(l.shop!=='BOLI')return ''
 if(!(+v.c>0))return '缺采购价'
 if(l.paid)return '需核运费差额'
 const f=freight(+v.w)
 if(f===null)return '需核运费'
 if(!(v.p>0))return '缺标价'
 const {fee,coins,risk,rate,target}=pricing;if(!rate||[fee,coins,risk,target].includes(''))return '需核费率';const m=(100-fee-coins-risk)/100-(+v.c+f)/(v.p*rate)
 return '美国参考利润率 '+(100*m).toFixed(1)+'%'+(m<0?' · 可能亏损':m<target/100?' · 低于目标':'')
}
const price=l=>{let a=l.skus.map(v=>+v.p).filter(x=>x>0);return !a.length?'—':'$'+money(Math.min(...a))+(Math.max(...a)>Math.min(...a)?' – '+money(Math.max(...a)):'')}
const lib=id=>'https://chatgpt.com/library?file_id='+encodeURIComponent(id)+'&account_id=personal'
function download(data,name,type){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200)}
function Select({value,onChange,options,placeholder=''}){return <span className="select"><select aria-label={placeholder||'选择'} value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=><option key={o} value={o}>{o||placeholder}</option>)}</select><ChevronDown size={15}/></span>}
function Field({label,value,onChange,placeholder,type='text',wide=false,required=false}){return <label className={'field '+(wide?'wide':'')}>{label}<input value={value??''} type={type} step="any" min={type=='number'?0:undefined} required={required} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/></label>}
function Shop({s,short=false}){return <span className="store"><i className={'shop s'+shops.indexOf(s)}>{s[0]}</i>{!short&&s}</span>}
function Tag({s}){return <span className={'tag t'+stages.indexOf(s)}>{s}</span>}
function Sources({l}){return <div className="sources">{[['preview','审图',Image],['file','原表',FileSpreadsheet],['pack','资料包',FolderArchive]].map(([k,t,I])=>l[k]&&<a key={k} target="_blank" rel="noreferrer" href={lib(l[k])}><I/>{t}</a>)}{['url','asset'].map((k,i)=>/^https?:\/\//i.test(l[k]||'')&&<a key={k} target="_blank" rel="noreferrer" href={l[k]}><Link2/>{i?'素材链接':'商品链接'}</a>)}</div>}
function SKU({v,change,del,refs=[],q=false,shared=false}){
 return <div className="spec">{shared&&v.origin&&<small>来源 · {v.origin} 参考值</small>}<div className="line">{['sku','label'].map((k,i)=><Field key={k} label={i?'规格 / 装量':'SKU 或参考料号'} value={v[k]} onChange={z=>change(k,z)}/>)}<button type="button" aria-label="删除规格" onClick={del}><Trash2/></button></div>
 <div className="line">{(shared?['c','w']:['c','w','p']).map((k,i)=><Field key={k} label={['采购参考 ¥','包重 g',q?'首档价 $':'标价 $'][i]} type="number" value={v[k]} placeholder="待核" onChange={z=>change(k,z)}/>)}</div>
 {refs.length>0&&<Select value="" placeholder="选取共用采购参考（同规格、同装量）" options={['',...refs.map((r,i)=>i+1+' · '+(r.label||r.sku)+' ¥'+r.c)]} onChange={z=>{if(z){let r=refs[parseInt(z)-1];change('c',r.c);change('w',r.w||'')}}}/>}</div>
}
function Calc({entries,init}){
 const [sel,set]=state(init||''),[d,D]=state({...pricing,other:0,discount:0}),[v,V]=state({}),[paid,P]=state(false)
 let opts=entries.filter(e=>e.l.shop=='BOLI').flatMap(({p,l})=>l.skus.map((s,i)=>({key:p.id+'_'+i,text:l.code+' · '+p.name+' · '+(s.label||s.sku||i+1),s,paid:l.paid})))
 function choose(key){let o=opts.find(x=>x.key===key);set(key);V(o?{...o.s}:{});P(!!o?.paid)}
 effect(()=>{if(init)choose(init)},[])
 let us=freight(+v.w),ship=v.f!==undefined&&v.f!==''?+v.f:paid?null:us,k=(100-d.fee-d.coins-d.risk)/100,base=+v.c+ship+Number(d.other),income=+v.p*(1-d.discount/100)*d.rate,profit=income*k-base
 let valid=v.c>0&&ship!==null&&ship>=0&&d.other!==''&&d.other>=0&&d.rate>0&&d.discount<100&&[d.discount,d.coins,d.fee,d.risk,d.target].every(n=>n!==''&&n>=0)&&k>d.target/100
 const quote=t=>valid?Math.ceil((base/(k-t/100)/d.rate/(1-d.discount/100))*100-1e-8)/100:NaN
 return <div className="calc"><div className="box"><h3>美国运费 · BOLI</h3><label className="field">从工作台带入规格<select value={sel} onChange={e=>choose(e.target.value)}><option value="">手动输入</option>{opts.map(o=><option key={o.key} value={o.key}>{o.text}</option>)}</select></label>
 <div className="grid">{['c','w','p','peer'].map((n,i)=><Field type="number" key={n} label={['采购成本 ¥','计费重量 g','商品标价 $','巴西同行商品价 $'][i]} value={v[n]} onChange={z=>V({...v,[n]:z,...(n=='w'?{f:''}:{})})}/>)}
 <label className="field">配送方式<Select value={paid?'运费另收':'美国包邮'} options={['美国包邮','运费另收']} onChange={z=>{P(z=='运费另收');V({...v,f:''})}}/></label>
 <Field type="number" label={paid?'卖家净运费 ¥':'美国运费 ¥'} value={v.f} placeholder={paid?'全额覆盖请填 0':us===null?'需手动报价':money(us)+' 自动'} onChange={z=>V({...v,f:z})}/></div>
 <p className="hint">导入运费表后按美国重量档计算。缺少费率时请手填。运费另收时填写扣除买家运费净收入后仍需承担的金额。</p>
 <details open><summary>费用与利润参数</summary><div className="grid">{Object.keys(d).filter(n=>n!=="bands").map((n,i)=><Field key={n} type="number" label={['汇率','佣金 %','金币 %','风险预留 %','目标利润率 %','其他成本 ¥','折扣减免 %'][i]} value={d[n]} onChange={z=>D({...d,[n]:z})}/>)}</div></details></div>
 <div className="box results"><h3>试算结果</h3><div className="total">目标标价（美元）<strong>{valid?'$'+money(quote(d.target)):'—'}</strong><small>{valid?'含 '+d.target+'% 目标利润':'请核对采购、运费和费率'}</small></div>
 {['美国运费参考','保本标价','当前标价单件利润','当前利润率','目标成交价与同行差额'].map((s,i)=><div className="pair" key={s}>{s}<b>{[us===null?'待核':'¥'+money(us),valid?'$'+money(quote(0)):'—',valid&&income>0?'¥'+money(profit):'—',valid&&income>0?money(100*profit/income)+'%':'—',valid&&v.peer>0?'$'+money(quote(d.target)*(1-d.discount/100)-v.peer):'—'][i]}</b></div>)}
 <p className="hint">利润率按折后商品收入计算，已扣采购、净运费、其他成本及上列费率。巴西同行商品价仅作比价。试算不会改动台账或店铺。</p></div></div>
}
export default function App(){
 const [rows,R]=state([]),[rev,Rev]=state(-1),[busy,B]=state(false),[msg,M]=state(''),[err,E]=state(''),[pg,G]=state(0),[shop,S]=state(''),[st,T]=state(''),[search,Q]=state(''),[page,N]=state(0),[board,K]=state(false),[sel,A]=state([]),[drawer,H]=state(null),[tab,U]=state(''),[dirty,Y]=state(false),[batch,W]=state(''),[show,J]=state(''),[menu,F]=state(false),[ini,I]=state(''),[bulk,Z]=state(''),[targets,L]=state(['BOLI']),[sort,O]=state('最近更新')
 const t=useRef()
 function toast(s){M(s);clearTimeout(t.current);t.current=setTimeout(()=>M(''),3400)}
 async function load(){B(true);try{let r=await offline('local',{cache:'no-store'});if(!r.ok)throw Error();let d=await r.json();R(d.rows);Rev(d.rev);E('');A([])}catch{E('读取失败，请允许浏览器使用本机存储后重试。')}finally{B(false)}}
 effect(()=>{load()},[])
 effect(()=>{const f=e=>{if(dirty){e.preventDefault();e.returnValue=true}};window.addEventListener('beforeunload',f);return()=>window.removeEventListener('beforeunload',f)},[dirty])
 async function save(next,config=pricing){
 if(busy)return;B(true)
 try{let r=await offline('local',{method:'POST',headers:{'Content-Type':'application/json','x-desk':'v1'},body:JSON.stringify({rev,rows:next,pricing:config})})
 if(!r.ok)throw Error(r.status==409?'其他页面已更新。请复制当前修改，关闭编辑后重新同步。':r.status==413?'数据量达到上限，请先导出留存。':'保存未完成，请重试。')
 Rev((await r.json()).rev);R(next);Y(false);H(null);A([]);W('');J('');Z('');E('');toast('已保存在本机浏览器')
 }catch(e){toast(e.message)}finally{B(false)}}
 function reset(){A([]);N(0);W('')}
 function nav(g,s='',status=''){G(g);S(s);T(status);Q('');reset();F(false);J('');I('')}
 function edit(p,s){Y(false);H(clone(p));U(s||'共用');J('')}
 function add(){const code='',s=shop||'BOLI';edit({id:uid(),code,name:'',items:[listing(s,code)],refs:[],params:'',note:''},'共用')}
 function close(){if(!busy&&(!dirty||confirm('放弃未保存的修改？'))){H(null);Y(false)}}
 function alter(f){Y(true);H(prev=>{const p=clone(prev);f(p,p.items.find(l=>l.shop==tab));return p})}
 function commit(e){e.preventDefault();let p=clone(drawer);p.name=p.name.trim();p.code=p.code.trim()
 if(!p.name||!p.code){U('共用');return toast('请填写产品名称与共用编号')}
 if(rows.some(x=>x.id!=p.id&&x.code.toUpperCase()==p.code.toUpperCase()))return toast('共用编号重复，请打开原档案添加店铺')
 for(let l of p.items){l.code=l.code.trim()||p.code
 if(rows.some(x=>x.id!=p.id&&x.items.some(a=>a.shop==l.shop&&a.code.toUpperCase()==l.code.toUpperCase())))return toast(l.shop+' 店内编号重复')
 if(l.stage=='已发布'&&(!l.date||!/^https?:\/\/.+/i.test(l.url||''))){U(l.shop);return toast('已发布需要填写发布日期和商品链接')}
 if(l.skus.some(v=>[v.c,v.w,v.p].some(n=>n!==''&&n<0)))return toast('重量和金额不能为负')
 const old=rows.find(x=>x.id===p.id)?.items.find(x=>x.shop===l.shop)
 if(JSON.stringify(l)!=JSON.stringify(old))l.day=now()}
 p.updated=now();if(!rows.some(x=>x.id==p.id))nav(0);save([p,...rows.filter(x=>x.id!=p.id)])}
 const entries=rows.flatMap(p=>p.items.map(l=>({p,l,key:p.id+'-'+l.shop})))
 const active=entries.filter(x=>x.l.stage!='暂缓'),base=(pg==3?entries.filter(x=>x.l.stage=='暂缓'):pg==1?entries:active).filter(x=>!shop||x.l.shop==shop)
 const groups=[base,base.filter(x=>['待核价','选品中','制作中'].includes(x.l.stage)),base.filter(x=>['待审核','已审图'].includes(x.l.stage)),base.filter(x=>['待发布','已发布'].includes(x.l.stage))]
 let list=base.filter(({p,l})=>(!st||l.stage==st||groups[['','准备中','审核中','发布阶段'].indexOf(st)]?.some(v=>v.l===l))&&[p.code,p.name,p.note,p.params,l.code,l.shop,l.title,l.note,...p.refs.flatMap(v=>[v.sku,v.label]),...l.skus.flatMap(v=>[v.sku,v.label])].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
 .sort((a,b)=>sort=='编号排序'?a.l.code.localeCompare(b.l.code):b.l.day.localeCompare(a.l.day))
 const filtered=list
 if(pg==1)list=list.filter((x,i)=>list.findIndex(y=>x.p.id===y.p.id)==i)
 const pagesN=Math.max(1,Math.ceil(list.length/12)),n=Math.min(page,pagesN-1),slice=list.slice(n*12,n*12+12)
 function updateBatch(){if(!sel.length||!batch||!confirm('将 '+sel.length+' 条店铺记录改为「'+batch+'」？仅修改工作台。'))return
 let next=clone(rows);for(let p of next)for(let l of p.items)if(sel.includes(p.id+'-'+l.shop)){l.stage=batch;l.day=now()}save(next)}
 function csv(){const data=[['档案编号','产品','店铺','店内编号','进度','SKU或料号','规格','参考采购人民币','包重g','标价或首档美元','发布日期','商品链接','备注','原表','资料包','更新日期'],...filtered.flatMap(({p,l})=>(l.skus.length?l.skus:[{}]).map(v=>[p.code,p.name,l.shop,l.code,l.stage,v.sku,v.label,v.c,v.w,v.p,l.date,l.url,l.note,l.file&&lib(l.file),l.pack&&lib(l.pack),l.day]))];download('\ufeff'+data.map(a=>a.map(s=>'"'+String(s??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'),'三店新品_'+now().slice(0,10)+'.csv','text/csv');J('')}
 function createBatch(){let a=bulk.trim().split(/\n/).map(r=>r.trim().split(/[\t,， ]+(.+)/));let codes=new Set(rows.flatMap(p=>[p.code,...p.items.map(l=>l.code)]).map(c=>c.toUpperCase()));if(!targets.length||!bulk.trim())return toast('请填写产品并选择店铺')
 let b=[];for(let [code,name] of a){if(!name||codes.has(code.toUpperCase()))return toast('编号重复或缺少名称 · '+code);codes.add(code.toUpperCase());b.push({id:uid(),code,name,refs:[],items:targets.map(s=>listing(s,code))})}nav(0);save([...b,...rows])}
 let l=drawer?.items.find(x=>x.shop==tab)
 const side=(Icon,label,active,click,amt)=><button className={active?'active':''} onClick={click} key={label}><Icon/>{label}<span>{amt}</span></button>
 const head=['全部新品','准备中','审核中','发布阶段']
 const nameCell=({p,l})=><button className="name" onClick={()=>edit(p,pg==1?'共用':l.shop)}><b>{p.name}</b><small>{pg==1?p.code:l.code}{pg!=1&&l.code!==p.code?'  /  '+p.code:''}</small></button>
 const toolbar=<div className="tools"><label className="search"><Search/><input aria-label="搜索" placeholder="搜索产品、编号或 SKU" value={search} onChange={e=>{Q(e.target.value);reset()}}/></label>
 {pg==0&&<Select value={st} placeholder="全部进度" options={['',...head.slice(1),...stages.slice(0,-1)]} onChange={x=>{T(x);reset()}}/>}
 <Select value={sort} options={['最近更新','编号排序']} onChange={x=>{O(x);reset()}}/>
 {pg==0&&<div className="toggle"><button className={!board?'on':''} title="表格" onClick={()=>{K(false);reset()}}><List/></button><button className={board?'on':''} title="看板" onClick={()=>{K(true);reset()}}><Columns3/></button></div>}</div>
 return <><div className={'shell '+(menu?'opened':'')}>
 {menu&&<div className="veil mobile" onClick={()=>F(false)}/>}
 <aside><div className="brand"><span><Layers3 size={25} strokeWidth={2.4}/></span>LaserDesk</div>
 <small>工作空间</small>{pages.map((p,i)=>side(symbols[i],p,pg===i&&!shop,()=>nav(i),i==3?entries.length-active.length:''))}
 <hr/><small>我的店铺</small>{shops.map((s,i)=><button key={s} className={'shnav '+(shop==s?'active':'')} onClick={()=>nav(0,s)}><Shop s={s} short/><div>{s}<small>{desc[i]}</small></div><span>{active.filter(x=>x.l.shop==s).length}</span></button>)}
 <div className="spacer"/><div className="foot"><ShieldCheck/>离线版 · 本机保存</div>{side(BookOpen,'使用说明',false,()=>{J('help');F(false)})}</aside>
 <main><header><button className="mobile" onClick={()=>F(true)}><Menu/></button><span>三店新品工作台</span><ChevronRight/>{pages[pg]}<div className="spacer"/><button className="sync" onClick={load} disabled={busy} title="重新读取工作台数据"><CloudCheck/>{busy?'同步中':err?'读取失败':'本机重读'}<RefreshCw size={14}/></button><i className="avatar">L</i></header>
 <section><div className="title"><div><h1>{shop||pages[pg]}</h1><p>{[shop?desc[shops.indexOf(shop)]+' · 店铺新品与上架进度':'离线副本 · 更改仅保存在当前浏览器，请定期导出备份。','按产品归集各店资料，复用相同规格的采购信息。','按美国运费核算，单独参考巴西同行商品价。','暂时搁置的店铺记录，可通过修改进度恢复。'][pg]}</p></div>
 {pg!=2&&<div className="actions"><button onClick={()=>J('export')}><Download/>备份 / 导出</button><button onClick={()=>J('bulk')} disabled={rev<0}><Upload/>批量录入</button><button className="primary" onClick={add} disabled={rev<0}><Plus/>新增产品</button></div>}</div>
 {err&&<div className="warning">{err}<button onClick={load}>重新同步</button></div>}
 {rev<0?<div className="empty">{err?'数据暂不可用':'正在读取新品档案…'}</div>:pg==2?<Calc entries={entries} init={ini}/>:<>
 {pg==0&&<div className="metrics">{[Layers3,Clock3,ClipboardCheck,PackageOpen].map((Ic,i)=><button key={i} className={'metric c'+i+((st==head[i]||(!st&&!i))?' chosen':'')} onClick={()=>{T(!i||st==head[i]?'':head[i]);reset()}}><div className="mark"><Ic/></div><div>{head[i]}<strong>{groups[i].length}</strong></div><small>{[new Set(base.map(x=>x.p.id)).size+' 个产品档案',base.filter(x=>x.l.stage=='待核价').length+' 条待核价',base.filter(x=>x.l.stage=='已审图').length+' 条已审图',groups[3].filter(x=>x.l.stage=='已发布').length+' 条已登记发布'][i]}</small></button>)}</div>}
 <div className="panel"><div className="tabs"><div className="switch">{['',...shops].map((s,i)=><button key={i} className={shop==s?'current':''} onClick={()=>{S(s);reset()}}>{s||'全部店铺'}</button>)}</div>{toolbar}</div>
 {sel.length>0&&<div className="batch">已选 {sel.length} 条<button onClick={()=>A(list.map(x=>x.key))}>选中全部筛选结果</button><Select value={batch} options={['',...stages.filter(s=>s!='已发布')]} placeholder="变更进度" onChange={W}/><button onClick={updateBatch} disabled={!batch||busy}>应用</button><button onClick={()=>A([])}>取消</button></div>}
 {!list.length?<div className="empty"><PackageOpen/>{rows.length?'暂无符合条件的产品':'欢迎使用三店新品工作台'}<button onClick={()=>rows.length?nav(0):J('export')}>{rows.length?'查看全部新品':'导入本机 JSON 备份'}</button></div>:board&&pg==0?<div className="board">{stages.slice(0,-1).map(s=><div key={s}><h4><Tag s={s}/>{list.filter(x=>x.l.stage==s).length}</h4>{list.filter(x=>x.l.stage==s).map(e=><article key={e.key} onClick={()=>edit(e.p,e.l.shop)}>{nameCell(e)}<div><Shop s={e.l.shop}/>{price(e.l)}</div></article>)}</div>)}</div>:<>
 <div className="scroll"><table><thead><tr>{pg!=1&&<th><input type="checkbox" aria-label="选择本页" checked={slice.every(x=>sel.includes(x.key))} onChange={e=>A(e.target.checked?[...new Set([...sel,...slice.map(x=>x.key)])]:sel.filter(k=>!slice.some(x=>x.key==k)))}/></th>}<th>产品名称 / 编号</th>{(pg==1?['关联店铺','共用采购项','参考资料','更新日期']:['店铺','当前进度','标价 / 首档 (USD)','资料','更新日期']).map(x=><th key={x}>{x}</th>)}<th/></tr></thead>
 <tbody>{slice.map(e=>{const {p,l,key}=e;return <tr key={key} className={sel.includes(key)?'ticked':''} onClick={()=>edit(p,pg==1?'共用':l.shop)}>
 {pg!=1&&<td onClick={e=>e.stopPropagation()}><input type="checkbox" aria-label={'选择 '+l.code} checked={sel.includes(key)} onChange={e=>A(e.target.checked?[...sel,key]:sel.filter(k=>k!=key))}/></td>}
 <td>{nameCell(e)}</td>
 {pg==1?<><td>{p.items.map(a=><button key={a.shop} className="mini" onClick={e=>{e.stopPropagation();edit(p,a.shop)}} title={a.shop}><Shop s={a.shop} short/></button>)}</td><td>{p.refs.length} 项</td><td>{p.items.filter(a=>a.file).length} 份原表</td></>:<><td><Shop s={l.shop}/></td><td><Tag s={l.stage}/></td><td className="price">{price(l)}</td><td onClick={ev=>ev.stopPropagation()}><div className="links">{[['file',FileSpreadsheet,'定价表'],['preview',Image,'审图'],['pack',FolderArchive,'资料包']].map(([k,Icon,title])=>l[k]?<a key={k} href={lib(l[k])} title={title} target="_blank" rel="noreferrer"><Icon/></a>:<span key={k}><Icon/></span>)}</div></td></>}
 <td className="day">{(pg==1&&p.updated?p.updated:l.day).slice(0,10)}</td><td><button className="edit">查看</button></td></tr>})}</tbody></table></div>
 <div className="pagination">共 {list.length} {pg==1?'个产品档案':'条店铺记录'}<div className="spacer"/><button disabled={!n} onClick={()=>N(n-1)}><ChevronLeft/></button>{n+1} / {pagesN}<button disabled={n+1>=pagesN} onClick={()=>N(n+1)}><ChevronRight/></button></div></>}
 </div></>}</section></main></div>
 {drawer&&<div className="veil" onMouseDown={e=>e.target==e.currentTarget&&close()}><form className="drawer" onSubmit={commit}>
 <div className="dtop"><div><small>{drawer.code||'新增产品'}</small><h2>{drawer.name||'创建产品档案'}</h2></div><button type="button" onClick={close}><X/></button></div>
 <div className="switch">{['共用',...shops].map(s=><button type="button" key={s} className={s==tab?'current':''} onClick={()=>U(s)}>{s=='共用'?'共用资料':s}{s!='共用'&&!drawer.items.some(a=>a.shop==s)&&' ＋'}</button>)}</div>
 <div className="inside">{tab=='共用'?<>
 <h3>产品档案</h3><div className="grid">{['code','name','params','source','note'].map((k,i)=><Field key={k} label={['共用编号','产品名称','型号、参数及包装尺寸','原图或采购来源链接','共用备注'][i]} value={drawer[k]} wide={i>=2} onChange={z=>alter(p=>p[k]=z)}/>)}</div>
 { /^https?:\/\//i.test(drawer.source||'')&&<a target="_blank" rel="noreferrer" href={drawer.source}>打开来源链接</a>}<h3>关联店铺</h3><div className="shoplist">{shops.map(s=>{let a=drawer.items.find(x=>x.shop==s);return <div key={s}><Shop s={s}/>{a?<Tag s={a.stage}/>:<small>尚未关联</small>}<button type="button" onClick={()=>{if(!a)alter(p=>p.items.push(listing(s,p.code)));U(s)}}>{a?'编辑':'添加'}</button></div>})}</div>
 <h3>共用采购参考</h3><p className="hint">按规格和装量保存。各店可以选择带入采购和重量，店铺价格独立维护。</p>
 {drawer.refs.map((v,i)=><SKU key={i} shared v={v} del={()=>alter(p=>p.refs.splice(i,1))} change={(k,z)=>alter(p=>p.refs[i][k]=z)}/>)}<button type="button" className="border" onClick={()=>alter(p=>p.refs.push(blank()))}><Plus/>添加采购参考</button>
 <h3>从店铺提取采购信息</h3>{drawer.items.flatMap(a=>a.skus.filter(v=>v.c>0).map((v,i)=><div key={a.shop+i} className="pick">{a.shop} · {v.sku} {v.label} · ¥{v.c}<button type="button" onClick={()=>{if(drawer.refs.some(r=>r.sku==v.sku&&r.label==v.label))return toast('已加入共用参考');alter(p=>p.refs.push({...v,p:'',origin:a.shop}));toast('已添加，保存后生效')}}>提取</button></div>))}
 </>:!l?<div className="empty"><Store/>该产品尚未关联 {tab}<button className="primary" type="button" onClick={()=>alter(p=>p.items.push(listing(tab,p.code)))}>添加至工作台</button></div>:<>
 <Sources l={l}/><h3>店铺进度</h3><div className="grid">
 <Field label="店内编号" value={l.code} placeholder={drawer.code||'默认与共用编号一致'} onChange={z=>alter((p,a)=>a.code=z)}/>
 <label className="field">当前进度<Select value={l.stage} options={stages} onChange={z=>alter((p,a)=>a.stage=z)}/></label>
 {['title','note','asset','date','url'].map((k,i)=><Field type={k=='date'?'date':['asset','url'].includes(k)?'url':'text'} key={k} wide={i<3} value={l[k]} label={['英文标题','店铺备注 / 待核事项','素材链接','发布日期','商品链接'][i]} onChange={z=>alter((p,a)=>a[k]=z)}/>)}</div>
 {l.shop=='BOLI'&&<label className="agree"><input type="checkbox" checked={!!l.paid} onChange={e=>{let v=e.target.checked;alter((p,a)=>a.paid=v)}}/>买家另付运费</label>}
 <h3>规格与定价 · {l.skus.length} 项</h3>
 <p className="hint">原表中的参考值与试算价仅供审核，空白请回原表核对。{l.shop=='QDLASER'?'阶梯报价、装量以国际站原表为准。':tab=='BOLI'?'利润提示采用导入的费率，不含折扣与额外成本。':''}</p>
 {l.skus.map((v,i)=><div className="block" key={i}>{tab=='BOLI'&&<p className="marg">{marginHint(v,l)}</p>}<SKU v={v} refs={drawer.refs.filter(r=>r.c>0)} q={l.shop=='QDLASER'} del={()=>{if(confirm('从当前店铺草稿移除此规格？'))alter((p,a)=>a.skus.splice(i,1))}} change={(k,z)=>alter((p,a)=>a.skus[i][k]=z)}/>{tab=='BOLI'&&<button type="button" onClick={()=>{if(dirty)return toast('请先保存修改，再打开试算');nav(2);I(drawer.id+'_'+i);H(null)}}><Calculator/>按此规格试算</button>}</div>)}
 <button type="button" className="border" onClick={()=>alter((p,a)=>a.skus.push(blank()))}><Plus/>增加规格</button>
 </>}</div>
 <footer><small>{dirty?'有修改待保存':'此处仅更新工作台记录'}</small><button type="button" onClick={close}>取消</button><button disabled={busy} className="primary" type="submit"><Save/>保存修改</button></footer>
 </form></div>}
 {show&&<div className="veil center" onMouseDown={e=>e.target==e.currentTarget&&J('')}><div className="popup"><div className="dtop"><h2>{{bulk:'批量录入新品',export:'导出数据',help:'工作台使用说明'}[show]}</h2><button onClick={()=>J('')}><X/></button></div>
 {show=='bulk'?<><p>每行填写一个编号和名称，中间用空格或制表符隔开。也可以从 Excel 复制两列。</p><textarea value={bulk} onChange={e=>Z(e.target.value)} placeholder={'B06 产品名称\nB07 产品名称'}/><div className="checks">{shops.map(s=><label key={s}><input type="checkbox" checked={targets.includes(s)} onChange={e=>L(e.target.checked?[...targets,s]:targets.filter(z=>z!=s))}/>{s}</label>)}</div><button className="primary" onClick={createBatch} disabled={busy}>创建选品记录</button></>:show=='export'?<><label className="field">从完整 JSON 备份恢复到本机<input type="file" accept=".json" onChange={async e=>{try{let file=e.target.files[0];if(!file)return;let parsed=JSON.parse(await file.text()),a=parsed.rows??parsed;if(!Array.isArray(a)||!a.length||!a.every(p=>p.code&&p.id&&typeof p.name==='string'&&Array.isArray(p.refs)&&p.items?.length&&p.items.every(l=>shops.includes(l.shop)&&stages.includes(l.stage)&&Array.isArray(l.skus)&&l.day)))throw Error();if(confirm('将用备份的 '+a.length+' 个档案替换本机工作台，建议先导出当前数据。是否继续？'))save(a,parsed.pricing??pricing)}catch{toast('请使用工作台导出的完整 JSON 文件')}}}/></label><button className="border" onClick={csv}><FileSpreadsheet/>当前筛选 · {filtered.length} 条记录（CSV）</button><button className="border" onClick={()=>{download(JSON.stringify({rows,pricing},null,2),'LaserDesk_'+now().slice(0,10)+'.json','application/json');J('')}}><Database/>全部产品档案（JSON）</button></>:<>
 <p>每个产品档案可关联三家店铺。新品总览按店铺链接统计，产品库按档案去重。暂缓项目单列，可进入修改进度。</p><p>点击产品，在「共用资料」提取采购参考，再到目标店铺选择同规格、同装量的参考项，保存后生效。提取的是副本，后续改价不会自动覆盖其他店。</p>
 <p>首次使用可新增产品或通过「备份 / 导出」恢复本机 JSON 备份。标价、规格、采购和重量为已识别的参考字段，可能不完整，请结合原表核实。</p>
 <p>仅保存在当前浏览器，换设备或清除缓存前请导出 JSON。此副本与云端独立。此工作台独立于店铺后台、利润总表及原文件，不会自行发货、调价或发布商品。</p></>}</div></div>}
 {msg&&<div className="toast" role="status">{msg}</div>}</>
}

createRoot(document.getElementById("root")).render(<App/>)