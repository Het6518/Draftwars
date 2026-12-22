import {io} from 'socket.io-client';
import assert from 'node:assert/strict';
const base='http://localhost:3001';
const post=async(path,body)=>{const r=await fetch(base+'/api'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});assert.ok(r.ok);return r.json();};
const host=await post('/rooms',{name:'Smoke host'}),guest=await post(`/rooms/${host.code}/join`,{name:'Smoke guest'});
const sockets=[];
try{
 for(const p of [host,guest]){const s=io(base,{autoConnect:false});sockets.push(s);await new Promise((resolve,reject)=>{s.on('connect',()=>s.emit('attach',p,r=>r.error?reject(Error(r.error)):resolve()));s.connect();setTimeout(()=>reject(Error('Connection timed out')),5000).unref();});}
 const action=(i,data)=>new Promise((resolve,reject)=>sockets[i].emit('action',data,r=>r.error?reject(Error(r.error)):resolve()));
 await action(0,{type:'ready'});await action(1,{type:'ready'});await action(0,{type:'start'});await action(0,{type:'bid',amount:3});await action(1,{type:'pass'});
 const r=await (await fetch(base+`/api/rooms/${host.code}`)).json();assert.equal(r.players[0].cards.length,1);assert.equal(r.players[0].budget,17);assert.equal(r.round,2);console.log('Live REST + two-client Socket.IO smoke test passed.');
}finally{sockets.forEach(s=>s.disconnect());}
