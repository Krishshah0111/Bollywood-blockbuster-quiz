const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const questions = require('./questions.json');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
app.use(express.static(__dirname));
const rooms = new Map();
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const clean = (v, n=24) => String(v || '').trim().slice(0,n);
function code(){let s='';for(let i=0;i<5;i++)s+=alphabet[Math.floor(Math.random()*alphabet.length)];return s;}
function snapshot(r){return {code:r.code, teams:[...r.teams.values()].map(t=>({id:t.id,name:t.name,score:t.score,connected:t.connected})), board:r.board.map(q=>({id:q.id,category:q.category,points:q.points,used:q.used})), current:r.current?{...r.current,question:r.current.question,answer:undefined}:null, buzzed:r.buzzed?{teamId:r.buzzed.teamId,teamName:r.buzzed.teamName}:null, phase:r.phase, hostConnected:!!r.host};}
function update(r){io.to(r.code).emit('state',snapshot(r));}
function emitNotice(r,message){io.to(r.code).emit('notice',message);}
io.on('connection',socket=>{
 socket.on('host-create',({name},cb)=>{let c=code();while(rooms.has(c))c=code();const board=questions.map((q,i)=>({...q,id:String(i),used:false}));const r={code:c,host:socket.id,hostName:clean(name,24)||'Host',teams:new Map(),board,current:null,buzzed:null,phase:'board',attempted:new Set()};rooms.set(c,r);socket.join(c);cb?.({ok:true,code:c});update(r);});
 socket.on('team-join',({code:c,name},cb)=>{c=String(c||'').toUpperCase().trim();const r=rooms.get(c);if(!r)return cb?.({ok:false,message:'Room code not found.'});const teamName=clean(name,24);if(!teamName)return cb?.({ok:false,message:'Enter your team name.'});let team=[...r.teams.values()].find(t=>t.name.toLowerCase()===teamName.toLowerCase());if(team){team.socketId=socket.id;team.connected=true;}else{team={id:socket.id,name:teamName,score:0,socketId:socket.id,connected:true};r.teams.set(team.id,team);}socket.join(c);socket.data.room=c;socket.data.teamId=team.id;cb?.({ok:true,code:c,teamId:team.id});update(r);});
 socket.on('host-rejoin',({code:c},cb)=>{const r=rooms.get(String(c||'').toUpperCase());if(!r)return cb?.({ok:false});r.host=socket.id;socket.join(r.code);cb?.({ok:true});update(r);});
 socket.on('select-question',({code:c,id})=>{const r=rooms.get(c);if(!r||r.host!==socket.id||r.phase!=='board')return;const q=r.board.find(x=>x.id===String(id));if(!q||q.used)return;r.current=q;r.current.used=true;r.buzzed=null;r.attempted=new Set();r.phase='question';io.to(r.code).emit('question', {category:q.category,points:q.points,question:q.question});update(r);});
 socket.on('buzz',({code:c})=>{const r=rooms.get(c);if(!r||r.phase!=='question'||r.buzzed)return;const team=r.teams.get(socket.data.teamId);if(!team||team.socketId!==socket.id||r.attempted.has(team.id))return;r.buzzed={teamId:team.id,teamName:team.name};r.phase='answering';io.to(r.code).emit('buzz-winner',{teamId:team.id,teamName:team.name});update(r);});
 socket.on('mark-answer',({code:c,correct})=>{const r=rooms.get(c);if(!r||r.host!==socket.id||r.phase!=='answering'||!r.buzzed)return;const team=r.teams.get(r.buzzed.teamId);if(!team)return;const value=r.current.points;if(correct){team.score+=r.attempted.size===0?value:Math.floor(value/2);r.phase='revealed';io.to(r.code).emit('answer-judgement',{correct:true,teamName:team.name,score:team.score,pointsAwarded:r.attempted.size===0?value:Math.floor(value/2)});io.to(r.host).emit('host-answer',{answer:r.current.answer});}else{team.score-=value;r.attempted.add(team.id);r.phase='question';io.to(r.code).emit('answer-judgement',{correct:false,teamName:team.name,score:team.score,pointsDeducted:value});r.buzzed=null;if([...r.teams.values()].every(t=>r.attempted.has(t.id))){r.phase='missed';io.to(r.code).emit('question-missed',{answer:r.current.answer});io.to(r.host).emit('host-answer',{answer:r.current.answer});}else{io.to(r.code).emit('re-buzz-open',{attempted:[...r.attempted]});}}update(r);});
 socket.on('reveal-answer',({code:c})=>{const r=rooms.get(c);if(!r||r.host!==socket.id||!r.current)return;r.phase='revealed';io.to(r.code).emit('answer-revealed',{answer:r.current.answer});io.to(r.host).emit('host-answer',{answer:r.current.answer});update(r);});
 socket.on('close-question',({code:c})=>{const r=rooms.get(c);if(!r||r.host!==socket.id||!r.current||!['question','answering'].includes(r.phase))return;r.buzzed=null;r.phase='missed';io.to(r.code).emit('question-missed',{answer:r.current.answer});io.to(r.host).emit('host-answer',{answer:r.current.answer});update(r);});
 socket.on('next-question',({code:c})=>{const r=rooms.get(c);if(!r||r.host!==socket.id||!['revealed','missed'].includes(r.phase))return;r.current=null;r.buzzed=null;r.phase='board';update(r);});
 socket.on('disconnect',()=>{for(const r of rooms.values()){if(r.host===socket.id){r.host=null;update(r);}const t=[...r.teams.values()].find(x=>x.socketId===socket.id);if(t){t.connected=false;update(r);}}});
});
server.listen(PORT,()=>console.log(`Bollywood quiz listening on ${PORT}`));
