import {readFile,writeFile} from 'node:fs/promises';
import {setTimeout as pause} from 'node:timers/promises';
const file=new URL('../src/services/catalog-images.json',import.meta.url),manifest=JSON.parse(await readFile(file,'utf8'));
for(const [id,entry] of Object.entries(manifest).filter(([,x])=>!x.imageUrl.startsWith('/cards/'))){
 const remote=new URL(entry.originalImage||entry.imageUrl);remote.search='';
 if(remote.hostname==='upload.wikimedia.org'&&remote.pathname.includes('/commons/')&&!remote.pathname.includes('/thumb/')){const parts=remote.pathname.split('/');const filename=parts.at(-1);remote.hostname='thumb.wikimedia.org';remote.pathname=remote.pathname.replace('/commons/','/commons/thumb/')+`/330px-${filename}${filename.endsWith('.svg')?'.png':''}`;}
 let response;
 for(let attempt=0;attempt<5;attempt++){
  try{response=await fetch(remote,{signal:AbortSignal.timeout(25000)});if(response.ok)break;}catch(e){if(attempt===4)throw e;}
  await pause(3000*(attempt+1));
 }
 if(!response?.ok)throw Error(`Image cache failed: ${id} ${response?.status}`);
 const type=response.headers.get('content-type');if(!type?.startsWith('image/'))throw Error(`Invalid image response for ${id}`);const ext=type.includes('png')?'png':type.includes('webp')?'webp':'jpg';
 await writeFile(new URL(`../../frontend/public/cards/${id}.${ext}`,import.meta.url),Buffer.from(await response.arrayBuffer()));entry.imageUrl=`/cards/${id}.${ext}`;console.log('Cached',id,entry.title);
 await writeFile(file,JSON.stringify(manifest,null,2)+'\n');await pause(1000);
}
await writeFile(file,JSON.stringify(manifest,null,2)+'\n');
