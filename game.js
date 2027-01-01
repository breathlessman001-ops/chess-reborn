// Authoritative match logic. The rules are the same engine the browser uses (script#gbe in index.html).
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/public/index.html','utf8');
const GB=new Function(html.match(/<script id="gbe">([\s\S]*?)<\/script>/)[1]+';return GB')();
const side=c=>c?'Crimson':'Gold', TURN=90000;
function lobby({record,now=Date.now}){
 const rooms=new Map(),queue=[];
 const roomOf=u=>[...rooms.values()].find(r=>!r.over&&r.players.some(p=>p&&p.id===u));
 const send=(c,m)=>c&&c.send(JSON.stringify(m));
 function push(r,last){r.players.forEach((p,i)=>p&&send(p.conn,{t:'state',code:r.code,S:r.S,you:i,names:r.players.map(x=>x&&x.name+' ('+x.rating+')'),
   online:r.players.map(x=>!!x?.conn),left:r.deadline?r.deadline-now():0,seq:r.seq,log:r.log,over:r.over,last}))}
 function finish(r,winner,text){if(r.over)return;r.over=text;r.deadline=0;
  Promise.resolve(record({gold:r.players[0].id,crimson:r.players[1].id,winner,reason:text,plies:r.S.ply})).catch(e=>console.error('record failed',e.message))}
 function make(conn,o){const code=Math.random().toString(36).slice(2,8).toUpperCase();
  const map=GB.T[o.map]?o.map:'plains',f=GB.F[o.f]?o.f:'Vajra';
  const r={code,map,f:[f,f],players:[conn.user,null],S:null,seq:0,log:[],over:'',deadline:0};r.players[0]={...conn.user,conn};rooms.set(code,r);return r}
 function join(r,conn,f){r.players[1]={...conn.user,conn};if(GB.F[f])r.f[1]=f;r.S=GB.start(r.f[0],r.f[1],r.map);r.deadline=now()+TURN;push(r)}
 function message(conn,m){
  const u=conn.user.id;let r=roomOf(u);
  if(m.t==='create'||m.t==='queue'||m.t==='join'){
   if(r&&r.S)return push(r);
   if(r)rooms.delete(r.code);
   const q=queue.findIndex(c=>c.user.id===u);if(q>=0)queue.splice(q,1);
   if(m.t==='create')return send(conn,{t:'waiting',code:make(conn,m).code});
   if(m.t==='join'){const x=rooms.get(String(m.code).toUpperCase());return x&&!x.players[1]&&!x.over?join(x,conn,m.f):send(conn,{t:'error',msg:'Room not found or already full.'})}
   if(!queue.length){queue.push(conn);return send(conn,{t:'waiting'})}
   queue.sort((a,b)=>Math.abs(a.user.rating-conn.user.rating)-Math.abs(b.user.rating-conn.user.rating));
   const other=queue.shift();return join(make(other,m),conn,m.f)}
  if(!r||!r.S)return;
  const me=r.players.findIndex(p=>p.id===u);
  if(m.t==='resign'){finish(r,1-me,side(1-me)+' wins by surrender.');return push(r)}
  // seq must match: duplicate, late or replayed actions are refused
  if(m.seq!==r.seq||r.S.turn!==me||now()>r.deadline)return push(r);
  let last;
  if(m.t==='move'){const mv=GB.legal(r.S).find(x=>x.f===m.f&&x.t===m.to&&x.k===m.k);if(!mv)return push(r);
   const p=r.S.b[mv.f],cap=mv.k!=='G'&&r.S.b[mv.t];last={m:mv,v:cap};r.S=GB.apply(r.S,mv);
   r.log.push(side(me)+' '+GB.U[p.t][0]+' '+mv.f+'→'+mv.t+(mv.k?' ('+GB.U[p.t][2]+')':'')+(cap?', takes '+GB.U[cap.t][0]:''));r.deadline=now()+TURN}
  else if(m.t==='aid'){if(!Number.isInteger(m.i)||!GB.canAid(r.S,m.i))return push(r);
   const n=GB.aid(r.S,m.i),p=r.S.b[m.i];if(!GB.legal(n).length)return push(r);r.S=n;last={aid:m.i};r.log.push(side(me)+' uses '+GB.U[p.t][2])}
  else return;
  r.seq++;const end=GB.over(r.S);if(end)finish(r,end.includes('Gold wins')?0:end.includes('Crimson wins')?1:-1,end);push(r,last)}
 return{message,rooms,
  connect(conn){const r=roomOf(conn.user.id);if(r){const p=r.players.find(p=>p&&p.id===conn.user.id);p.conn=conn;r.S?push(r):send(conn,{t:'waiting',code:r.code})}},
  drop(conn){const q=queue.indexOf(conn);if(q>=0)queue.splice(q,1);const r=roomOf(conn.user.id);const p=r?.players.find(p=>p&&p.conn===conn);if(p){p.conn=null;r.S?push(r):rooms.delete(r.code)}},
  tick(){for(const r of rooms.values())if(r.over)rooms.delete(r.code);else if(r.deadline&&now()>r.deadline){finish(r,1-r.S.turn,side(1-r.S.turn)+' wins on time.');push(r)}}}
}
module.exports={lobby,GB};
