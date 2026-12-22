import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {setTimeout as pause} from 'node:timers/promises';
import {categories} from '../src/services/catalog.js';
const manifestSource=new URL('../src/services/catalog-images.json',import.meta.url);
const manifestUrl=process.argv.includes('--staging')?new URL('../src/services/catalog-images.pending.json',import.meta.url):manifestSource;
const overrides=JSON.parse(await readFile(new URL('../src/services/artwork-overrides.json',import.meta.url),'utf8'));
let manifest={};try{manifest=JSON.parse(await readFile(manifestSource,'utf8'));}catch{}
const root=new URL('../../frontend/public/cards/',import.meta.url);await mkdir(root,{recursive:true});
const cards=categories.flatMap(c=>c.cards),missing=cards.filter(c=>!manifest[c.id]?.imageUrl);let unavailable=[];
async function metadata(url){
 for(let attempt=0;attempt<4;attempt++){
  try{const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(r.ok)return await r.json();if(r.status!==429&&r.status<500)throw Error(`Metadata ${r.status}`);}catch(e){if(attempt===3)throw e;}
  await pause(2000*(attempt+1));
 }
 throw Error('Metadata source unavailable after retries');
}
for(let offset=0;offset<missing.length;offset+=30){
 const batch=missing.slice(offset,offset+30),url=new URL('https://en.wikipedia.org/w/api.php');
 url.search=new URLSearchParams({action:'query',format:'json',prop:'pageimages|info',inprop:'url',piprop:'thumbnail|original',pilimit:'50',pilicense:'any',pithumbsize:'640',redirects:'1',titles:batch.map(c=>c.wikipediaTitle).join('|')});
 const data=await metadata(url),pages=Object.values(data.query.pages),aliases=new Map([...(data.query.normalized||[]),...(data.query.redirects||[])].map(x=>[x.from,x.to]));
 for(const card of batch){
  let title=card.wikipediaTitle;for(let i=0;i<5&&aliases.has(title);i++)title=aliases.get(title);
  let page=pages.find(p=>p.title===title);
  if(!page?.thumbnail&&overrides[card.id]){
   const imageUrl=new URL('https://en.wikipedia.org/w/api.php');imageUrl.search=new URLSearchParams({action:'query',format:'json',prop:'imageinfo',iiprop:'url',iiurlwidth:'640',titles:overrides[card.id]});
   const files=await metadata(imageUrl),info=Object.values(files.query.pages)[0]?.imageinfo?.[0];
   if(info)page={...page,title:card.wikipediaTitle,fullurl:info.descriptionurl,thumbnail:{source:info.thumburl||info.url},original:{source:info.url}};
  }
  if(!page?.thumbnail){unavailable.push(card.name);console.log('No thumbnail:',card.name);continue;}
  let remote=page.thumbnail.source;
  const sourceUrl=new URL(remote);
  if(sourceUrl.hostname==='upload.wikimedia.org'&&sourceUrl.pathname.includes('/commons/')&&!sourceUrl.pathname.includes('/thumb/')){const filename=sourceUrl.pathname.split('/').at(-1);sourceUrl.hostname='thumb.wikimedia.org';sourceUrl.pathname=sourceUrl.pathname.replace('/commons/','/commons/thumb/')+`/330px-${filename}${filename.endsWith('.svg')?'.png':''}`;remote=sourceUrl.toString();}
  // Keep the exact subject-matched URL even if its local download needs retrying.
  manifest[card.id]={imageUrl:remote,title:page.title,source:page.fullurl,credit:`Wikimedia / ${page.title}`,originalImage:page.original?.source};
  try{
   let image=await fetch(remote,{signal:AbortSignal.timeout(20000)});
   if(image.status===429){await pause(2500);image=await fetch(remote,{signal:AbortSignal.timeout(20000)});}
   if(!image.ok||!image.headers.get('content-type')?.startsWith('image/'))throw Error(`image ${image.status}`);
   const type=image.headers.get('content-type'),ext=type.includes('png')?'png':type.includes('webp')?'webp':'jpg';
   await writeFile(new URL(`${card.id}.${ext}`,root),Buffer.from(await image.arrayBuffer()));manifest[card.id].imageUrl=`/cards/${card.id}.${ext}`;
  }catch(e){console.log(`Using matched remote image for ${card.name}: ${e.message}`);}
  await pause(350);
 }
 await writeFile(manifestUrl,JSON.stringify(manifest,null,2)+'\n');console.log(`Matched ${Object.keys(manifest).length}/${cards.length}`);await pause(1000);
}
await writeFile(manifestUrl,JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({matched:Object.keys(manifest).length,total:cards.length,unavailable}));
