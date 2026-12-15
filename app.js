const socket = io();
const $ = id => document.getElementById(id);
let myName = "", roomCode = "", isHost = false, timerInterval = null, currentQuestion = null, answered = false;
function show(id){["home","lobby","game","results"].forEach(x=>$(x).classList.toggle("hidden",x!==id));}
function msg(id,text){$(id).textContent=text||"";}
function playerName(){return $("name").value.trim().slice(0,18)||"Player";}
$("create").onclick=()=>{myName=playerName();socket.emit("create-room",{name:myName},res=>{if(!res.ok)return msg("homeMsg","Could not create room.");roomCode=res.code;isHost=true;enterLobby();});};
$("join").onclick=()=>{myName=playerName();const code=$("roomCode").value.trim().toUpperCase();if(!code)return msg("homeMsg","Enter a room code first.");socket.emit("join-room",{name:myName,code},res=>{if(!res.ok)return msg("homeMsg",res.message);roomCode=res.code;isHost=false;enterLobby();});};
function enterLobby(){ $("code").textContent=roomCode; $("hostControls").classList.toggle("hidden",!isHost);msg("homeMsg","");show("lobby");}
$("copy").onclick=async()=>{try{await navigator.clipboard.writeText(roomCode);$("copy").textContent="Copied!";}catch(e){$("copy").textContent=roomCode;}};
$("start").onclick=()=>socket.emit("start-game",{code:roomCode,count:Number($("questionCount").value)});
socket.on("room-update",room=>{if(room.code!==roomCode)return;$("playerCount").textContent=room.players.length;$("players").innerHTML=room.players.map(p=>`<li><span>${escapeHtml(p.name)}${p.name===room.host?" 👑":""}</span><b>${p.score}</b></li>`).join("");});
socket.on("host-changed",data=>{isHost=true;$("hostControls").classList.remove("hidden");msg("lobbyMsg",`${data.host} is now the host.`);});
socket.on("new-question",q=>{currentQuestion=q;answered=false;show("game");$("progress").textContent=`QUESTION ${q.number} / ${q.total}`;$("category").textContent=q.category;$("difficulty").textContent=q.difficulty;$("question").textContent=q.question;$("feedback").textContent="";$("options").innerHTML="";q.options.forEach(option=>{const b=document.createElement("button");b.className="option";b.textContent=option;b.onclick=()=>submit(option,b);$("options").appendChild(b);});startTimer(q.seconds);});
function submit(answer,button){if(answered)return;answered=true;document.querySelectorAll(".option").forEach(b=>b.disabled=true);button.classList.add("selected");socket.emit("submit-answer",{code:roomCode,answer});}
socket.on("answer-result",r=>{msg("feedback",r.correct?"Correct! +100 points":"Not quite — keep going!");});
socket.on("answer-progress",p=>{msg("feedback",`${p.answered} of ${p.total} players have answered.`);});
socket.on("question-ended",data=>{clearInterval(timerInterval);document.querySelectorAll(".option").forEach(b=>{b.disabled=true;if(b.textContent===data.answer)b.classList.add("selected");});$("feedback").textContent=`Correct answer: ${data.answer}`;$("scores").innerHTML=data.leaderboard.map(p=>`<li><span>${escapeHtml(p.name)}</span><b>${p.score}</b></li>`).join("");});
socket.on("game-over",data=>{clearInterval(timerInterval);$("finalScores").innerHTML=data.leaderboard.map(p=>`<li><b>${escapeHtml(p.name)}</b> — ${p.score} points</li>`).join("");show("results");});
$("backHome").onclick=()=>{roomCode="";isHost=false;show("home");};
function startTimer(seconds){clearInterval(timerInterval);let left=seconds;$("timer").textContent=left;$("barFill").style.width="100%";timerInterval=setInterval(()=>{left--;if(left<0){clearInterval(timerInterval);return;}$("timer").textContent=left;$("barFill").style.width=`${left/seconds*100}%`;},1000);}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
