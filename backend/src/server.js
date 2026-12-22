import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {createServer} from 'node:http';
import {Server} from 'socket.io';
import {categories} from './services/catalog.js';
import {rooms,create,join,publicRoom,start,act,vote} from './services/engine.js';
const app=express();app.use(cors({origin:process.env.FRONTEND_ORIGIN||'http://localhost:5173'}));app.use(express.json({limit:'10kb'}));
const server=createServer(app),io=new Server(server,{cors:{origin:process.env.FRONTEND_ORIGIN||'http://localhost:5173'}});
const db=process.env.DATABASE_URL?new (await import('@prisma/client')).PrismaClient():null;
const catalogCards=new Map(categories.flatMap(c=>c.cards).map(c=>[c.id,c]));
function currentArtwork(card){return card&&catalogCards.has(card.id)?{...card,...catalogCards.get(card.id)}:card;}
if(db){const saved=await db.roomSnapshot.findMany();saved.forEach(s=>{
 const r=s.state;r.card=currentArtwork(r.card);r.deck=r.deck?.map(currentArtwork);
 r.players.forEach(p=>{p.cards=p.cards.map(currentArtwork);p.connected=p.bot;});rooms.set(s.code,r);
});}
let persist=Promise.resolve();
function broadcast(r){r.updatedAt=Date.now();io.to(r.code).emit('state',publicRoom(r));if(db){const state=JSON.parse(JSON.stringify(r));persist=persist.then(()=>db.roomSnapshot.upsert({where:{code:r.code},create:{code:r.code,state},update:{state}})).catch(console.error);}}
const wrap=fn=>(req,res,next)=>{try{fn(req,res)}catch(e){next(e)}};
app.get('/api/categories',(_,res)=>res.json(categories));
app.get('/api/health',(_,res)=>res.json({ok:true,persistence:db?'postgresql':'memory'}));
app.post('/api/rooms',wrap((req,res)=>{const x=create(req.body.name,req.body.practice);broadcast(x.room);res.status(201).json({code:x.room.code,playerId:x.playerId});}));
app.post('/api/rooms/:code/join',wrap((req,res)=>{const r=rooms.get(req.params.code.toUpperCase());if(!r)throw Error('Room not found. Check the six-character code.');const playerId=join(r,req.body.name);broadcast(r);res.json({code:r.code,playerId});}));
app.get('/api/rooms/:code',wrap((req,res)=>{const r=rooms.get(req.params.code.toUpperCase());if(!r) return res.status(404).json({error:'Room not found.'});res.json(publicRoom(r));}));
app.use((e,req,res,next)=>res.status(400).json({error:e.message}));
io.on('connection',socket=>{
 socket.on('attach',({code,playerId},ack=()=>{})=>{const r=rooms.get(code),p=r?.players.find(p=>p.id===playerId);if(!p)return ack({error:'Session not found. Join the room again.'});const old=[...io.sockets.sockets.values()].find(s=>s.id!==socket.id&&s.data.playerId===playerId);if(old)old.disconnect(true);socket.data={code,playerId};socket.join(code);p.connected=true;socket.emit('identity',String(r.players.indexOf(p)));broadcast(r);ack({ok:true});});
 socket.on('action',(data,ack=()=>{})=>{try{const r=rooms.get(socket.data.code),p=r?.players.find(p=>p.id===socket.data.playerId);if(!p)throw Error('Join a room first.');switch(data.type){case 'ready':if(r.status!=='lobby')throw Error('Draft already started.');p.ready=!p.ready;break;case 'category':if(p.id!==r.hostId||r.status!=='lobby')throw Error('Only the host can set the category in the lobby.');if(data.value!=='random'&&!categories.some(c=>c.id===data.value))throw Error('Unknown category.');r.categoryId=data.value;break;case 'start':if(p.id!==r.hostId)throw Error('Only the host can start.');start(r);break;case 'bid':case 'pass':act(r,p.id,data.type,data.amount);break;case 'vote':vote(r,p.id,data.target);break;case 'replay':if(p.id!==r.hostId||r.status!=='results')throw Error('Only the host can restart a finished game.');r.status='lobby';r.votes={};r.results=[];r.round=0;r.players.forEach(p=>{p.budget=20;p.cards=[];p.ready=p.bot;});break;default:throw Error('Unknown action.');}broadcast(r);ack({ok:true});}catch(e){ack({error:e.message});}});
 socket.on('disconnect',()=>{const r=rooms.get(socket.data.code),p=r?.players.find(p=>p.id===socket.data.playerId);if(p){p.connected=false;const replacement=r.players.find(p=>p.connected&&!p.bot);if(r.hostId===p.id&&replacement)r.hostId=replacement.id;broadcast(r);}});
});
setInterval(()=>{for(const r of rooms.values()){if(r.status==='auction'){const p=r.players[r.turn];if(p.bot||!p.connected){const max=p.budget-(3-p.cards.length);act(r,p.id,r.bid<max&&(r.bid===0||Math.random()>.55)?'bid':'pass',r.bid+1);broadcast(r);}}else if(r.status==='voting'){for(const p of r.players.filter(p=>p.bot)){if(r.votes[p.id]===undefined){const targets=r.players.map((x,i)=>i).filter(i=>r.players[i].id!==p.id);vote(r,p.id,String(targets[Math.floor(Math.random()*targets.length)]));broadcast(r);}}}if(Date.now()-r.updatedAt>24*3600000){rooms.delete(r.code);if(db)db.roomSnapshot.deleteMany({where:{code:r.code}}).catch(console.error);}}},1800);
server.listen(process.env.PORT||3001,()=>console.log('Draft Wars server on http://localhost:3001'));


