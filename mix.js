'use strict';
// 구역마다 원래 문서를 독립 실행한다. 저장하는 것은 선택과 값뿐이다.
const mixLabels={menu:'위 메뉴',hero:'첫 사진',collection:'이름표 모음',look:'미르와 시루',weekly:'이번 주 추천',types:'종류별 보기',tags:'상품 줄',duo:'브랜드 소개',picks:'추천 상품',new:'새 상품',wide:'가로 사진',feed:'인스타그램',kinds:'이름표 종류',categories:'카테고리',items:'상품만',shop:'상품 목록',product:'상품 상세',about:'소개',reviews:'리뷰',footer:'풋터'};
const mixHomes=[['hero','collection','look'],['hero'],['hero','weekly'],['hero'],['hero'],['hero','types','tags','duo','picks','new','wide','feed'],['kinds','hero'],['hero','types','tags','duo','picks','new','wide','reviews','feed']];
const mixKinds=i=>['menu',...mixHomes[i],'categories','items','shop','product','about','footer'];
const mixTitle=b=>(b.source+1)+'번 '+skins[b.source].name+' · '+mixLabels[b.kind];
const mixEdge=k=>k==='menu'||k==='footer';
const mixRows=(d=data,page=d.page)=>d.themes[8].pages?.[page]||[];
function mixBlock(source,kind,edited=false){
 const skin=edited?copy(data.themes[source]):emptySkin();
 skin.layout={};
 return {id:uid(),source,kind,skin,links:{},shared:mixEdge(kind)};
}
function mixPage(i,page,edited){
 let kinds=page==='index'?[...mixHomes[i]]:[page];
 if(edited){
  const order=data.themes[i].layout[page]||[];
  const rank=k=>order.findIndex(r=>r.id===k);
  kinds=kinds.filter(k=>!order[rank(k)]?.hide);
  const sorted=kinds.filter(k=>rank(k)>=0).sort((a,b)=>rank(a)-rank(b));
  kinds=kinds.map(k=>rank(k)<0?k:sorted.shift());
 }
 if(page==='shop')kinds=['shop'];
 return ['menu',...kinds,...(page==='index'&&i===1?[]:['footer'])].map(k=>mixBlock(i,k,edited));
}
function mixEnsure(d){
 const t=d.themes[8];t.pages??={};
 for(const p of Object.keys(names))t.pages[p]??=[];
 return t.pages;
}
function mixApply(id,fn){
 edit(d=>{
  const pages=mixEnsure(d);
  for(const [p,rows] of Object.entries(pages)){
   const i=rows.findIndex(b=>b.id===id);
   if(i>=0&&(p===d.page||rows[i].shared))fn(rows[i],rows,i,p);
  }
 });
}
function mixInsert(list,at,whole=false){
 edit(d=>{
  const pages=mixEnsure(d),page=d.page;
  if(whole){
   const edges=pages[page].filter(b=>mixEdge(b.kind));
   for(const b of list.filter(b=>mixEdge(b.kind))){
    const existing=edges.find(x=>x.kind===b.kind);
    if(existing)Object.assign(b,existing);
    else if(Object.values(pages).some(rows=>rows.some(x=>x.kind===b.kind)))b.shared=false;
   }
   if(!list.some(b=>b.kind==='footer'))list.push(...edges.filter(b=>b.kind==='footer'));
   pages[page]=[];at=0;
  }
  for(const b of list){
   if(b.shared&&Object.values(pages).some(rows=>rows.some(x=>x.kind===b.kind&&x.id!==b.id)))b.shared=false;
   pages[page].splice(at++,0,copy(b));
   if(b.shared)for(const [p,rows] of Object.entries(pages)){
    if(p!==page&&!rows.some(x=>x.id===b.id))rows.splice(b.kind==='menu'?0:rows.length,0,copy(b));
   }
  }
 });
}
const mixHref=to=>Object.hasOwn(names,to)?to+'.html':to==='store'||to==='instagram'?data.link[to]:to==='mail'?'mailto:'+data.link.mail:/^(shop|product)\.html\?(group|id)=[^\s]*$/.test(to)?to:'shop.html';
function mixTargets(){
 return {...names,...Object.fromEntries([...new Set(shown().map(p=>p.group))].filter(Boolean).map(g=>['shop.html?group='+encodeURIComponent(g),g])),
 ...Object.fromEntries(shown().map(p=>['product.html?id='+p.id,p.name])),store:'스마트스토어',instagram:'인스타그램',mail:'이메일'};
}
function mixSourcePage(b){
 return ({shop:'shop',product:'product',about:'about',menu:'shop',footer:'about',categories:'shop',items:'shop'})[b.kind]||'index';
}
function mixKey(r){
 return r.type==='image'?'pic/'+r.key:r.fontKey||'text/'+r.key;
}
function mixTrim(part,w){
 const {block:b}=part,d=w.document,k=b.kind,i=b.source,main=d.querySelector('main'),header=d.querySelector('header');
 const cut=e=>{if(e){e.dataset.cut='';e.style.setProperty('display','none','important')}};
 const root=k==='menu'?header:k==='footer'?d.querySelector('footer'):main;
 for(const el of d.body.children)if(el!==root&&!(k==='menu'&&el.matches('#menu,.ticker')))cut(el);
 if(k==='product'&&b.product&&!shown().some(p=>p.id===b.product)){
  main.className='';const a=node('a','전체 상품 보기');a.href='shop.html';
  main.replaceChildren(node('p','지금은 이 상품을 볼 수 없어요.'),a);
 }else if(root===main){
  const selector=k==='hero'?['.cover','.stage','.split','.stage','main','.cover','main','.cover'][i]:k==='categories'?'.heading,.filters':k==='items'?'.catalog,.grid':'.'+k;
  if(k==='kinds'){
   const a=d.querySelector('.kinds');if(a){a.style.removeProperty('display');delete a.dataset.cut;main.replaceChildren(a);main.className=''}
  }else if(!['shop','product','about'].includes(k)&&selector!=='main'){
   const found=[...main.children].filter(el=>el.matches(selector));
   if(found.length){
    for(const el of main.children)if(!found.includes(el))cut(el);
   }else{
    main.className='';main.replaceChildren(node('p','이 구역에 보여 줄 상품을 준비하고 있어요.'));
   }
  }
 }
 const css=d.createElement('style');d.head.append(css);
 css.textContent=`
 html,body{height:auto!important;min-height:0!important;margin:0!important;overflow:visible!important;max-width:100%;-webkit-text-size-adjust:100%}
 body{display:flow-root!important;overflow-wrap:anywhere;word-break:keep-all}
 [data-cut],.notice,.skip{display:none!important}
 body>header,body>footer,body>.ticker{position:relative!important;inset:auto!important;transform:none!important}
 header{pointer-events:auto!important}
 body>main.film{position:relative;top:auto;transform:none;height:clamp(240px,65vw,680px)}
 .film .reel{max-width:none}
 body>footer{margin-top:0}
 .gallery,.spec,.info,.item,.card,.caption,.colors,.business,.company,nav a,.story>*{min-width:0;overflow-wrap:anywhere;white-space:normal}
 .heading,.filters,.flavors,.caption,.colors,footer nav{flex-wrap:wrap}
 .filters a,.flavors a,button,summary{min-height:44px}
 .row .bar{flex-wrap:wrap;row-gap:10px}
 .row .bar>div{margin-right:0;height:auto;min-height:44px;margin-left:auto}
 .row .bar h2{min-width:0;overflow-wrap:anywhere;margin-inline:0;padding-inline:0}
 .row .bar button{width:44px;height:44px}
 .row .bar h2 a{margin-block:0}
 .filters a,.flavors a{display:inline-flex;align-items:center;max-width:100%}
 .spec table,.info table{width:100%;table-layout:fixed}
 .spec :is(td,th),.info :is(td,th){white-space:normal}
 body>main:has(>.row:not([data-cut]))>.row,body>main:has(>.duo:not([data-cut]))>.duo,main>.wide,main>.reviews{margin-top:0;padding-block:20px}
 .hero h1,.split h1{overflow-wrap:anywhere;white-space:normal;text-wrap:balance}
 #menu:not(dialog):not([hidden]){position:relative!important;inset:auto!important;order:100;flex:1 0 100%;height:auto;max-height:none}
 header:has(#menu:not([hidden])){height:auto!important;flex-wrap:wrap}
 dialog[open]{position:relative!important;inset:auto!important;max-width:100%;width:100%;height:auto;max-height:none}
 .mixNav{margin:0!important;display:flex!important;flex-flow:row wrap!important;align-items:center!important;justify-content:center!important;padding:10px!important;gap:0 18px;height:auto!important;width:100%!important;min-height:60px}
 .mixNav a{position:static!important;transform:none!important;display:inline-flex;align-items:center;min-height:44px;min-width:44px;justify-content:center;max-width:100%;white-space:normal;overflow-wrap:anywhere}
 .mixNav .logo{max-width:115px;height:auto}
 .mixNav img{max-width:100%}
 [data-edited]{white-space:pre-line!important;overflow-wrap:anywhere!important;min-width:0;max-width:100%}
 `+(i===1?'body>main:not(:has(>.stage)){padding-inline:5%!important;margin:0!important;width:100%!important}body>footer{padding-inline:5%!important}header{margin:auto!important;height:auto!important;padding:12px!important;min-height:60px}':'')+
 (i===5?'header{background:var(--paper,#fff)!important}header .logo img{filter:brightness(.4)!important}':'')+
 (k==='kinds'?'main{aspect-ratio:auto}.kinds{position:static!important;display:flex!important;flex-wrap:wrap;justify-content:center;height:auto;padding:16px;gap:16px}':'');
 if(k==='categories'||k==='items')css.textContent+='body>main,body>main.inside{padding-block:15px!important;min-height:0!important}main .filters,main .heading{margin-block:0!important}';
 if(k==='menu'){
  // 작은 문서의 모달은 화면을 덮을 수 없다. 목록 높이만큼 구역을 늘린다.
  const panel=d.querySelector('dialog#menu'),opener=d.querySelector('.hamburger');
  if(panel&&opener)opener.onclick=()=>{
   if(panel.open)panel.close();else panel.show();
   opener.setAttribute('aria-expanded',String(panel.open));
  };
 }
 if(b.menu&&k==='menu'){
  const logo=header.querySelector('.logo');
  header.replaceChildren();header.classList.add('mixNav');
  if(logo)header.append(logo);
  for(const [index,m] of b.menu.entries()){
   const a=d.createElement('a');a.textContent=m.name;a.href=mixHref(m.to);header.append(a);
   const rec={el:a,type:'text',key:'nav/'+index,nodes:[a.firstChild]};
   a.dataset.pick='';part.records.set(a,rec);typeRenderer(w,css,part.skin)(rec);
  }
 }
 if(part.fit){
  const {paper,ink}=part.fit;
  css.textContent+=`
   html body>main,html body>main.inside,html body>header,html body>footer,html body>main>.row,html body>main>.row>.rail,html body>main>.row>.bar,html body>main>.reviews{
    padding-inline:0!important;margin-inline:0!important;max-width:100%!important;width:100%!important
   }
   html body>header:not(.mixNav){width:100%!important}
  `;
  css.textContent+='html,body,body>*,main>section,.inside,.bar,.ticker,.news{background-color:'+paper+'!important}body,body :is(a,h1,h2,h3,p,div,span,section,header,nav,footer,summary,button){color:'+ink+'!important}.buy,.order{background:'+ink+'!important;color:'+paper+'!important}';
 }
 const title=d.querySelector('.hero h1');
 if(title&&(title.hasAttribute('data-edited')||title.style.fontSize)){
  css.textContent+='.hero h1{right:var(--pad,10px);max-width:calc(100% - 36px)!important}';
  const hero=title.parentElement;
  const fitTitle=()=>{
   if(!title.isConnected||title.parentElement!==hero||!hero.closest('.cover'))return;
   if(title.scrollHeight>hero.clientHeight*.48||title.scrollWidth>hero.clientWidth){
    const label=d.createElement('div');
    label.style.cssText='display:flow-root;padding:14px;overflow-wrap:anywhere';
    hero.closest('.cover').after(label);label.append(title);
    title.style.position='static';title.style.maxHeight='none';title.style.overflow='visible';
    if(!title.style.color)title.style.color=part.fit?.ink||'#242426';
    title.style.textShadow='none';
   }
  };
  fitTitle();d.fonts.ready.then(fitTitle);w.addEventListener('resize',fitTitle);
 }
 const kept=new Map();
 for(const [el,r] of part.records){
  if(!el.isConnected||el.closest('[data-cut],.notice'))continue;
  if(r.type==='image'&&el.dataset.deferSrc)r.original=el.dataset.deferSrc;
  const a=el.closest('a'),target=b.links?.[mixKey(r)];
  if(a&&target)a.setAttribute('href',mixHref(target));
  kept.set(el,r);
 }
 part.kept=kept;
 for(const el of d.querySelectorAll('img[data-defer-src]')){
  if(el.closest('[data-cut],.notice'))continue;
  for(const src of el.closest('picture')?.querySelectorAll('source[data-defer-srcset]')||[])src.srcset=src.dataset.deferSrcset;
  if(!el.hasAttribute('src'))el.src=el.dataset.deferSrc;
  delete el.dataset.deferSrc;
 }
}
function mixFrame(box,b,options={}){
 const el=node('iframe');el.title=mixTitle(b);el.setAttribute('scrolling','no');
 const site=skins[b.source],page=mixSourcePage(b),n=version;
 const skin=copy(b.skin);
 if(!options.raw){
  const local=skin.fonts||{};skin.fonts={...local};
  for(const [role,v] of Object.entries(theme().fonts||{}))skin.fonts[role]={...local[role],...v};
 }
 const state={...data,theme:b.source,page,search:b.product?'?id='+b.product:page===data.page||['shop','categories','items'].includes(b.kind)?data.search:''};
 const part={block:b,skin,state,sample:options.sample,fit:!options.raw&&theme().pad!=null?theme().colors:null,
  pick:(r,a,file)=>mixPick(part,r,a,file),navigate:(page,search)=>{
   if((b.kind==='shop'||(b.kind==='categories'&&mixRows().some(x=>x.kind==='items')))&&page==='shop'&&data.page!=='shop'){go({search});return}
   go({page,search});
  }};
 el.mix=part;
 const vh=options.sample?690:Math.max(400,frame.clientHeight);
 const css=site.css.replace(/([\d.]+)(?:d|s|l)?vh\b/g,(_,v)=>Number(v)*vh/100+'px');
 const html=site[page].replace(/(<(?:img|source)\b[^>]*?) (srcset|src)=/gi,'$1 data-defer-$2=')
 .replace('</head>','<style>'+css+'</style></head>').replace(/\.\.\/공통\/img\/([\w.-]+)/g,(_,f)=>asset(f));
 el.style.cssText='display:block;border:0;box-shadow:none;width:100%;height:1px';
 el.onload=()=>{
  if(!el.isConnected||n!==version||!el.contentDocument.body?.dataset.page||part.loaded)return;
  part.loaded=true;
  const w=el.contentWindow,d=w.document;w.rrTheme=b.source;
  mount(w,n,0,null,part);mixTrim(part,w);
  const resize=()=>{
   if(!el.isConnected)return;
   const h=Math.max(1,Math.ceil(d.body.getBoundingClientRect().height));
   if(el.style.height!==h+'px')el.style.height=h+'px';
   options.resize?.(el,h);
  };
  const ro=new w.ResizeObserver(resize);ro.observe(d.body);
  for(const im of d.images)im.addEventListener('load',resize);
  resize();el.dataset.ready='1';
  w.addEventListener('keydown',shortcut,true);
  options.done?.(part);
 };
 el.srcdoc=html;box.append(el);
 return el;
}
function mixRender(n,y){
 frame.onload=()=>{
  if(n!==version)return;
  frame.onload=null;
  const d=frame.contentDocument,rows=mixRows(),t=theme();
  const canvas=d.body;
  canvas.style.paddingInline=(t.pad||0)+'px';
  if(t.colors.paper)canvas.style.background=t.colors.paper;
  function plus(at,blank){
   const a=btn(blank?'＋  여기에 넣기':'＋  사이에 넣기',()=>mixChoose(at),canvas,blank?'empty':'insert');
   if(!at&&!blank)a.textContent='＋  위에 넣기';
   if(at===rows.length&&!blank)a.textContent='＋  아래에 넣기';
  }
  let count=0;
  const finish=()=>{
   if(n!==version||count)return;
   frame.contentWindow.scrollTo(0,y);frame.dataset.ready=n;$('#loading')?.remove();
  };
  if(!rows.length){
   if(preview)add(node('p','아직 꾸미지 않은 쪽이에요.'),canvas);
   else plus(0,true);
  }else{
   if(!preview)plus(0,false);
   rows.forEach((b,i)=>{
    const box=add(node('section'),canvas);
    if(!preview)btn(mixTitle(b)+(b.hide?' · 숨김':'')+'  ›',()=>mixManage(b,i,box.querySelector('iframe')?.mix),box,'label');
    if(!b.hide){
     count++;mixFrame(box,b,{done:()=>{count--;finish()}});
    }
    if(!preview)plus(i+1,false);
   });
  }
  frame.contentWindow.addEventListener('keydown',shortcut,true);finish();
 };
 frame.srcdoc=`<!doctype html><html lang="ko"><meta charset="utf-8"><style>
 *{box-sizing:border-box}body{margin:0;color:#262629;font:16px/1.5 -apple-system,system-ui,sans-serif}
 section{min-width:0}button{width:100%;display:block;border:0;cursor:pointer;min-height:44px;color:#075db4;background:white;font:inherit;touch-action:manipulation;overflow-wrap:anywhere}
 .label{font-size:14px;text-align:left;padding:9px 16px;background:#f4f4f6;color:#38383b;font-weight:600}
 .insert{font-size:14px}.empty{margin:clamp(44px,20vh,200px) auto;width:min(88%,560px);min-height:180px;border:1px dashed #9ab6d4;border-radius:12px;font-weight:600;font-size:19px}
 button:focus-visible,button:hover{background:#f0f6fc}p{text-align:center;margin:20vh 16px}
 </style><body></body></html>`;
}
function mixSheet(title,apply){
 sheet(title,apply);
 add(node('style',`
 #fields button{min-height:44px;min-width:44px;white-space:normal;overflow-wrap:anywhere}
 .mixList{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;margin-block:10px}
 .mixList>button{width:100%;text-align:left;padding:10px 12px}
 .mixStrip{display:flex;flex-wrap:wrap;gap:4px;margin:8px 0}
 .mixStrip button{flex:auto}
 .mixStrip button[aria-pressed=true]{color:white;background:#075db4}
 .mixSamples{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));padding:4px 0 10px}
 .mixSamples>button{padding:0;display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;overflow:hidden;font-size:15px}
 .mixSamples strong{padding:10px;text-align:left;font-weight:500;background:#f5f5f7}
 .mixPreview{position:relative;display:grid;place-items:center;overflow:hidden;height:142px;pointer-events:none}
 .mixPreview iframe{position:absolute;pointer-events:none;transform-origin:top left;left:0;top:0}
 .mixList img{width:72px;height:78px;object-fit:cover;vertical-align:middle;margin-right:12px}
 .mixList select{width:100%}
 `));
}
const mixList=()=>add(node('div',null,'mixList'));
function mixSelect(title,options,value,parent=fields){
 const s=add(node('select'),add(node('label',title),parent));
 for(const [key,text] of Object.entries(options))s.add(new Option(text,key));
 if(value!=null)s.value=value;
 return s;
}
function mixFrom(onChange){
 const s=mixSelect('가져올 글과 사진',{edited:'내가 고친 모습',original:'처음 모습'},'edited');
 s.onchange=()=>onChange(s.value==='edited');return s;
}
function mixChoose(at,replace,part){
 if(webEdition&&!skins[1].js){
  mixSheet('디자인을 불러오고 있어요');
  const token=node('div');fields.append(token);
  needPart('designs.js').then(()=>{if(token.isConnected)mixChoose(at,replace,part)}).catch(()=>{
   if(token.isConnected){error('연결을 확인한 뒤 다시 눌러 주세요.');btn('다시 불러오기',()=>mixChoose(at,replace,part))}
  });
  return;
 }
 const page=data.page;
 let filter=-1,edited=true,whole=false,kind='',keep=!!replace;
 mixSheet(replace?'다른 번호로 바꾸기':'여기에 넣기');
 const strip=add(node('div',null,'mixStrip'));
 const labels=replace?['내용은 두고 모양만','내용도 함께']:['구역 하나',names[page]+' 통째로'];
 labels.forEach((t,i)=>btn(t,()=>{if(replace)keep=!i;else whole=!!i;draw()},strip));
 mixFrom(v=>{edited=v;draw()});
 const chooseKind=mixSelect('구역',{'':'모든 구역',...mixLabels},'');
 chooseKind.onchange=()=>{kind=chooseKind.value;draw()};
 const numbers=add(node('div',null,'mixStrip'));
 numbers.style.cssText='display:grid;grid-template-columns:repeat(5,minmax(44px,1fr))';
 for(let n=-1;n<8;n++)btn(n===-1?'전체':String(n+1),()=>{filter=n;draw()},numbers);
 numbers.firstChild.style.gridRow='span 2';
 const grid=add(node('div',null,'mixSamples'));
 const io=new IntersectionObserver(entries=>{
  for(const e of entries){
   if(e.isIntersecting&&e.target.isConnected&&!e.target.firstChild)e.target.loadSample();
   else if(!e.isIntersecting)e.target.replaceChildren();
  }
 },{root:fields,rootMargin:'100px'});
 function draw(){
  io.disconnect();grid.replaceChildren();
  [...numbers.children].forEach((el,i)=>el.setAttribute('aria-pressed',i===filter+1));
  [...strip.children].forEach((el,i)=>el.setAttribute('aria-pressed',i===+(replace?!keep:whole)));
  chooseKind.parentElement.hidden=whole;
  const items=[];
  for(let i=0;i<8;i++){
   if(filter>=0&&filter!==i)continue;
   for(const k of whole?[page==='index'?'hero':page]:mixKinds(i)){
    if(!whole&&kind&&kind!==k)continue;
    items.push(mixBlock(i,k,edited));
   }
  }
  if(filter===-1&&!whole)items.sort((a,b)=>Object.keys(mixLabels).indexOf(a.kind)-Object.keys(mixLabels).indexOf(b.kind));
  if(replace&&keep)for(let j=items.length-1;j>=0;j--)if(mixEdge(replace.kind)&&items[j].kind!==replace.kind)items.splice(j,1);
  if(replace)items.sort((a,b)=>(b.kind===replace.kind)-(a.kind===replace.kind));
  if(!items.length)add(node('p','이 번호에는 해당 구역이 없어요. 전체를 눌러 보세요.'),grid);
  for(const b of items){
   const a=btn('',()=>pick(b),grid),box=add(node('span',null,'mixPreview'),a);
   a.setAttribute('aria-label',whole?(b.source+1)+'번 '+skins[b.source].name+' · '+names[page]:mixTitle(b));
   add(node('strong',whole?(b.source+1)+'번 '+skins[b.source].name+' · '+names[page]:mixTitle(b)),a);
   box.loadSample=()=>{
    const width=handset||data.phone?390:1024;
    const fit=(el,h)=>{
     const w=box.clientWidth||250,scale=Math.min(w/width,Math.max(.14,180/h));
     el.style.transform='scale('+scale+')';
     el.style.left=(w-scale*width)/2+'px';el.style.top=Math.max(0,(142-scale*h)/2)+'px';
    };
    const el=mixFrame(box,b,{sample:true,raw:true,resize:fit});
    el.style.width=width+'px';el.style.maxWidth='none';el.inert=true;el.tabIndex=-1;
   };
   io.observe(box);
  }
 }
 function pick(b){
  const apply=()=>{
   if(whole&&mixRows().some(b=>!mixEdge(b.kind))&&!confirm(names[page]+'의 본문을 바꿀까요? 되돌리기로 복구할 수 있어요.'))return;
   finishSheet();
   if(replace){
    const commit=()=>{
     b.id=replace.id;b.shared=replace.shared&&mixEdge(b.kind)&&replace.kind===b.kind;b.hide=replace.hide;
     if(replace.shared&&!b.shared)edit(d=>mixRows(d)[at]={...copy(b),id:uid()});
     else mixApply(replace.id,(old,rows,i)=>rows[i]=copy(b));
    };
    if(keep&&part?.kept)mixTransfer(part,b,commit);else commit();
   }else mixInsert(whole?mixPage(b.source,page,edited):[b],at,whole);
  };
  if(!whole&&b.kind==='product'&&page!=='product'){
   mixSheet('어떤 상품을 보여 줄까요?');
   const list=mixList();
   for(const p of shown())btn(p.name,()=>{b.product=p.id;apply()},list);
   if(!shown().length)add(node('p','상품 관리에서 공개할 상품을 먼저 넣어 주세요.'));
  }else apply();
 }
 draw();
}
function mixManage(b,i,part){
 mixSheet(mixTitle(b));
 const list=mixList();
 const action=(label,fn)=>btn(label,()=>{finishSheet();fn()},list);
 if(b.kind==='product'&&data.page!=='product')action('보여 줄 상품 바꾸기',()=>{
  mixSheet('상품 고르기');const choices=mixList();
  for(const p of shown())btn(p.name,()=>{finishSheet();mixApply(b.id,a=>a.product=p.id)},choices);
  if(!shown().length)add(node('p','상품 관리에서 공개할 상품을 먼저 넣어 주세요.'));
 });
 if(b.kind==='menu')action('메뉴 이름·순서·연결 바꾸기',()=>mixMenu(b,part));
 if(mixEdge(b.kind))action(b.shared?'네 쪽 공통 · 이 쪽만 따로 쓰기':'이 쪽만 사용 중 · 네 쪽에 함께 쓰기',()=>{
  if(b.shared)edit(d=>{const a=mixRows(d)[i];a.shared=false;a.id=uid()});
  else if(confirm('네 쪽의 '+mixLabels[b.kind]+'를 이 모습으로 맞출까요?'))edit(d=>{
   for(const rows of Object.values(mixEnsure(d))){
    const at=rows.findIndex(x=>x.kind===b.kind);
    const shared={...copy(b),shared:true};
    if(at>=0)rows[at]=shared;else rows.splice(b.kind==='menu'?0:rows.length,0,shared);
   }
  });
 });
 if(part)action('글·사진·단추 고르기',()=>mixElements(part));
 if(!b.hide)action('다른 번호로 바꾸기',()=>mixChoose(i,b,part));
 if(b.kind==='reviews')action('리뷰 관리',reviewList);
 for(const [title,step] of [['위로',-1],['아래로',1]])action(title,()=>mixApply(b.id,(_,rows,j)=>{
  if(rows[j+step])rows.splice(j+step,0,...rows.splice(j,1));
 })).disabled=!mixRows()[i+step];
 action('복사',()=>mixInsert([{...copy(b),id:uid(),shared:false}],i+1));
 action(b.hide?'다시 보이기':'숨기기',()=>mixApply(b.id,a=>a.hide=!a.hide));
 action('여기 위에 넣기',()=>mixChoose(i));
 action('빼기',()=>mixApply(b.id,(_,rows,j)=>rows.splice(j,1))).className='danger';
}
function mixMenu(b,part){
 const options=mixTargets(),items=copy(b.menu||[]).map((m,i)=>({...m,font:b.skin.fonts?.['text/nav/'+i]}));
 if(!b.menu){
  const links=part?.kept?[...part.kept.values()]:[];
  for(const r of links){
   const a=r.el.closest('a'),href=a?.getAttribute('href'),name=a?.textContent.trim();
   if(!name||!href||a.classList.contains('logo')||items.some(m=>m.name===name))continue;
   const to=Object.keys(options).find(k=>mixHref(k)===href);
   if(to)items.push({name,to});
  }
  if(!items.length)for(const to of ['index','shop','about'])items.push({name:names[to],to});
 }
 mixSheet('메뉴 바꾸기',()=>{
  if(!items.length||items.some(m=>!m.name.trim()))throw Error('메뉴 이름을 적어 주세요.');
  mixApply(b.id,a=>{a.menu=items.map(({name,to})=>({name,to}));a.links={};
   const map=a.skin.fonts??={};
   for(const key in map)if(key.startsWith('text/nav/'))delete map[key];
   items.forEach((m,j)=>{if(m.font)map['text/nav/'+j]=copy(m.font)})});
 });
 const list=mixList();
 function draw(){
  list.replaceChildren();
  items.forEach((m,i)=>{
   const group=add(node('div',null,'field'),list),name=input('이름',m.name,'text',group);
   name.oninput=()=>m.name=name.value;
   const to=mixSelect('이어질 쪽',options,m.to,group);
   if(!to.value)to.value=m.to='shop';
   to.onchange=()=>m.to=to.value;
   const row=add(node('div',null,'mixStrip'),group);
   for(const j of [-1,1])btn(j<0?'위로':'아래로',()=>{items.splice(i+j,0,...items.splice(i,1));draw()},row).disabled=!items[i+j];
   btn('빼기',()=>{items.splice(i,1);draw()},row).disabled=items.length===1;
  });
 }
 draw();btn('메뉴 추가',()=>{items.push({name:'',to:'shop'});draw();list.lastChild.querySelector('input').focus()});
 btn('처음 메뉴로',()=>{finishSheet();mixApply(b.id,a=>{delete a.menu;a.links={}})});
}
function mixFit(){
 const t=theme();
 mixSheet('전체 맞추기',()=>mixFitSave(+pad.value,paper.value,ink.value));
 const pad=input('좌우 여백 (px)',t.pad??16,'number');pad.min=0;pad.max=80;
 const paper=input('바탕색',t.colors.paper||'#ffffff','color'),ink=input('글자색',t.colors.ink||'#242426','color');
 btn('구역별 원래 모습으로',()=>{finishSheet();edit(d=>{const t=d.themes[8];delete t.pad;t.colors={}})});
}
function mixFitSave(pad,paper,ink){
 edit(d=>{d.themes[8].pad=pad;d.themes[8].colors={paper,ink}});
}
function mixPhoto(r){
 const src=r.el.currentSrc||r.el.src||r.original;
 return photo(src)?src:[...cache].find(([,u])=>u===src)?.[0]||Object.keys(originals).find(f=>src?.endsWith('/'+encodeURIComponent(f)));
}
function mixRecords(part){
 const out=[],seen=new Set();
 for(const r of part.kept.values()){
  if(r.line===undefined&&r.nodes?.some(n=>n.parentElement!==r.el&&n.parentElement?.dataset.pick!=null))continue;
  const key=mixKey(r);
  if(!seen.has(key)){out.push(r);seen.add(key)}
 }
 return out;
}
function mixWords(r){return r.nodes?.map(n=>n.data.trim()).join('\n')||''}
function mixWrite(t,r,value){
 const lines=value.split('\n');
 r.nodes.forEach((_,i)=>t.texts[r.key+'#'+(r.line??i)]=i===r.nodes.length-1?lines.slice(i).join('\n'):lines[i]||'');
}
function mixElements(part){
 mixSheet('바꿀 글·사진·단추');
 const list=mixList();
 for(const r of mixRecords(part)){
  const pic=r.type==='image';
  const a=btn(pic?(r.el.alt||'사진'):mixWords(r)||'리뷰',()=>mixPick(part,r,r.el.closest('a')),list);
  if(pic){const im=node('img');im.src=r.el.src||r.original;a.prepend(im)}
 }
}
function mixStyle(r,part){
 const c=r.el.ownerDocument.defaultView.getComputedStyle(r.el);
 const raw={...part.skin.fonts?.[r.role],...part.skin.fonts?.[r.fontKey]};
 const ink='#'+c.color.match(/\d+/g).slice(0,3).map(v=>(+v).toString(16).padStart(2,'0')).join('');
 const v={size:Math.min(120,Math.max(10,Math.round(parseFloat(c.fontSize)))),weight:Math.min(900,Math.max(300,Math.round(+c.fontWeight/100)*100||400)),spacing:Math.min(20,Math.max(-20,parseFloat(c.letterSpacing)||0)),ink};
 if(raw.face)v.face=raw.face;
 else if(c.fontFamily.includes('RRFigtree'))v.face='Figtree';
 else v.family=c.fontFamily.replace(/[^a-zA-Z0-9가-힣 ,"'_-]/g,'');
 return v;
}
function mixLibrary(mode,callback){
 mixSheet(mode==='pic'?'가져올 사진':mode==='style'?'가져올 글 모양':'가져올 글');
 const number=mixSelect('디자인',Object.fromEntries(skins.slice(0,8).map((s,i)=>[i,(i+1)+'번 '+s.name])),0);
 const source=mixFrom(draw),kind=mixSelect('구역',{},'');
 const list=mixList();
 function kinds(){
  kind.replaceChildren();
  for(const k of mixKinds(+number.value))kind.add(new Option(mixLabels[k],k));
  kind.value=mode==='pic'?'hero':'about';draw();
 }
 function draw(){
  list.replaceChildren();
  const b=mixBlock(+number.value,kind.value,source.value==='edited');
  const box=add(node('div'),list);box.style.cssText='position:absolute;left:-4000px;top:0;width:390px;visibility:hidden';
  mixFrame(box,b,{sample:true,raw:true,done:part=>{
   let count=0;
   for(const r of mixRecords(part)){
    const img=mode==='pic',src=img&&r.type==='image'&&mixPhoto(r);
    if(img?!src:!mixWords(r)||r.type==='stars'||r.type==='review')continue;
    const style=!img&&mixStyle(r,part),text=mixWords(r);
    const a=btn(img?r.el.alt||'사진':text,()=>callback(img?src:mode==='style'?style:text),list);
    if(img){const im=node('img');im.src=asset(src);a.prepend(im)}
    if(mode==='style'){
     a.style.fontFamily=r.el.ownerDocument.defaultView.getComputedStyle(r.el).fontFamily;
     a.style.fontWeight=style.weight;
     add(node('small','  ·  '+style.size+'px  '+style.weight+'  '+style.ink),a);
    }
    count++;
   }
   if(!count)add(node('p','이 구역에는 고를 수 있는 항목이 없어요. 다른 구역을 골라 주세요.'),list);
  }});
 }
 number.onchange=kinds;kind.onchange=draw;kinds();
}
function mixPick(part,r,a,file){
 const b=part.block;
 if(!r)return mixManage(b,mixRows().findIndex(x=>x.id===b.id),part);
 const navIndex=b.menu&&r.key?.startsWith('nav/')?+r.key.slice(4):-1;
 const image=r.type==='image',common=r.type!=='text'&&(!image||r.p);
 const original=b.skin.fonts?.[r.fontKey]||{},link=b.links[mixKey(r)]||'';
 const draft={text:mixWords(r),style:copy(original),link,pic:copy(b.skin.pics[r.key]||{x:50,y:50,z:100})};
 function draw(){
  mixSheet(image?'사진 바꾸기':common?'공통 정보와 글 모양':'글과 단추 바꾸기',()=>{
   if(!common&&!image&&!draft.text.trim())throw Error('보일 글을 적어 주세요.');
   mixApply(b.id,x=>{
    if(image)x.skin.pics[r.key]=draft.pic;
    else{
     if(navIndex>=0){
      x.menu[navIndex].name=draft.text;
      if(draft.link)x.menu[navIndex].to=draft.link;
     }else if(!common&&draft.text!==mixWords(r))mixWrite(x.skin,r,draft.text);
     if(r.fontKey)(x.skin.fonts??={})[r.fontKey]=draft.style;
    }
    if(navIndex<0)x.links[mixKey(r)]=draft.link;
   });
  });
  const list=mixList();
  if(common)btn(r.p?'상품·가격·사진 수정':r.type==='contact'?'연락처 수정':'리뷰 관리',()=>{
   finishSheet();if(r.p)productForm(r.p);else if(r.type==='contact')contacts();else reviewList();
  },list);
  if(image){
   if(!common){
    btn('다른 번호의 사진 가져오기',()=>{cancelEffect=null;mixLibrary('pic',v=>{draft.pic.src=v;draw()})},list);
    photoInput('내 컴퓨터에서 고르기',draft.pic.src?asset(draft.pic.src):r.el.src||r.original,v=>draft.pic.src=v,file);file=null;
   }
   for(const [k,title] of [['x','좌우'],['y','위아래'],['z','확대']]){
    const v=input(title,draft.pic[k],'range');v.min=k==='z'?100:0;v.max=k==='z'?300:100;v.value=draft.pic[k];
    v.oninput=()=>{draft.pic[k]=+v.value;position(r.el,draft.pic,r.p);const sample=fields.querySelector('.drop img');if(sample)position(sample,draft.pic,true)};
   }
   cancelEffect=()=>render(true);
  }else{
   if(!common){
    const text=input('화면에 보일 글',draft.text,'area',list);text.oninput=()=>draft.text=text.value;
    btn('다른 번호의 글 가져오기',()=>mixLibrary('text',v=>{draft.text=v;draw()}),list);
   }
   if(r.fontKey){
    btn('다른 번호의 글 모양 가져오기',()=>mixLibrary('style',v=>{draft.style=v;draw()}),list);
    const detail=add(node('details'));
    add(node('summary','글꼴·크기·굵기·간격·색'),detail);
    const v=draft.style;
    typePicker(detail,v);
    const gap=input('글자 간격 (px)',v.spacing??0,'number',detail);gap.min=-20;gap.max=20;gap.step='any';
    gap.oninput=()=>v.spacing=+gap.value;
    const ink=input('글자색',v.ink||mixStyle(r,part).ink,'color',detail);ink.oninput=()=>v.ink=ink.value;
    if(v.size)add(node('p',v.size+'px · 굵기 '+(v.weight||'기본')+' · 간격 '+(v.spacing??0)+'px · '+(v.ink||'기본색'),'note'),list);
   }
  }
  if(a){
   const to=mixSelect('누르면 이어질 쪽',{'':'기존 연결',...mixTargets()},draft.link);
   to.onchange=()=>draft.link=to.value;
  }
  if(b.kind==='menu')btn('메뉴 이름·순서·연결',()=>mixMenu(b,part));
  btn('이 구역 바꾸기',()=>mixManage(b,mixRows().findIndex(x=>x.id===b.id),part));
 }
 draw();
}
// 서로 다른 구조의 구역은 같은 역할의 자리부터 맞춘다. 빠질 내용이 있으면 교체 전 알려 준다.
function mixTransfer(part,b,commit){
 const box=add(node('div'),document.body);box.style.cssText='position:fixed;left:-5000px;top:0;width:'+frame.clientWidth+'px;visibility:hidden';
 const old=part.block;
 const transferable=p=>mixRecords(p).filter(r=>!r.p&&['text','image'].includes(r.type)&&!r.el.closest('.alternate,.logo,.thumbs'));
 const src=transferable(part);
 mixFrame(box,b,{sample:true,raw:true,done:p=>{
  const dst=transferable(p);
  if(old.menu&&b.kind==='menu'){b.menu=copy(old.menu);box.remove();commit();return}
  const spare=[];
  for(const r of src){
   const same=x=>x.type===r.type;
   let j=dst.findIndex(x=>same(x)&&x.role===r.role);
   if(j<0)j=dst.findIndex(same);
   if(j<0){spare.push(r);continue}
   const t=dst.splice(j,1)[0];
   if(r.type==='text')mixWrite(b.skin,t,mixWords(r));
   else{
    const file=mixPhoto(r);
    if(file)b.skin.pics[t.key]={x:50,y:50,z:100,...old.skin.pics[r.key],src:file};
   }
   const href=r.el.closest('a')?.getAttribute('href');
   const link=old.links[mixKey(r)]||Object.keys(mixTargets()).find(k=>mixHref(k)===href);
   if(link)b.links[mixKey(t)]=link;
  }
  box.remove();
  if(spare.length){
   mixSheet('이 모양에는 자리가 모자라요');
   add(node('p','글과 사진을 그대로 두려면 다른 모양을 골라 주세요.'));
   btn('다시 고르기',()=>mixChoose(0,old,part));return;
  }
  commit();
 }});
}
