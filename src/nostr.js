// Backup path: Nostr ephemeral events (kind 20000-29999) on port 443. Same functions as Mqtt. Throwaway key per page load.
const P=2n**256n-2n**32n-977n,N=0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const G=[0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n,0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n,1n];
const te=new TextEncoder(),mod=(a,m=P)=>{const r=a%m;return r<0n?r+m:r};
const pow=(b,e)=>{let r=1n;for(b=mod(b);e>0n;e>>=1n){if(e&1n)r=r*b%P;b=b*b%P}return r};
const dbl=([x,y,z])=>{if(!y)return[0n,1n,0n];const s=mod(4n*x*y*y),m=3n*x*x%P,X=mod(m*m-2n*s);return[X,mod(m*(s-X)-8n*y*y*y*y),mod(2n*y*z)]};
const add=(p,q)=>{if(!p[2])return q;if(!q[2])return p;const a=p[2]*p[2]%P,b=q[2]*q[2]%P,u=p[0]*b%P,v=q[0]*a%P,s=p[1]*b*q[2]%P,t=q[1]*a*p[2]%P;
  if(u===v)return s===t?dbl(p):[0n,1n,0n];const h=mod(v-u),r=mod(t-s),h2=h*h%P,h3=h2*h%P,X=mod(r*r-h3-2n*u*h2);return[X,mod(r*(u*h2-X)-s*h3),h*p[2]%P*q[2]%P]};
const mul=k=>{let r=[0n,1n,0n],q=G;for(;k>0n;k>>=1n){if(k&1n)r=add(r,q);q=dbl(q)}const i=pow(r[2],P-2n),i2=i*i%P;return[r[0]*i2%P,r[1]*i2%P*i%P]};
const hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join(''),h32=n=>n.toString(16).padStart(64,'0'),unhex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
const sha=async b=>new Uint8Array(await crypto.subtle.digest('SHA-256',b)),cat=(...a)=>{const o=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){o.set(x,i);i+=x.length}return o};
const tag=async(t,...m)=>{const h=await sha(te.encode(t));return BigInt('0x'+hex(await sha(cat(h,h,...m))))};
const rnd=()=>{let k;do k=BigInt('0x'+hex(crypto.getRandomValues(new Uint8Array(32))));while(k===0n||k>=N);return k};
let d=rnd();const pub=mul(d);if(pub[1]&1n)d=N-d;const PX=h32(pub[0]);
async function sign(id){ // BIP340 with a fresh random nonce mixed with key and message
  let k=mod(await tag('BIP0340/nonce',unhex(h32(rnd())),unhex(h32(d)),unhex(id)),N);const R=mul(k);if(R[1]&1n)k=N-k;
  const e=mod(await tag('BIP0340/challenge',unhex(h32(R[0])),unhex(PX),unhex(id)),N);return h32(R[0])+h32(mod(k+e*d,N))}
export function nostrLink(url,topic,{onMessage,onState=()=>{}}){
  let ws,last=0,up=false,closed=false,tries=0,timer;const kind=21000,ids=new Set();
  const connect=()=>{if(closed)return;ws=new WebSocket(url);const g=setTimeout(()=>{try{ws.close()}catch{}},8000);
    ws.onopen=()=>ws.send(JSON.stringify(['REQ','d',{kinds:[kind],'#x':[topic],since:Math.floor(Date.now()/1000)-120}]));
    ws.onmessage=e=>{last=performance.now();let m;try{m=JSON.parse(e.data)}catch{return}
      if(m[0]==='EOSE'){clearTimeout(g);if(!up){up=true;tries=0;onState(url,true)}}
      else if(m[0]==='EVENT'&&m[2]&&!ids.has(m[2].id)){ids.add(m[2].id);try{onMessage(Uint8Array.from(atob(m[2].content),c=>c.charCodeAt(0)),url)}catch{}}
      else if(m[0]==='OK'&&m[2]===false)console.warn(url,m[3])};
    ws.onclose=()=>{clearTimeout(g);if(up)onState(url,false);up=false;if(!closed)timer=setTimeout(connect,Math.min(30000,1000*2**tries++)+Math.random()*800)};ws.onerror=()=>{}};
  connect();
  return{url,get up(){return up},get last(){return last},kick(){last=performance.now();const w=ws;w.onclose?.();w.onclose=w.onmessage=null;w.close()},send(bytes){if(!up||ws.readyState!==1)return false;(async()=>{
      const content=btoa(String.fromCharCode(...bytes)),created_at=Math.floor(Date.now()/1000),tags=[['x',topic]];
      const id=hex(await sha(te.encode(JSON.stringify([0,PX,created_at,kind,tags,content]))));
      ws.readyState===1&&ws.send(JSON.stringify(['EVENT',{id,pubkey:PX,created_at,kind,tags,content,sig:await sign(id)}]))})();return true},
    close(){closed=true;clearTimeout(timer);try{ws.close()}catch{}}};
}
