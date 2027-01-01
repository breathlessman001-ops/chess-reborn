const http=require('http'),fs=require('fs'),{WebSocketServer}=require('ws'),{createClient}=require('@supabase/supabase-js'),{lobby}=require('./game');
const{SUPABASE_URL:url,SUPABASE_ANON_KEY:anon,SUPABASE_SERVICE_ROLE_KEY:secret,PORT=3000}=process.env;
if(!url||!anon||!secret)throw new Error('Set SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY');
const db=createClient(url,secret,{auth:{persistSession:false}});
const L=lobby({record:async m=>{const{error}=await db.rpc('record_match',{p_gold:m.gold,p_crimson:m.crimson,p_winner:m.winner,p_reason:m.reason,p_plies:m.plies});if(error)throw error}});
const server=http.createServer((q,s)=>{
 const missing=['SUPABASE_URL','SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY'].filter(k=>!process.env[k]);
if(missing.length)throw new Error('Missing: '+missing.join(', ')+' | Supabase names seen: '+JSON.stringify(Object.keys(process.env).filter(k=>/supa/i.test(k))));
 s.setHeader('content-type','text/html; charset=utf-8');s.end(fs.readFileSync(__dirname+'/public/index.html'))});
const wss=new WebSocketServer({server,maxPayload:2048});
wss.on('connection',ws=>{let conn,busy=false,count=0;const reset=setInterval(()=>count=0,1000);ws.alive=true;ws.on('pong',()=>ws.alive=true);
 ws.on('message',async raw=>{if(++count>10)return ws.close();let m;try{m=JSON.parse(raw)}catch{return}if(!m)return;
  try{if(m.t==='auth'){if(conn||busy)return;busy=true;
    const{data}=await db.auth.getUser(String(m.token));if(!data?.user)return ws.close();
    const{data:p}=await db.from('profiles').select('username,rating').eq('id',data.user.id).single();if(!p||ws.readyState!==1)return ws.close();
    conn={user:{id:data.user.id,name:p.username,rating:p.rating},send:x=>ws.readyState===1&&ws.send(x)};conn.send('{"t":"ready"}');L.connect(conn)}
   else if(conn)L.message(conn,m)}catch(e){console.error(e.message)}});
 ws.on('close',()=>{clearInterval(reset);if(conn)L.drop(conn)})});
setInterval(()=>L.tick(),1000);
setInterval(()=>wss.clients.forEach(w=>{if(!w.alive)return w.terminate();w.alive=false;w.ping()}),15000);
server.listen(PORT,()=>console.log('Chess Reborn on '+PORT));
