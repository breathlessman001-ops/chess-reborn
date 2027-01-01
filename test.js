const assert=require('assert'),{lobby,GB}=require('./game');
const results=[];let time=0;const L=lobby({record:m=>results.push(m),now:()=>time});
const player=(id)=>{const c={user:{id,name:id,rating:1000},got:[],send:x=>c.got.push(JSON.parse(x))};return c};
const last=c=>c.got.at(-1),a=player('a'),b=player('b'),x=player('x');
L.message(a,{t:'create',map:'plains',f:'Vajra'});const code=last(a).code;
L.message(b,{t:'join',code,f:'Garuda'});
assert.deepStrictEqual(last(a).S,last(b).S);assert.strictEqual(last(a).S.b.filter(Boolean).length,64);
const mv=GB.legal(last(a).S)[0],req={t:'move',f:mv.f,to:mv.t,k:mv.k,seq:0};
L.message(b,req);assert.strictEqual(last(b).seq,0,'out of turn');
L.message(a,{...req,to:0});assert.strictEqual(last(a).seq,0,'illegal move');
L.message(x,req);assert.strictEqual(x.got.length,0,'outsider');
L.message(a,req);assert.strictEqual(last(b).seq,1);assert.deepStrictEqual(last(a).S,last(b).S);
L.message(a,req);assert.strictEqual(last(a).seq,1,'duplicate');
L.drop(b);assert.strictEqual(last(a).online[1],false);const b2=player('b');L.connect(b2);assert.strictEqual(last(b2).seq,1,'reconnect');
time=1e6;L.tick();L.tick();assert.strictEqual(results.length,1);assert.strictEqual(results[0].winner,0);
L.message(a,{t:'queue'});L.message(b2,{t:'queue'});assert.strictEqual(last(a).t,'state','matchmaking');
L.message(a,{t:'resign'});assert.strictEqual(results.length,2);
console.log('all match tests passed')
