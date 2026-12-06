// ValkNet App core — browser + Node (vm) compatible plain script. Crypto is the same code as playground/index.html,
// cross-checked against src/*.js by test/app.test.js. Only Uint8Array, BigInt, TextEncoder, crypto.getRandomValues, fetch.
'use strict';
// ═══ BEGIN app/vendor/mldsa65.js (inlined by tools/build-app.mjs — do not edit by hand) ═══
/*! @noble/post-quantum 0.7.1 ml_dsa65 (FIPS 204) — MIT, (c) Paul Miller (paulmillr.com). Bundled by tools/build-mldsa-vendor.mjs. */
(()=>{var Ve=Object.defineProperty;var Ze=(t,e,n)=>e in t?Ve(t,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):t[e]=n;var Y=(t,e,n)=>Ze(t,typeof e!="symbol"?e+"":e,n);function St(t){return t instanceof Uint8Array||ArrayBuffer.isView(t)&&t.constructor.name==="Uint8Array"&&"BYTES_PER_ELEMENT"in t&&t.BYTES_PER_ELEMENT===1}var Mt=t=>t?`"${t}" `:"";function G(t,e=""){if(typeof t!="number")throw new TypeError(Mt(e)+"expected number, got "+typeof t);if(!Number.isSafeInteger(t)||t<0)throw new RangeError(Mt(e)+"expected integer >= 0, got "+t);return t}function de(t,e=""){if(typeof t!="boolean")throw new TypeError(Mt(e)+"expected boolean, got type="+typeof t);return t}function _(t,e,n=""){if(St(t)&&(e===void 0||t.length===e))return t;e!==void 0&&G(e,"length");let o=St(t),s=e!==void 0?` of length ${e}`:"",r=o?`length=${t.length}`:`type=${typeof t}`,i=Mt(n)+"expected Uint8Array"+s+", got "+r;throw o?new RangeError(i):new TypeError(i)}function he(t){if(typeof t!="function"||typeof t.create!="function")throw new TypeError("expected hash wrapped by utils.createHasher");if(G(t.outputLen),G(t.blockLen),t.outputLen<1||t.blockLen<1)throw new Error("hash blockLen / outputLen must be >= 1")}var qe=(t,e)=>{if(t===null||typeof t!="object"||Array.isArray(t))throw new TypeError((e==="object"?"":`"${e}" `)+"expected object, got type="+typeof t)},ae=(t,e)=>{qe(t,e);let n=Object.getPrototypeOf(t);if(n!==Object.prototype&&n!==null)throw new TypeError(`"${e}" expected plain object`);if(Object.hasOwn(t,"__proto__"))throw new TypeError(`"${e}.__proto__" is not allowed`)};function Pt(t,e=!0){if(t.destroyed)throw new Error("hash was destroyed");if(e&&t.finished)throw new Error("digest() was already called")}function ye(t,e){_(t,void 0,"output");let n=e.outputLen;if(!(t.length>=n))throw new RangeError('"output" expected length >= '+n)}function Ct(t){return new Uint32Array(t.buffer,t.byteOffset,Math.floor(t.byteLength/4))}function Ft(...t){for(let e=0;e<t.length;e++)t[e].fill(0)}var ge=new Uint8Array(new Uint32Array([287454020]).buffer)[0]===68;function We(t){return t<<24&4278190080|t<<8&16711680|t>>>8&65280|t>>>24&255}function Qe(t){for(let e=0;e<t.length;e++)t[e]=We(t[e]);return t}var Kt=ge?t=>t:Qe,Je=typeof Uint8Array.from([]).toHex=="function"&&typeof Uint8Array.fromHex=="function",tn=Array.from({length:256},(t,e)=>e.toString(16).padStart(2,"0"));function xe(t){if(_(t),Je)return t.toHex();let e="";for(let n=0;n<t.length;n++)e+=tn[t[n]];return e}function zt(...t){let e=0;for(let o=0;o<t.length;o++){let s=t[o];_(s),e+=s.length}let n=new Uint8Array(e);for(let o=0,s=0;o<t.length;o++){let r=t[o];n.set(r,s),s+=r.length}return n}function Gt(t,e,n="opts"){return ae(t,"defaults"),e!==void 0&&ae(e,n),Object.assign(Object.create(null),t,e)}function we(t,e={}){if(typeof t!="function")throw new TypeError('"hashCons" expected function, got type='+typeof t);e=Gt({},e,"info");let n=(s,r)=>t(r).update(s).digest(),o=t(void 0);return n.outputLen=o.outputLen,n.blockLen=o.blockLen,n.canXOF=o.canXOF,n.create=s=>t(s),Object.assign(n,e),Object.freeze(n)}function be(t=32){G(t,"bytesLength");let e=typeof globalThis=="object"?globalThis.crypto:null;if(typeof e?.getRandomValues!="function")throw new Error("crypto.getRandomValues must be defined");if(t>65536)throw new RangeError(`"bytesLength" expected <= 65536, got ${t}`);return e.getRandomValues(new Uint8Array(t))}var Dt=t=>({oid:Uint8Array.from([6,9,96,134,72,1,101,3,4,2,t])});/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */function Yt(t,e="object"){if(t===null||typeof t!="object"||Array.isArray(t))throw new TypeError(e==="object"?"expected valid options object":`"${e}" expected object, got type=${typeof t}`);return t}var en=t=>t?`"${t}" `:"";function me(t,e=""){if(typeof t!="boolean")throw new TypeError(en(e)+"expected boolean, got type="+typeof t);return t}function Ee(t,e={},n={},o="object"){Yt(t,o),Yt(e,"fields"),Yt(n,"optFields");function s(i,h,l){let g=o==="object"?`param "${String(i)}"`:`"${o}.${String(i)}"`,L=t[i];if(!Object.hasOwn(t,i)&&(l?L!==void 0:h!=="function"))throw new TypeError(`${g} is invalid: expected own property`);if(l&&L===void 0)return;let b=typeof L;if(b!==h||L===null)throw new TypeError(`${g} is invalid: expected ${h}, got ${b}`)}let r=(i,h)=>Object.entries(i).forEach(([l,g])=>s(l,g,h));r(e,!1),r(n,!0)}var Ut=BigInt(4294967295),Te=BigInt(32);function nn(t,e=!1){return e?{h:Number(t&Ut),l:Number(t>>Te&Ut)}:{h:Number(t>>Te&Ut)|0,l:Number(t&Ut)|0}}function Ae(t,e=!1){let n=t.length,o=new Uint32Array(n),s=new Uint32Array(n);for(let r=0;r<n;r++){let{h:i,l:h}=nn(t[r],e);[o[r],s[r]]=[i,h]}return[o,s]}var on=BigInt(0),Tt=BigInt(1),rn=BigInt(2),sn=BigInt(7),cn=BigInt(256),fn=BigInt(113),Le=[],_e=[],ke=[];for(let t=0,e=Tt,n=1,o=0;t<24;t++){[n,o]=[o,(2*n+3*o)%5],Le.push(2*(5*o+n)),_e.push((t+1)*(t+2)/2%64);let s=on;for(let r=0;r<7;r++)e=(e<<Tt^(e>>sn)*fn)%cn,e&rn&&(s^=Tt<<(Tt<<BigInt(r))-Tt);ke.push(s)}var je=Ae(ke,!0),un=je[0],ln=je[1],pn=(t,e,n)=>t<<n|e>>>32-n,an=(t,e,n)=>e<<n|t>>>32-n,dn=(t,e,n)=>e<<n-32|t>>>64-n,hn=(t,e,n)=>t<<n-32|e>>>64-n,Oe=(t,e,n)=>n>32?dn(t,e,n):pn(t,e,n),Be=(t,e,n)=>n>32?hn(t,e,n):an(t,e,n),Et=new Uint32Array(5*2);function yn(t,e=24){if(!(t instanceof Uint32Array))throw new TypeError('"s" expected Uint32Array(50), got type='+typeof t);if(t.length!==50)throw new RangeError('"s" expected Uint32Array(50), got length='+t.length);if(G(e,"rounds"),e<1||e>24)throw new Error('"rounds" expected integer 1..24');for(let n=24-e;n<24;n++){for(let r=0;r<10;r++)Et[r]=t[r]^t[r+10]^t[r+20]^t[r+30]^t[r+40];for(let r=0;r<10;r+=2){let i=(r+8)%10,h=(r+2)%10,l=Et[h],g=Et[h+1],L=Oe(l,g,1)^Et[i],b=Be(l,g,1)^Et[i+1];for(let I=0;I<50;I+=10)t[r+I]^=L,t[r+I+1]^=b}let o=t[2],s=t[3];for(let r=0;r<24;r++){let i=_e[r],h=Oe(o,s,i),l=Be(o,s,i),g=Le[r];o=t[g],s=t[g+1],t[g]=h,t[g+1]=l}for(let r=0;r<50;r+=10){let i=t[r],h=t[r+1],l=t[r+2],g=t[r+3];t[r]^=~t[r+2]&t[r+4],t[r+1]^=~t[r+3]&t[r+5],t[r+2]^=~t[r+4]&t[r+6],t[r+3]^=~t[r+5]&t[r+7],t[r+4]^=~t[r+6]&t[r+8],t[r+5]^=~t[r+7]&t[r+9],t[r+6]^=~t[r+8]&i,t[r+7]^=~t[r+9]&h,t[r+8]^=~i&l,t[r+9]^=~h&g}t[0]^=un[n],t[1]^=ln[n]}Ft(Et)}var vt=class t{constructor(e,n,o,s=!1,r=24){Y(this,"state");Y(this,"pos",0);Y(this,"posOut",0);Y(this,"finished",!1);Y(this,"state32");Y(this,"destroyed",!1);Y(this,"blockLen");Y(this,"suffix");Y(this,"outputLen");Y(this,"canXOF");Y(this,"enableXOF",!1);Y(this,"rounds");if(G(e,"blockLen"),G(n,"suffix"),G(r,"rounds"),de(s,"enableXOF"),this.blockLen=e,this.suffix=n,this.outputLen=o,this.enableXOF=s,this.canXOF=s,this.rounds=r,G(o,"outputLen"),!(0<e&&e<200))throw new Error('"blockLen" must be 1..199');this.state=new Uint8Array(200),this.state32=Ct(this.state)}clone(){return this._cloneInto()}keccak(){Kt(this.state32),yn(this.state32,this.rounds),Kt(this.state32),this.posOut=0,this.pos=0}update(e){Pt(this),_(e);let{blockLen:n,state:o,state32:s}=this,r=e.length,i=n%4===0&&e.byteOffset%4===0,h=n/4,l=i&&r>=n?Ct(e):void 0;for(let g=0;g<r;){if(l!==void 0&&this.pos===0&&g%4===0&&r-g>=n){for(let b=0,I=g/4;b<h;b++)s[b]^=l[I+b];g+=n,this.pos=n,this.keccak();continue}let L=Math.min(n-this.pos,r-g);for(let b=0;b<L;b++)o[this.pos++]^=e[g++];this.pos===n&&this.keccak()}return this}finish(){if(this.finished)return;this.finished=!0;let{state:e,suffix:n,pos:o,blockLen:s}=this;e[o]^=n,n&128&&o===s-1&&this.keccak(),e[s-1]^=128,this.keccak()}writeInto(e){Pt(this,!1),_(e),this.finish();let n=this.state,{blockLen:o}=this;for(let s=0,r=e.length;s<r;){this.posOut>=o&&this.keccak();let i=Math.min(o-this.posOut,r-s);e.set(n.subarray(this.posOut,this.posOut+i),s),this.posOut+=i,s+=i}return e}xofInto(e){if(!this.enableXOF)throw new Error("XOF is not enabled");return this.writeInto(e)}xof(e){return G(e),this.xofInto(new Uint8Array(e))}digestInto(e){if(ye(e,this),this.finished)throw new Error("digest() was already called");this.writeInto(e.length===this.outputLen?e:e.subarray(0,this.outputLen)),this.destroy()}digest(){let e=new Uint8Array(this.outputLen);return this.digestInto(e),e}destroy(){this.destroyed=!0,Ft(this.state)}_cloneInto(e){let{blockLen:n,suffix:o,outputLen:s,rounds:r,enableXOF:i}=this;return e||(e=new t(n,o,s,i,r)),e.blockLen=n,e.state32.set(this.state32),e.pos=this.pos,e.posOut=this.posOut,e.finished=this.finished,e.rounds=r,e.suffix=o,e.outputLen=s,e.enableXOF=i,e.canXOF=this.canXOF,e.destroyed=this.destroyed,e}};var Ie=(t,e,n,o={})=>we((s={})=>(s=Gt({},s),new vt(e,t,s.dkLen===void 0?n:s.dkLen,!0)),o),Se=Ie(31,168,16,Dt(11)),D=Ie(31,136,32,Dt(12));function At(t,e="n"){if(typeof t!="number")throw new TypeError(`wrong u32 integer "${e}": expected number, got type=${typeof t}`);if(!Number.isSafeInteger(t)||t<0||t>4294967295)throw new RangeError(`wrong u32 integer "${e}": expected 0..4294967295, got ${t}`);return t}function Ue(t){return At(t,"x"),(t&t-1)===0&&t!==0}function Xt(t,e){if(At(t),typeof e!="number")throw new TypeError('"bits" expected number, got type='+typeof e);if(!Number.isSafeInteger(e)||e<0||e>32)throw new Error(`expected integer 0 <= bits <= 32, got ${e}`);let n=0;for(let o=0;o<e;o++,t>>>=1)n=n<<1|t&1;return n>>>0}function $e(t){return At(t),31-Math.clz32(t)}function Me(t){if(!t||typeof t!="object"||typeof t.length!="number")throw new TypeError('"values" expected array-like, got type='+typeof t);let e=t.length;if(!Ue(e))throw new Error("expected positive power-of-two length, got "+e);let n=$e(e);for(let o=0;o<e;o++){let s=Xt(o,n);if(o<s){let r=t[o];t[o]=t[s],t[s]=r}}return t}var Vt=(t,e)=>{Ee(e,{N:"number",roots:"object",dit:"boolean"},{invertButterflies:"boolean",skipStages:"number",brp:"boolean"},"coreOpts");let{N:n,roots:o,dit:s,invertButterflies:r=!1,skipStages:i=0,brp:h=!0}=e;At(n,"coreOpts.N");let l=$e(n);if(!Ue(n))throw new Error("FFT: Polynomial size should be power of two");At(i,"coreOpts.skipStages");let g=l===0?0:l-1;if(i>g)throw new Error(`FFT: wrong skipStages: expected 0 <= skipStages <= ${g}`);if(o.length!==n)throw new Error(`FFT: wrong roots length: expected ${n}, got ${o.length}`);let L=s!==r;return b=>{if(b.length!==n)throw new Error("FFT: wrong Polynomial length");s&&h&&Me(b);for(let I=0,lt=1;I<l-i;I++){let J=s?I+1+i:l-I,tt=1<<J,et=tt>>1,bt=n>>J;for(let pt=0;pt<n;pt+=tt)for(let d=0,w=lt++;d<et;d++){let B=r?s?n-w:w:d*bt,X=pt+d,K=pt+d+et,S=o[B],z=b[K],R=b[X];if(L){let F=t.mul(z,S);b[X]=t.add(R,F),b[K]=t.sub(R,F)}else r?(b[X]=t.add(z,R),b[K]=t.mul(t.sub(z,R),S)):(b[X]=t.add(R,z),b[K]=t.mul(t.sub(R,z),S))}}return!s&&h&&Me(b),b}};/*! noble-post-quantum - MIT License (c) 2024 Paul Miller (paulmillr.com) */var ct=_;var Zt=be;function gn(t,e,n=()=>{}){if(!Array.isArray(t))throw new TypeError(`"${e}" expected array, got type=${typeof t}`);for(let o=0;o<t.length;o++)n(t[o],`${e}[${o}]`);return t}function xn(t,e="object"){if(t===null||typeof t!="object"||Array.isArray(t))throw new TypeError(e==="object"?"expected valid options object":`"${e}" expected object, got type=${typeof t}`);return t}function qt(t,e){if(t=_(t),e=_(e),t.length!==e.length)return!1;let n=0;for(let o=0;o<t.length;o++)n|=t[o]^e[o];return n===0}function wn(t){if(St(t))throw new TypeError('"opts" expected object, got Uint8Array');xn(t,"opts");let e=Object.getPrototypeOf(t);if(e!==null&&e!==Object.prototype)throw new TypeError('"opts" expected a plain object')}var bn=Object.freeze(["context"]),mn=Object.freeze(["context","extraEntropy"]);function $t(t,e){wn(t);let n=Object.assign(Object.create(null),t);for(let[o,s]of Object.entries(n))if(s!==void 0&&!e.includes(o))throw new TypeError('unexpected option "'+String(o)+'"; expected one of: '+e.join(", "));return Object.freeze(n)}function Wt(t,e=bn){let n=$t(t,e);return n.context!==void 0&&_(n.context,void 0,"opts.context"),n}function Rt(t,e=mn){let n=$t(t,e);return n.context!==void 0&&_(n.context,void 0,"opts.context"),n.extraEntropy!==!1&&n.extraEntropy!==void 0&&_(n.extraEntropy,void 0,"opts.extraEntropy"),n}function Ot(t,...e){let n=s=>typeof s=="number"?s:s.bytesLen,o=e.reduce((s,r)=>s+n(r),0);return{bytesLen:o,encode:s=>{let r=new Uint8Array(o);for(let i=0,h=0;i<e.length;i++){let l=e[i],g=n(l),L=typeof l=="number"?s[i]:l.encode(s[i]);_(L,g,t),r.set(L,h),typeof l!="number"&&L.fill(0),h+=g}return r},decode:s=>{_(s,o,t);let r=[];for(let i of e){let h=n(i),l=s.subarray(0,h);r.push(typeof i=="number"?l:i.decode(l)),s=s.subarray(h)}return r}}}function xt(t,e){let n=t,o=e*n.bytesLen;return{bytesLen:o,encode:s=>{let r=gn(s,"u");if(r.length!==e)throw new RangeError(`vecCoder.encode: wrong length=${r.length}. Expected: ${e}`);let i=new Uint8Array(o);for(let h=0,l=0;h<r.length;h++){let g=n.encode(r[h]);i.set(g,l),g.fill(0),l+=g.length}return i},decode:s=>{_(s,o);let r=[];for(let i=0;i<s.length;i+=n.bytesLen)r.push(n.decode(s.subarray(i,i+n.bytesLen)));return r}}}function $(...t){for(let e of t)if(Array.isArray(e))for(let n of e)n.fill(0);else e.fill(0)}function Qt(t){if(G(t,"bits"),t>32)throw new RangeError('"bits" expected <= 32, got '+t);return t===32?4294967295:~(-1<<t)>>>0}var Re=Uint8Array.of();function Jt(t,e=Re){if(_(t,void 0,"msg"),_(e,void 0,"ctx"),e.length>255)throw new RangeError("context should be 255 bytes or less");return zt(new Uint8Array([0,e.length]),e,t)}var En=Uint8Array.from([6,9,96,134,72,1,101,3,4,2]),Tn={"060960864801650304020b":32,"060960864801650304020c":64};function te(t,e=0){if(typeof t!="function"||typeof t.create!="function")throw new TypeError('"hash" expected hash function, got type='+typeof t);he(t),G(e,"requiredStrength");let n=t.oid;if(_(n,void 0,"hash.oid"),!qt(n.subarray(0,10),En))throw new Error('"hash.oid" is invalid: expected NIST hash');let o=Tn[xe(n)];if(o!==void 0&&t.outputLen!==o)throw new Error("Pre-hash XOF output length must be "+o+" bytes for this OID, got: "+t.outputLen);let s=t.outputLen*8/2;if(e>s)throw new Error("Pre-hash security strength too low: "+s+", required: "+e)}function ee(t,e,n=Re){if(te(t),_(e,void 0,"msg"),_(n,void 0,"ctx"),n.length>255)throw new RangeError("context should be 255 bytes or less");let o=t(e);return zt(new Uint8Array([1,n.length]),n,t.oid,o)}/*! noble-post-quantum - MIT License (c) 2024 Paul Miller (paulmillr.com) */var Ne=t=>{let{newPoly:e,N:n,Q:o,F:s,ROOT_OF_UNITY:r,brvBits:i,isKyber:h}=t,l=(d,w=o)=>{let B=d%w|0;return(B>=0?B|0:w+B|0)|0},g=(d,w=o)=>{let B=l(d,w)|0;return(B>w>>1?B-w|0:B)|0};function L(){let d=e(n);for(let w=0;w<n;w++){let B=Xt(w,i),X=BigInt(r)**BigInt(B)%BigInt(o);d[w]=Number(X)|0}return d}let b=L(),I=d=>{throw new Error("not implemented")},lt=h?{add:(d,w)=>{let B=d+w|0;return B>=o?B-o|0:B},sub:(d,w)=>{let B=d-w|0;return B<0?B+o|0:B},mul:(d,w)=>l((d|0)*(w|0))|0,inv:I}:{add:(d,w)=>l((d|0)+(w|0))|0,sub:(d,w)=>l((d|0)-(w|0))|0,mul:(d,w)=>l((d|0)*(w|0))|0,inv:I},J={N:n,roots:b,invertButterflies:!0,skipStages:h?1:0,brp:!1},tt=Vt(lt,{dit:!1,...J}),et=Vt(lt,{dit:!0,...J}),bt={encode:d=>tt(d),decode:d=>{et(d);for(let w=0;w<d.length;w++)d[w]=l(s*d[w]);return d}};return{mod:l,smod:g,nttZetas:b,NTT:{encode:d=>bt.encode(d),decode:d=>bt.decode(d)},bitsCoder:(d,w)=>{for(let K=0,S=0;K<n;K++)S+=d,S>32&&Qt(S),S%=8;let B=Qt(d),X=d*(n/8);return{bytesLen:X,encode:K=>{let S=K,z=new Uint8Array(X);for(let R=0,F=0,nt=0,_t=0;R<S.length;R++)for(F|=(w.encode(S[R])&B)<<nt,nt+=d;nt>=8;nt-=8,F>>=8)z[_t++]=F&255;return z},decode:K=>{let S=e(n);for(let z=0,R=0,F=0,nt=0;z<K.length;z++)for(R|=K[z]<<F,F+=8;F>=d;F-=d,R>>=d)S[nt++]=w.decode(R&B);return S}}}}},He=t=>(e,n)=>{n||(n=t.blockLen);let o=new Uint8Array(e.length+2);o.set(e);let s=e.length,r=new Uint8Array(n),i=t.create({}),h=0,l=0;return{stats:()=>({calls:h,xofs:l}),get:(g,L)=>(o[s+0]=g,o[s+1]=L,i.destroy(),i=t.create({}).update(o),h++,()=>(l++,i.xofInto(r))),clean:()=>{i.destroy(),$(r,o)}}},Pe=He(Se),Ce=He(D);/*! noble-post-quantum - MIT License (c) 2024 Paul Miller (paulmillr.com) */var Fe=Object.freeze(["extraEntropy","externalMu"]),An=Object.freeze(["externalMu"]);function Ke(t,e){let n=$t(t,e);return n.externalMu!==void 0&&me(n.externalMu,"opts.externalMu"),n}var O=256,ut=8380417,On=1753,Bn=8347681,wt=13,ne=Math.floor((ut-1)/88)|0,oe=Math.floor((ut-1)/32)|0,Ln=Object.freeze({2:Object.freeze({K:4,L:4,D:wt,GAMMA1:2**17,GAMMA2:ne,TAU:39,ETA:2,OMEGA:80}),3:Object.freeze({K:6,L:5,D:wt,GAMMA1:2**19,GAMMA2:oe,TAU:49,ETA:4,OMEGA:55}),5:Object.freeze({K:8,L:7,D:wt,GAMMA1:2**19,GAMMA2:oe,TAU:60,ETA:2,OMEGA:75})}),v=t=>new Int32Array(t),E=Ne({N:O,Q:ut,F:Bn,ROOT_OF_UNITY:On,newPoly:v,isKyber:!1,brvBits:8}),ze=t=>t,Bt=(t,e=ze,n=ze)=>E.bitsCoder(t,{encode:o=>e(n(o)),decode:o=>n(e(o))}),it=(t,e)=>{let n=t,o=e;for(let s=0;s<n.length;s++)n[s]=E.mod(n[s]+o[s]);return n},Ge=(t,e)=>{let n=t,o=e;for(let s=0;s<n.length;s++)n[s]=E.mod(n[s]-o[s]);return n},_n=t=>{let e=t;for(let n=0;n<O;n++)e[n]<<=wt;return e},Lt=(t,e)=>{let n=t;for(let o=0;o<O;o++)if(Math.abs(E.smod(n[o]))>=e)return!0;return!1},ft=(t,e)=>{let n=t,o=e,s=v(O);for(let r=0;r<n.length;r++)s[r]=E.mod(n[r]*o[r]);return s};function Nt(t){let e=t,n=v(O);for(let o=0;o<O;){let s=e();if(s.length%3)throw new Error("RejNTTPoly: unaligned block");for(let r=0;o<O&&r<=s.length-3;r+=3){let i=(s[r+0]|s[r+1]<<8|s[r+2]<<16)&8388607;i<ut&&(n[o++]=i)}}return n}function kn(t){let e=t,{K:n,L:o,GAMMA1:s,GAMMA2:r,TAU:i,ETA:h,OMEGA:l}=e,{CRH_BYTES:g,TR_BYTES:L,C_TILDE_BYTES:b,XOF128:I,XOF256:lt,securityLevel:J}=e;if(![2,4].includes(h))throw new Error("Wrong ETA");if(![1<<17,1<<19].includes(s))throw new Error("Wrong GAMMA1");if(![ne,oe].includes(r))throw new Error("Wrong GAMMA2");let tt=i*h,et=c=>{let p=E.mod(c),f=E.smod(p,2*r)|0;return p-f===ut-1?{r1:0,r0:f-1|0}:{r1:Math.floor((p-f)/(2*r))|0,r0:f}},bt=c=>et(c).r1,pt=c=>et(c).r0,d=(c,p)=>c<=r||c>ut-r||c===ut-r&&p===0?0:1,w=Math.floor((ut-1)/(2*r)),B=(c,p)=>{let{r1:f,r0:u}=et(p);return c===1?u>0?E.mod(f+1,w)|0:E.mod(f-1,w)|0:f|0},X=c=>{let p=E.mod(c),f=E.smod(p,2**wt)|0;return{r1:Math.floor((p-f)/2**wt)|0,r0:f}},K={bytesLen:l+n,encode:c=>{let p=c;if(p===!1)throw new Error("hint.encode: hint is false");let f=new Uint8Array(l+n);for(let u=0,a=0;u<n;u++){for(let y=0;y<O;y++)p[u][y]!==0&&(f[a++]=y);f[l+u]=a}return f},decode:c=>{let p=[],f=0;for(let u=0;u<n;u++){let a=v(O);if(c[l+u]<f||c[l+u]>l)return!1;for(let y=f;y<c[l+u];y++){if(y>f&&c[y]<=c[y-1])return!1;a[c[y]]=1}f=c[l+u],p.push(a)}for(let u=f;u<l;u++)if(c[u]!==0)return!1;return p}},S=Bt(h===2?3:4,c=>h-c,c=>{if(!(-h<=c&&c<=h))throw new Error(`malformed key s1/s3 ${c} outside of ETA range [${-h}, ${h}]`);return c}),z=Bt(13,c=>(1<<wt-1)-c),R=Bt(10),F=Bt(s===1<<17?18:20,c=>E.smod(s-c)),nt=Bt(r===ne?6:4),_t=xt(nt,n),kt=Ot("publicKey",32,xt(R,n)),jt=Ot("secretKey",32,32,L,xt(S,o),xt(S,n),xt(z,n)),It=Ot("signature",b,xt(F,o),K),re=h===2?c=>c<15?2-c%5:!1:c=>c<9?4-c:!1;function se(c){let p=c,f=v(O);for(let u=0;u<O;){let a=p();for(let y=0;u<O&&y<a.length;y+=1){let m=re(a[y]&15),k=re(a[y]>>4&15);m!==!1&&(f[u++]=m),u<O&&k!==!1&&(f[u++]=k)}}return f}let ce=c=>{let p=v(O),f=D.create({}).update(c),u=new Uint8Array(D.blockLen);f.xofInto(u);let a=u.slice(0,8);for(let y=O-i,m=8,k=0,N=0;y<O;y++){let H=y+1;for(;H>y;)H=u[m++],!(m<D.blockLen)&&(f.xofInto(u),m=0);p[y]=p[H],p[H]=1-((a[k]>>N++&1)<<1),N>=8&&(k++,N=0)}return p},ie=c=>{let p=c,f=v(O),u=v(O);for(let a=0;a<p.length;a++){let{r0:y,r1:m}=X(p[a]);f[a]=y,u[a]=m}return{r0:f,r1:u}},Ye=(c,p)=>{let f=c,u=p;for(let a=0;a<O;a++)f[a]=B(u[a],f[a]);return f},ve=(c,p)=>{let f=c,u=p,a=v(O),y=0;for(let m=0;m<O;m++){let k=d(f[m],u[m]);a[m]=k,y+=k}return{v:a,cnt:y}},fe=32,ue=Ot("seed",32,64,32),V=Object.freeze({info:Object.freeze({type:"internal-ml-dsa"}),lengths:Object.freeze({secretKey:jt.bytesLen,publicKey:kt.bytesLen,seed:32,signature:It.bytesLen,signRand:fe}),keygen:c=>{let p=new Uint8Array(34),f=c===void 0;f&&(c=Zt(32)),ct(c,32,"seed"),p.set(c),f&&$(c),p[32]=n,p[33]=o;let[u,a,y]=ue.decode(D(p,{dkLen:ue.bytesLen})),m=lt(a),k=[];for(let x=0;x<o;x++)k.push(se(m.get(x&255,x>>8&255)));let N=[];for(let x=o;x<o+n;x++)N.push(se(m.get(x&255,x>>8&255)));let H=k.map(x=>E.NTT.encode(x.slice())),P=[],C=[],q=I(u),M=v(O);for(let x=0;x<n;x++){$(M);for(let j=0;j<o;j++){let U=Nt(q.get(j,x));it(M,ft(U,H[j]))}E.NTT.decode(M);let{r0:dt,r1:T}=ie(it(M,N[x]));P.push(dt),C.push(T)}let Z=kt.encode([u,C]),ot=D(Z,{dkLen:L}),at=jt.encode([u,y,ot,k,N,P]);return q.clean(),m.clean(),$(u,a,y,k,N,H,M,P,C,ot,p),{publicKey:Z,secretKey:at}},getPublicKey:c=>{let[p,f,u,a,y,m]=jt.decode(c),k=I(p),N=a.map(C=>E.NTT.encode(C.slice())),H=[],P=v(O);for(let C=0;C<n;C++){P.fill(0);for(let M=0;M<o;M++){let Z=Nt(k.get(M,C));it(P,ft(Z,N[M]))}E.NTT.decode(P),it(P,y[C]);let{r1:q}=ie(P);H.push(q)}return k.clean(),$(P,N,m,a,y),kt.encode([p,H])},sign:(c,p,f={})=>{f=Rt(f,Fe),f=Ke(f,Fe);let{extraEntropy:u,externalMu:a=!1}=f;a&&ct(c,g,"mu");let y=u===!1||u===void 0,m=u===!1?new Uint8Array(32):u===void 0?Zt(fe):u;ct(m,32,"extraEntropy");let k=(()=>{try{return jt.decode(p)}catch(T){throw y&&$(m),T}})(),[N,H,P,C,q,M]=k,Z=[],ot=I(N);for(let T=0;T<n;T++){let j=[];for(let U=0;U<o;U++)j.push(Nt(ot.get(U,T)));Z.push(j)}ot.clean();for(let T=0;T<o;T++)E.NTT.encode(C[T]);for(let T=0;T<n;T++)E.NTT.encode(q[T]),E.NTT.encode(M[T]);let at=a?c:D.create({dkLen:g}).update(P).update(c).digest(),x=D.create({dkLen:g}).update(H).update(m).update(at).digest();y&&$(m),ct(x,g);let dt=lt(x,F.bytesLen);t:for(let T=0;;){let j=[];for(let A=0;A<o;A++,T++)j.push(F.decode(dt.get(T&255,T>>8)()));let U=j.map(A=>E.NTT.encode(A.slice())),W=[];for(let A=0;A<n;A++){let gt=v(O);for(let Q=0;Q<o;Q++)it(gt,ft(Z[A][Q],U[Q]));E.NTT.decode(gt),W.push(gt)}let ht=W.map(A=>A.map(bt)),yt=D.create({dkLen:b}).update(at).update(_t.encode(ht)).digest(),rt=E.NTT.encode(ce(yt)),st=C.map(A=>ft(A,rt));for(let A=0;A<o;A++)if(it(E.NTT.decode(st[A]),j[A]),Lt(st[A],s-tt)){$(yt,st,rt,ht,W,U,j);continue t}let le=0,mt=[];for(let A=0;A<n;A++){let gt=E.NTT.decode(ft(q[A],rt)),Q=Ge(W[A],gt).map(pt);if(Lt(Q,r-tt)){$(yt,st,rt,ht,W,U,j,mt,gt,Q);continue t}let Ht=E.NTT.decode(ft(M[A],rt));if(Lt(Ht,r)){$(yt,st,rt,ht,W,U,j,mt,gt,Q,Ht);continue t}it(Q,Ht);let pe=ve(Q,ht[A]);mt.push(pe.v),le+=pe.cnt}if(le>l){$(yt,st,rt,ht,W,U,j,mt);continue}dt.clean();let Xe=It.encode([yt,st,mt]);return $(yt,st,mt,rt,ht,W,U,j,x,C,q,M,...Z),a||$(at),Xe}throw new Error("Unreachable code path reached, report this error")},verify:(c,p,f,u={})=>{u=Ke(u,An);let{externalMu:a=!1}=u;a&&ct(p,g,"mu");let[y,m]=kt.decode(f),k=D(f,{dkLen:L});if(c.length!==It.bytesLen)return!1;let[N,H,P]=It.decode(c);if(P===!1)return!1;for(let x=0;x<o;x++)if(Lt(H[x],s-tt))return!1;let C=a?p:D.create({dkLen:g}).update(k).update(p).digest(),q=E.NTT.encode(ce(N)),M=H.map(x=>x.slice());for(let x=0;x<o;x++)E.NTT.encode(M[x]);let Z=[],ot=I(y);for(let x=0;x<n;x++){let dt=ft(E.NTT.encode(_n(m[x])),q),T=v(O);for(let U=0;U<o;U++){let W=Nt(ot.get(U,x));it(T,ft(W,M[U]))}let j=E.NTT.decode(Ge(T,dt));Z.push(Ye(j,P[x]))}ot.clean();let at=D.create({dkLen:b}).update(C).update(_t.encode(Z)).digest();for(let x of P)if(!(x.reduce((T,j)=>T+j,0)<=l))return!1;for(let x of H)if(Lt(x,s-tt))return!1;return qt(N,at)}});return Object.freeze({info:Object.freeze({type:"ml-dsa"}),internal:V,securityLevel:J,keygen:V.keygen,lengths:V.lengths,getPublicKey:V.getPublicKey,sign:(c,p,f={})=>{f=Rt(f);let u=Jt(c,f.context),a=V.sign(u,p,{extraEntropy:f.extraEntropy,externalMu:!1});return $(u),a},verify:(c,p,f,u={})=>(u=Wt(u),ct(c,void 0,"signature"),V.verify(c,Jt(p,u.context),f,{externalMu:!1})),prehash:c=>{te(c,J);let p=c;return Object.freeze({info:Object.freeze({type:"hashml-dsa"}),securityLevel:J,lengths:V.lengths,keygen:V.keygen,getPublicKey:V.getPublicKey,sign:(f,u,a={})=>{a=Rt(a);let y=ee(p,f,a.context),m=V.sign(y,u,{extraEntropy:a.extraEntropy,externalMu:!1});return $(y),m},verify:(f,u,a,y={})=>(y=Wt(y),ct(f,void 0,"signature"),V.verify(f,ee(p,u,y.context),a,{externalMu:!1}))})}})}var De=kn({...Ln[3],CRH_BYTES:64,TR_BYTES:64,C_TILDE_BYTES:48,XOF128:Pe,XOF256:Ce,securityLevel:192});globalThis.NOBLE_MLDSA65=De;})();
// ═══ END app/vendor/mldsa65.js ═══
const MLDSA = globalThis.NOBLE_MLDSA65;
// ───────────────────────── руны (как в src/runes.js) ─────────────────────────
const ALPHABET = [...'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ' + 'ᚪᚫᚣᛠᛡᛢᛣᛤ'];
const INDEX = new Map(ALPHABET.map((r, i) => [r, i]));
const DELIM = '᛫', MAGIC = 'ᚹᚨᛚᚲ', ADDR = 'valk:', SKP = 'valk-sk:', VERSION = 2, BUCKET = 512;
const enc8 = new TextEncoder(), dec8 = new TextDecoder('utf-8', { fatal: true });
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
function encodeRunes(bytes) {
  let out = '', acc = 0, bits = 0;
  for (const b of bytes) { acc = (acc << 8) | b; bits += 8; while (bits >= 5) { bits -= 5; out += ALPHABET[(acc >> bits) & 31]; } acc &= (1 << bits) - 1; }
  if (bits > 0) out += ALPHABET[(acc << (5 - bits)) & 31];
  return out;
}
function decodeRunes(str) {
  let acc = 0, bits = 0; const out = [];
  for (const r of [...str.replace(/\s+/g, '')]) {
    const v = INDEX.get(r); if (v === undefined) throw new Error('rune');
    acc = (acc << 5) | v; bits += 5;
    if (bits >= 8) { bits -= 8; out.push((acc >> bits) & 255); }
    acc &= (1 << bits) - 1;
  }
  if (bits >= 5 || acc !== 0) throw new Error('tail');
  return Uint8Array.from(out);
}
const checksum = (bytes, n) => sha256(cat(enc8.encode('valknet-checksum-v1'), bytes)).subarray(0, n);
const encodeWithChecksum = (bytes, n = 4) => encodeRunes(bytes) + DELIM + encodeRunes(checksum(bytes, n));
function decodeWithChecksum(str, n = 4) {
  const parts = str.replace(/\s+/g, '').split(DELIM); if (parts.length !== 2) throw new Error('delim');
  const bytes = decodeRunes(parts[0]), chk = decodeRunes(parts[1]);
  if (chk.length !== n || !eq(chk, checksum(bytes, n))) throw new Error('checksum');
  return bytes;
}

// ───────────────────────── SHA-256 / HMAC / HKDF ─────────────────────────
const K256 = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
function sha256(data) {
  const h = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const l = data.length, padLen = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(padLen);
  m.set(data); m[l] = 0x80;
  const dv = new DataView(m.buffer); dv.setUint32(padLen - 8, Math.floor(l / 0x20000000)); dv.setUint32(padLen - 4, (l << 3) >>> 0);
  const w = new Uint32Array(64), rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < padLen; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const a = w[i-15], b = w[i-2]; w[i] = (w[i-16] + (rotr(a,7)^rotr(a,18)^(a>>>3)) + w[i-7] + (rotr(b,17)^rotr(b,19)^(b>>>10))) >>> 0; }
    let [a,b,c,d,e,f,g,hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e,6)^rotr(e,11)^rotr(e,25)) + ((e&f)^(~e&g)) + K256[i] + w[i]) >>> 0;
      const t2 = ((rotr(a,2)^rotr(a,13)^rotr(a,22)) + ((a&b)^(a&c)^(b&c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0]+=a; h[1]+=b; h[2]+=c; h[3]+=d; h[4]+=e; h[5]+=f; h[6]+=g; h[7]+=hh;
  }
  const out = new Uint8Array(32), ov = new DataView(out.buffer); h.forEach((v, i) => ov.setUint32(i * 4, v)); return out;
}
function hmac(key, msg) {
  if (key.length > 64) key = sha256(key);
  const k = new Uint8Array(64); k.set(key);
  return sha256(cat(k.map(b => b ^ 0x5c), sha256(cat(k.map(b => b ^ 0x36), msg))));
}
function hkdf(ikm, salt, info, len) {
  const prk = hmac(salt, ikm); let prev = new Uint8Array(0), out = new Uint8Array(0);
  for (let i = 1; out.length < len; i++) { prev = hmac(prk, cat(prev, info, Uint8Array.of(i))); out = cat(out, prev); }
  return out.subarray(0, len);
}

// ───────────────────────── X25519 (RFC 7748) ─────────────────────────
const P = (1n << 255n) - 19n, A24 = 121665n;
const mod = (a) => { const r = a % P; return r >= 0n ? r : r + P; };
function powmod(b, e) { let r = 1n; b = mod(b); while (e > 0n) { if (e & 1n) r = mod(r * b); b = mod(b * b); e >>= 1n; } return r; }
const inv = (a) => powmod(a, P - 2n);
const leToBig = (b) => b.reduce((n, v, i) => n | (BigInt(v) << BigInt(8 * i)), 0n);
function bigToLe(n, len) { const o = new Uint8Array(len); for (let i = 0; i < len; i++) { o[i] = Number(n & 255n); n >>= 8n; } return o; }
function x25519(k, u) {
  const s = Uint8Array.from(k); s[0] &= 248; s[31] &= 127; s[31] |= 64;
  const uc = Uint8Array.from(u); uc[31] &= 127;
  const kk = leToBig(s), uu = leToBig(uc);
  const x1 = mod(uu); let x2 = 1n, z2 = 0n, x3 = x1, z3 = 1n, swap = 0n;
  for (let t = 254; t >= 0; t--) {
    const kt = (kk >> BigInt(t)) & 1n; swap ^= kt;
    if (swap) { [x2, x3] = [x3, x2]; [z2, z3] = [z3, z2]; } swap = kt;
    const A = mod(x2 + z2), AA = mod(A * A), B = mod(x2 - z2), BB = mod(B * B), E = mod(AA - BB), C = mod(x3 + z3), D = mod(x3 - z3);
    const DA = mod(D * A), CB = mod(C * B);
    x3 = mod((DA + CB) ** 2n); z3 = mod(x1 * mod((DA - CB) ** 2n)); x2 = mod(AA * BB); z2 = mod(E * (AA + A24 * E));
  }
  if (swap) { [x2, x3] = [x3, x2]; [z2, z3] = [z3, z2]; }
  return bigToLe(mod(x2 * inv(z2)), 32);
}
const BASE = (() => { const b = new Uint8Array(32); b[0] = 9; return b; })();
const pubFromPriv = (sk) => x25519(sk, BASE);
function dh(sk, pk) { const s = x25519(sk, pk); if (s.every(b => b === 0)) throw new Error('weak'); return s; }

// ───────────────────────── ChaCha20-Poly1305 (RFC 8439) ─────────────────────────
function chachaBlock(key, counter, nonce) {
  const s = new Uint32Array(16), dv = (b, o) => new DataView(b.buffer, b.byteOffset).getUint32(o, true);
  s.set([0x61707865, 0x3320646e, 0x79622d32, 0x6b206574]);
  for (let i = 0; i < 8; i++) s[4 + i] = dv(key, i * 4);
  s[12] = counter; for (let i = 0; i < 3; i++) s[13 + i] = dv(nonce, i * 4);
  const x = Uint32Array.from(s), rl = (v, n) => (v << n) | (v >>> (32 - n));
  const qr = (a, b, c, d) => { x[a] += x[b]; x[d] = rl(x[d] ^ x[a], 16); x[c] += x[d]; x[b] = rl(x[b] ^ x[c], 12); x[a] += x[b]; x[d] = rl(x[d] ^ x[a], 8); x[c] += x[d]; x[b] = rl(x[b] ^ x[c], 7); };
  for (let i = 0; i < 10; i++) { qr(0,4,8,12); qr(1,5,9,13); qr(2,6,10,14); qr(3,7,11,15); qr(0,5,10,15); qr(1,6,11,12); qr(2,7,8,13); qr(3,4,9,14); }
  const out = new Uint8Array(64), ov = new DataView(out.buffer);
  for (let i = 0; i < 16; i++) ov.setUint32(i * 4, (x[i] + s[i]) >>> 0, true); return out;
}
function chachaXor(key, nonce, counter, data) {
  const out = new Uint8Array(data.length);
  for (let o = 0; o < data.length; o += 64) { const ks = chachaBlock(key, counter++, nonce); for (let i = 0; i < 64 && o + i < data.length; i++) out[o + i] = data[o + i] ^ ks[i]; }
  return out;
}
function poly1305(key, msg) {
  const r = leToBig(key.subarray(0, 16)) & 0x0ffffffc0ffffffc0ffffffc0fffffffn, s = leToBig(key.subarray(16, 32)), p = (1n << 130n) - 5n;
  let acc = 0n;
  for (let o = 0; o < msg.length; o += 16) { const blk = msg.subarray(o, o + 16); acc = ((acc + leToBig(blk) + (1n << BigInt(8 * blk.length))) * r) % p; }
  return bigToLe((acc + s) & ((1n << 128n) - 1n), 16);
}
function aeadTag(key, nonce, aad, ct) {
  const pad16 = (n) => new Uint8Array((16 - (n % 16)) % 16), lens = new Uint8Array(16), dv = new DataView(lens.buffer);
  dv.setBigUint64(0, BigInt(aad.length), true); dv.setBigUint64(8, BigInt(ct.length), true);
  return poly1305(chachaBlock(key, 0, nonce).subarray(0, 32), cat(aad, pad16(aad.length), ct, pad16(ct.length), lens));
}
const kdf = (ikm, salt, info) => { const o = hkdf(ikm, salt, info, 44); return { key: o.slice(0, 32), nonce: o.slice(32, 44) }; };
function seal({ key, nonce }, aad, data) { const ct = chachaXor(key, nonce, 1, data); return cat(ct, aeadTag(key, nonce, aad, ct)); }
function open({ key, nonce }, aad, data) {
  if (data.length < 16) throw new Error('short');
  const ct = data.subarray(0, -16), tag = data.subarray(-16), exp = aeadTag(key, nonce, aad, ct);
  let d = 0; for (let i = 0; i < 16; i++) d |= tag[i] ^ exp[i];
  if (d) throw new Error('auth'); return chachaXor(key, nonce, 1, ct);
}

// ───────────────────────── протокол ValkNet v2 (совместим с src/crypto.js) ─────────────────────────
const LABEL = enc8.encode('valknet/v1/');
const addrOf = (pub) => ADDR + encodeWithChecksum(pub, 2);
const secretOf = (sk) => SKP + encodeWithChecksum(sk, 2);
const fingerprint = (pub) => encodeRunes(sha256(pub).subarray(0, 4));
function pubFromAddr(a) {
  a = a.trim(); if (!a.startsWith(ADDR)) throw new Error('addr');
  const b = decodeWithChecksum(a.slice(ADDR.length), 2); if (b.length !== 32) throw new Error('addr'); return b;
}
function secretFrom(s) { const b = decodeWithChecksum(s.slice(SKP.length), 2); if (b.length !== 32) throw new Error('sk'); return b; }
function pad(text, receipt, minB = 1) {
  const msg = enc8.encode(text), out = new Uint8Array(Math.max(minB, Math.ceil((20 + msg.length) / BUCKET)) * BUCKET);
  out.set(receipt, 0); new DataView(out.buffer).setUint32(16, msg.length); out.set(msg, 20); return out;
}
function unpad(buf) {
  if (buf.length < 20 || buf.length % BUCKET) throw new Error('pad');
  const len = new DataView(buf.buffer, buf.byteOffset).getUint32(16); if (20 + len > buf.length) throw new Error('pad');
  return dec8.decode(buf.subarray(20, 20 + len));
}
function encryptPacket(text, skS, pkR) {
  const S = pubFromPriv(skS), e = rnd(32), E = pubFromPriv(e);
  const dhe = dh(e, pkR), dhs = dh(skS, pkR), salt = cat(E, pkR), header = cat(Uint8Array.of(VERSION), E), aad = cat(header, pkR);
  const inner = seal(kdf(cat(dhe, dhs), salt, cat(LABEL, enc8.encode('B'))), aad, pad(text, rnd(16)));
  const outer = seal(kdf(dhe, salt, cat(LABEL, enc8.encode('A'))), aad, cat(S, inner));
  const frame = cat(header, outer);
  return { packet: MAGIC + encodeWithChecksum(frame), frame };
}
function openPacket(packet, skR) {
  const p = packet.replace(/\s+/g, ''); if (!p.startsWith(MAGIC)) throw new Error('magic');
  const frame = decodeWithChecksum(p.slice(MAGIC.length));
  if (frame[0] !== VERSION || frame.length < 97) throw new Error('frame');
  const R = pubFromPriv(skR), header = frame.subarray(0, 33), eph = frame.subarray(1, 33), outer = frame.subarray(33);
  const aad = cat(header, R), salt = cat(eph, R), dhe = dh(skR, eph);
  const a = open(kdf(dhe, salt, cat(LABEL, enc8.encode('A'))), aad, outer);
  const S = a.slice(0, 32);
  const plain = open(kdf(cat(dhe, dh(skR, S)), salt, cat(LABEL, enc8.encode('B'))), aad, a.subarray(32));
  return { sender: addrOf(S), senderPub: S, text: unpad(plain) };
}
function tamperPacket(packet, idx = 40) {
  const p = packet.replace(/\s+/g, ''), mg = p.startsWith(PQ_MAGIC) ? PQ_MAGIC : MAGIC;
  const f = Uint8Array.from(decodeWithChecksum(p.slice(mg.length)));
  f[Math.min(mg === PQ_MAGIC ? 600 : idx, f.length - 1)] ^= 1; return mg + encodeWithChecksum(f); // PQ: портим байт внутри шифртекста ML-KEM
}

// ───────────────────────── ML-KEM-768 (NIST FIPS 203) — тот же код, что src/mlkem768.js ─────────────────────────
// ═══ BEGIN src/mlkem768.js (вставлено tools/build-playground.mjs — не редактировать вручную) ═══
const MLKEM = (() => {
// ML-KEM-768 (NIST FIPS 203, август 2024) — чистый JavaScript, без зависимостей.
//
// Один и тот же файл работает в Node.js и в браузере (только Uint8Array + crypto.getRandomValues):
// playground вставляет его как есть (см. tools/build-playground.mjs), а тесты Node сверяют его
// байт-в-байт с нативным `ml-kem-768` из OpenSSL 3.5 (node:crypto).
//
// Содержимое:
//   Keccak-f[1600] → SHA3-256, SHA3-512, SHAKE128, SHAKE256 (FIPS 202)
//   K-PKE (алг. 13–15) и ML-KEM (алг. 16–21): KeyGen / Encaps / Decaps с неявным отказом (implicit rejection)
// Параметры ML-KEM-768: k = 3, η1 = η2 = 2, du = 10, dv = 4  →  ek 1184 Б, dk 2400 Б, ct 1088 Б, ss 32 Б.
//
// Честно: это эталонная (reference) реализация для прозрачности и работы в браузере. Она не гарантирует
// постоянное время исполнения (JS-движки этого не дают). В Node ValkNet по умолчанию использует нативный
// OpenSSL ML-KEM-768, а эта реализация служит браузеру и для перекрёстной проверки.

// ───────────────────────── Keccak-f[1600] (64-битные «полосы» как пары uint32 lo/hi) ─────────────────────────
const KECCAK_RC = (() => {
  const rc = new Uint32Array(48); let R = 1;
  for (let round = 0; round < 24; round++) {
    let lo = 0, hi = 0;
    for (let j = 0; j < 7; j++) {
      R = ((R << 1) ^ ((R >> 7) * 0x71)) & 0xff;
      if (R & 2) { const pos = (1 << j) - 1; if (pos < 32) lo ^= 1 << pos; else hi ^= 1 << (pos - 32); }
    }
    rc[2 * round] = lo >>> 0; rc[2 * round + 1] = hi >>> 0;
  }
  return rc;
})();
// ρ и π: обход (x, y) → (y, 2x + 3y) — как в компактной эталонной реализации Keccak
const KECCAK_PI = new Uint8Array(24), KECCAK_ROT = new Uint8Array(24);
(() => { let x = 1, y = 0; for (let t = 0; t < 24; t++) { [x, y] = [y, (2 * x + 3 * y) % 5]; KECCAK_PI[t] = x + 5 * y; KECCAK_ROT[t] = ((t + 1) * (t + 2) / 2) % 64; } })();

function keccakF1600(s) { // s: Uint32Array(50), полоса i = (s[2i] lo, s[2i+1] hi)
  const C = new Uint32Array(10);
  for (let round = 0; round < 24; round++) {
    // θ
    for (let x = 0; x < 5; x++) {
      C[2 * x] = s[2 * x] ^ s[2 * x + 10] ^ s[2 * x + 20] ^ s[2 * x + 30] ^ s[2 * x + 40];
      C[2 * x + 1] = s[2 * x + 1] ^ s[2 * x + 11] ^ s[2 * x + 21] ^ s[2 * x + 31] ^ s[2 * x + 41];
    }
    for (let x = 0; x < 5; x++) {
      const x1 = (x + 1) % 5, x4 = (x + 4) % 5;
      const dLo = C[2 * x4] ^ ((C[2 * x1] << 1) | (C[2 * x1 + 1] >>> 31));
      const dHi = C[2 * x4 + 1] ^ ((C[2 * x1 + 1] << 1) | (C[2 * x1] >>> 31));
      for (let y = 0; y < 25; y += 5) { s[2 * (x + y)] ^= dLo; s[2 * (x + y) + 1] ^= dHi; }
    }
    // ρ + π
    let curLo = s[2], curHi = s[3];
    for (let t = 0; t < 24; t++) {
      const j = KECCAK_PI[t], n = KECCAK_ROT[t];
      const tLo = s[2 * j], tHi = s[2 * j + 1];
      let rLo, rHi;
      if (n === 0) { rLo = curLo; rHi = curHi; }
      else if (n < 32) { rLo = (curLo << n) | (curHi >>> (32 - n)); rHi = (curHi << n) | (curLo >>> (32 - n)); }
      else if (n === 32) { rLo = curHi; rHi = curLo; }
      else { const m = n - 32; rLo = (curHi << m) | (curLo >>> (32 - m)); rHi = (curLo << m) | (curHi >>> (32 - m)); }
      s[2 * j] = rLo; s[2 * j + 1] = rHi; curLo = tLo; curHi = tHi;
    }
    // χ
    for (let y = 0; y < 25; y += 5) {
      for (let h = 0; h < 2; h++) {
        const a0 = s[2 * y + h], a1 = s[2 * (y + 1) + h], a2 = s[2 * (y + 2) + h], a3 = s[2 * (y + 3) + h], a4 = s[2 * (y + 4) + h];
        s[2 * y + h] = a0 ^ (~a1 & a2); s[2 * (y + 1) + h] = a1 ^ (~a2 & a3); s[2 * (y + 2) + h] = a2 ^ (~a3 & a4);
        s[2 * (y + 3) + h] = a3 ^ (~a4 & a0); s[2 * (y + 4) + h] = a4 ^ (~a0 & a1);
      }
    }
    // ι
    s[0] ^= KECCAK_RC[2 * round]; s[1] ^= KECCAK_RC[2 * round + 1];
  }
}

/** Губка Keccak: absorb(input) с доменным суффиксом, затем squeeze(n) сколько угодно раз (для XOF). */
function keccakSponge(rate, suffix, input) {
  const s = new Uint32Array(50), st = new Uint8Array(s.buffer);
  const le = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
  // на big-endian платформах байтовый вид Uint32Array другой — переводим вручную
  const xorByte = le ? (i, b) => { st[i] ^= b; } : (i, b) => { s[i >> 2] ^= b << (8 * (i & 3)); };
  const getByte = le ? (i) => st[i] : (i) => (s[i >> 2] >>> (8 * (i & 3))) & 0xff;
  let off = 0;
  for (let i = 0; i < input.length; i++) { xorByte(off++, input[i]); if (off === rate) { keccakF1600(s); off = 0; } }
  xorByte(off, suffix); xorByte(rate - 1, 0x80); keccakF1600(s);
  let pos = 0;
  return {
    squeeze(n) {
      const out = new Uint8Array(n);
      for (let i = 0; i < n; i++) { if (pos === rate) { keccakF1600(s); pos = 0; } out[i] = getByte(pos++); }
      return out;
    },
  };
}
const sha3_256 = (m) => keccakSponge(136, 0x06, m).squeeze(32);
const sha3_512 = (m) => keccakSponge(72, 0x06, m).squeeze(64);
const shake128 = (m, n) => keccakSponge(168, 0x1f, m).squeeze(n);
const shake256 = (m, n) => keccakSponge(136, 0x1f, m).squeeze(n);

// ───────────────────────── параметры ML-KEM-768 ─────────────────────────
const N = 256, Q = 3329, K = 3, ETA1 = 2, ETA2 = 2, DU = 10, DV = 4;
const EK_BYTES = 384 * K + 32;                 // 1184
const DK_BYTES = 768 * K + 96;                 // 2400
const CT_BYTES = 32 * (DU * K + DV);           // 1088
const SS_BYTES = 32;
const SEED_BYTES = 64;                         // d ‖ z (формат «seed» FIPS 203 / OpenSSL)

const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const randomBytes = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const bitRev7 = (i) => { let r = 0; for (let b = 0; b < 7; b++) r |= ((i >> b) & 1) << (6 - b); return r; };
const powQ = (b, e) => { let r = 1; for (let i = 0; i < e; i++) r = (r * b) % Q; return r; };
const ZETAS = Uint16Array.from({ length: 128 }, (_, i) => powQ(17, bitRev7(i)));
const GAMMAS = Uint16Array.from({ length: 128 }, (_, i) => powQ(17, 2 * bitRev7(i) + 1));
const modQ = (a) => { const r = a % Q; return r < 0 ? r + Q : r; };

// ───────────────────────── NTT (алг. 9–12) ─────────────────────────
function ntt(f) {
  const a = Uint16Array.from(f); let i = 1;
  for (let len = 128; len >= 2; len >>= 1) {
    for (let start = 0; start < N; start += 2 * len) {
      const z = ZETAS[i++];
      for (let j = start; j < start + len; j++) { const t = (z * a[j + len]) % Q; a[j + len] = modQ(a[j] - t); a[j] = (a[j] + t) % Q; }
    }
  }
  return a;
}
function nttInv(f) {
  const a = Uint16Array.from(f); let i = 127;
  for (let len = 2; len <= 128; len <<= 1) {
    for (let start = 0; start < N; start += 2 * len) {
      const z = ZETAS[i--];
      for (let j = start; j < start + len; j++) { const t = a[j]; a[j] = (t + a[j + len]) % Q; a[j + len] = (z * modQ(a[j + len] - t)) % Q; }
    }
  }
  for (let j = 0; j < N; j++) a[j] = (a[j] * 3303) % Q; // 3303 = 128⁻¹ mod q
  return a;
}
function multiplyNTTs(f, g) {
  const h = new Uint16Array(N);
  for (let i = 0; i < 128; i++) {
    const a0 = f[2 * i], a1 = f[2 * i + 1], b0 = g[2 * i], b1 = g[2 * i + 1];
    h[2 * i] = (a0 * b0 + ((a1 * b1) % Q) * GAMMAS[i]) % Q;
    h[2 * i + 1] = (a0 * b1 + a1 * b0) % Q;
  }
  return h;
}
const polyAdd = (a, b) => Uint16Array.from(a, (x, i) => (x + b[i]) % Q);
const polySub = (a, b) => Uint16Array.from(a, (x, i) => modQ(x - b[i]));

// ───────────────────────── кодирование (алг. 3–6), сжатие (§4.2.1) ─────────────────────────
function byteEncode(F, d) {
  const out = new Uint8Array(32 * d); let acc = 0, bits = 0, p = 0;
  for (let i = 0; i < N; i++) {
    acc |= F[i] << bits; bits += d;
    while (bits >= 8) { out[p++] = acc & 0xff; acc >>>= 8; bits -= 8; }
  }
  return out;
}
function byteDecode(B, d) {
  const F = new Uint16Array(N), mask = (1 << d) - 1; let acc = 0, bits = 0, p = 0;
  for (let i = 0; i < N; i++) {
    while (bits < d) { acc |= B[p++] << bits; bits += 8; }
    F[i] = acc & mask; acc >>>= d; bits -= d;
  }
  if (d === 12) for (let i = 0; i < N; i++) F[i] %= Q; // m = q при d = 12
  return F;
}
const compress = (F, d) => Uint16Array.from(F, (x) => Math.floor((x * (1 << (d + 1)) + Q) / (2 * Q)) & ((1 << d) - 1));
const decompress = (F, d) => Uint16Array.from(F, (y) => Math.floor((Q * y * 2 + (1 << d)) / (1 << (d + 1))));

// ───────────────────────── выборка (алг. 7–8) ─────────────────────────
function sampleNTT(rho, j, i) {
  const xof = keccakSponge(168, 0x1f, cat(rho, Uint8Array.of(j, i)));
  const a = new Uint16Array(N); let n = 0;
  while (n < N) {
    const C = xof.squeeze(168);
    for (let p = 0; p + 3 <= C.length && n < N; p += 3) {
      const d1 = C[p] + 256 * (C[p + 1] & 15), d2 = (C[p + 1] >> 4) + 16 * C[p + 2];
      if (d1 < Q) a[n++] = d1;
      if (d2 < Q && n < N) a[n++] = d2;
    }
  }
  return a;
}
function samplePolyCBD(B, eta) {
  const f = new Uint16Array(N), bit = (k) => (B[k >> 3] >> (k & 7)) & 1;
  for (let i = 0; i < N; i++) {
    let x = 0, y = 0;
    for (let j = 0; j < eta; j++) { x += bit(2 * i * eta + j); y += bit(2 * i * eta + eta + j); }
    f[i] = modQ(x - y);
  }
  return f;
}
const PRF = (eta, s, b) => shake256(cat(s, Uint8Array.of(b)), 64 * eta);
const G = (c) => { const h = sha3_512(c); return [h.subarray(0, 32), h.subarray(32, 64)]; };
const H = sha3_256;
const J = (s) => shake256(s, 32);

// ───────────────────────── K-PKE (алг. 13–15) ─────────────────────────
function kpkeKeyGen(d) {
  const [rho, sigma] = G(cat(d, Uint8Array.of(K)));
  let nonce = 0;
  const A = Array.from({ length: K }, (_, i) => Array.from({ length: K }, (_, j) => sampleNTT(rho, j, i)));
  const s = Array.from({ length: K }, () => ntt(samplePolyCBD(PRF(ETA1, sigma, nonce++), ETA1)));
  const e = Array.from({ length: K }, () => ntt(samplePolyCBD(PRF(ETA1, sigma, nonce++), ETA1)));
  const t = Array.from({ length: K }, (_, i) => {
    let acc = e[i]; for (let j = 0; j < K; j++) acc = polyAdd(acc, multiplyNTTs(A[i][j], s[j])); return acc;
  });
  return { ekPKE: cat(...t.map((p) => byteEncode(p, 12)), rho), dkPKE: cat(...s.map((p) => byteEncode(p, 12))) };
}
function kpkeEncrypt(ek, m, r) {
  const tHat = Array.from({ length: K }, (_, i) => byteDecode(ek.subarray(384 * i, 384 * (i + 1)), 12));
  const rho = ek.subarray(384 * K, 384 * K + 32);
  const A = Array.from({ length: K }, (_, i) => Array.from({ length: K }, (_, j) => sampleNTT(rho, j, i)));
  let nonce = 0;
  const y = Array.from({ length: K }, () => ntt(samplePolyCBD(PRF(ETA1, r, nonce++), ETA1)));
  const e1 = Array.from({ length: K }, () => samplePolyCBD(PRF(ETA2, r, nonce++), ETA2));
  const e2 = samplePolyCBD(PRF(ETA2, r, nonce), ETA2);
  const u = Array.from({ length: K }, (_, i) => {
    let acc = new Uint16Array(N); for (let j = 0; j < K; j++) acc = polyAdd(acc, multiplyNTTs(A[j][i], y[j])); // Âᵀ
    return polyAdd(nttInv(acc), e1[i]);
  });
  const mu = decompress(byteDecode(m, 1), 1);
  let tv = new Uint16Array(N); for (let i = 0; i < K; i++) tv = polyAdd(tv, multiplyNTTs(tHat[i], y[i]));
  const v = polyAdd(polyAdd(nttInv(tv), e2), mu);
  return cat(...u.map((p) => byteEncode(compress(p, DU), DU)), byteEncode(compress(v, DV), DV));
}
function kpkeDecrypt(dkPKE, c) {
  const u = Array.from({ length: K }, (_, i) => decompress(byteDecode(c.subarray(32 * DU * i, 32 * DU * (i + 1)), DU), DU));
  const v = decompress(byteDecode(c.subarray(32 * DU * K, 32 * (DU * K + DV)), DV), DV);
  const sHat = Array.from({ length: K }, (_, i) => byteDecode(dkPKE.subarray(384 * i, 384 * (i + 1)), 12));
  let acc = new Uint16Array(N); for (let i = 0; i < K; i++) acc = polyAdd(acc, multiplyNTTs(sHat[i], ntt(u[i])));
  return byteEncode(compress(polySub(v, nttInv(acc)), 1), 1);
}

// ───────────────────────── ML-KEM (алг. 16–21) ─────────────────────────
const u8 = (x, len, what) => {
  if (!(x instanceof Uint8Array) || (len !== undefined && x.length !== len)) throw new Error(`ML-KEM-768: ${what} должен быть Uint8Array[${len}]`);
  return x;
};
/** Проверка ключа инкапсуляции (FIPS 203 §7.2): тип/длина и «модульная» проверка коэффициентов < q. */
function checkEncapsulationKey(ek) {
  u8(ek, EK_BYTES, 'ek');
  for (let i = 0; i < K; i++) {
    const chunk = ek.subarray(384 * i, 384 * (i + 1));
    const re = byteEncode(byteDecode(chunk, 12), 12);
    for (let j = 0; j < 384; j++) if (re[j] !== chunk[j]) throw new Error('ML-KEM-768: ek не прошёл модульную проверку');
  }
  return ek;
}
/** Проверка ключа декапсуляции (FIPS 203 §7.3): длина и H(ek) == h. */
function checkDecapsulationKey(dk) {
  u8(dk, DK_BYTES, 'dk');
  const h = H(dk.subarray(384 * K, 768 * K + 32)), h0 = dk.subarray(768 * K + 32, 768 * K + 64);
  for (let j = 0; j < 32; j++) if (h[j] !== h0[j]) throw new Error('ML-KEM-768: dk не прошёл проверку хэша');
  return dk;
}
/** ML-KEM.KeyGen_internal(d, z) — детерминированно. seed = d ‖ z (64 байта, формат OpenSSL «raw-seed»). */
function keygenFromSeed(seed) {
  u8(seed, SEED_BYTES, 'seed');
  const d = seed.subarray(0, 32), z = seed.subarray(32, 64);
  const { ekPKE, dkPKE } = kpkeKeyGen(d);
  return { publicKey: ekPKE, secretKey: cat(dkPKE, ekPKE, H(ekPKE), z) };
}
/** ML-KEM.KeyGen() → { publicKey: ek (1184), secretKey: dk (2400), seed (64) } */
function keygen(seed = randomBytes(SEED_BYTES)) { return { ...keygenFromSeed(seed), seed: Uint8Array.from(seed) }; }
/** ML-KEM.Encaps(ek[, m]) → { cipherText (1088), sharedSecret (32) }. m (32 байта) — только для тестов/KAT. */
function encapsulate(ek, m = randomBytes(32)) {
  checkEncapsulationKey(ek); u8(m, 32, 'm');
  const [Kss, r] = G(cat(m, H(ek)));
  return { cipherText: kpkeEncrypt(ek, m, r), sharedSecret: Uint8Array.from(Kss) };
}
/** ML-KEM.Decaps(dk, c) → sharedSecret (32). Неявный отказ: при подменённом c возвращает J(z ‖ c), а не ошибку. */
function decapsulate(dk, c) {
  checkDecapsulationKey(dk); u8(c, CT_BYTES, 'ciphertext');
  const dkPKE = dk.subarray(0, 384 * K), ek = dk.subarray(384 * K, 768 * K + 32);
  const h = dk.subarray(768 * K + 32, 768 * K + 64), z = dk.subarray(768 * K + 64, 768 * K + 96);
  const m2 = kpkeDecrypt(dkPKE, c);
  const [K2, r2] = G(cat(m2, h));
  const Kbar = J(cat(z, c));
  const c2 = kpkeEncrypt(ek, m2, r2);
  let diff = 0; for (let i = 0; i < CT_BYTES; i++) diff |= c[i] ^ c2[i];
  const mask = -((diff | -diff) >>> 31) & 0xff; // 0xff, если шифртексты различаются
  return Uint8Array.from(K2, (b, i) => (b & ~mask) | (Kbar[i] & mask));
}

const ML_KEM_768 = Object.freeze({
  name: 'ML-KEM-768', standard: 'NIST FIPS 203',
  EK_BYTES, DK_BYTES, CT_BYTES, SS_BYTES, SEED_BYTES,
  keygen, keygenFromSeed, encapsulate, decapsulate, checkEncapsulationKey, checkDecapsulationKey,
});
return { ML_KEM_768, keygen, keygenFromSeed, encapsulate, decapsulate, checkEncapsulationKey, checkDecapsulationKey, EK_BYTES, DK_BYTES, CT_BYTES, SS_BYTES, SEED_BYTES, sha3_256, sha3_512, shake128, shake256 };
})();
// ═══ END src/mlkem768.js ═══

// ───────────────────────── v2-PQ: гибрид X25519 + ML-KEM-768 (совместим с src/pq.js) ─────────────────────────
const PQ_MAGIC = 'ᛩᚹᚨᛚᚲ', PQ_ADDR = 'valk-pq:', PQ_VERSION = 3, PQ_HDR = 1 + 32 + 1088;
const INFO_PQSEED = enc8.encode('valknet/pq/v2/ml-kem-768/seed'), PQ_COMBINER = enc8.encode('ValkNet-PQ-v2-X25519-MLKEM768');
const PQ_LA = enc8.encode('valknet/pq/v2/A'), PQ_LB = enc8.encode('valknet/pq/v2/B');
const hexOf = (b) => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const pqCache = new Map();
/** valk-sk → { sk, x, ek, dk } : ML-KEM seed = HKDF-SHA256(sk, "", "valknet/pq/v2/ml-kem-768/seed", 64) = d ‖ z */
function pqIdOf(sk) {
  const k = hexOf(sk); let v = pqCache.get(k); if (v) return v;
  const kp = MLKEM.keygenFromSeed(hkdf(sk, new Uint8Array(0), INFO_PQSEED, 64));
  v = { sk, x: pubFromPriv(sk), ek: kp.publicKey, dk: kp.secretKey }; pqCache.set(k, v); return v;
}
const pqAddrOf = (sk) => { const i = pqIdOf(sk); return PQ_ADDR + encodeWithChecksum(cat(i.x, i.ek), 4); };
function parsePQAddr(a) {
  a = a.trim(); if (!a.startsWith(PQ_ADDR)) throw new Error('addr');
  const b = decodeWithChecksum(a.slice(PQ_ADDR.length), 4); if (b.length !== 32 + 1184) throw new Error('addr');
  const ek = b.slice(32); MLKEM.checkEncapsulationKey(ek); return { x: b.slice(0, 32), ek };
}
const pqCombine = (ssX, ssM, ct, E, X, ek) => hkdf(cat(ssX, ssM), cat(X, MLKEM.sha3_256(ek)), cat(PQ_COMBINER, ct, E), 32);
function hybridEnc(R) { // R = { x, ek }
  const e = rnd(32), E = pubFromPriv(e), ssX = dh(e, R.x), m = MLKEM.encapsulate(R.ek);
  return { E, ct: m.cipherText, ss: pqCombine(ssX, m.sharedSecret, m.cipherText, E, R.x, R.ek) };
}
function hybridDec(sk, E, ct) {
  const i = pqIdOf(sk); return pqCombine(dh(sk, E), MLKEM.decapsulate(i.dk, ct), ct, E, i.x, i.ek);
}
function encryptPacketPQ(text, skS, R, minB = 1) {
  const S = pubFromPriv(skS), h = hybridEnc(R), header = cat(Uint8Array.of(PQ_VERSION), h.E, h.ct), aad = cat(header, R.x), salt = cat(h.E, R.x);
  const inner = seal(kdf(cat(h.ss, dh(skS, R.x)), salt, PQ_LB), aad, pad(text, rnd(16), minB));
  const outer = seal(kdf(h.ss, salt, PQ_LA), aad, cat(S, inner));
  const frame = cat(header, outer);
  return { packet: PQ_MAGIC + encodeWithChecksum(frame), frame, pq: true };
}
function openFramePQ(frame, skR) {
  if (frame[0] !== PQ_VERSION || frame.length < PQ_HDR + 64) throw new Error('frame');
  const R = pubFromPriv(skR), header = frame.subarray(0, PQ_HDR), E = frame.slice(1, 33), ct = frame.slice(33, PQ_HDR);
  const aad = cat(header, R), salt = cat(E, R), ss = hybridDec(skR, E, ct);
  const a = open(kdf(ss, salt, PQ_LA), aad, frame.subarray(PQ_HDR)), S = a.slice(0, 32);
  const plain = open(kdf(cat(ss, dh(skR, S)), salt, PQ_LB), aad, a.subarray(32));
  return { sender: addrOf(S), senderPub: S, text: unpad(plain), pq: true };
}
function openAny(packet, sk) {
  const p = packet.replace(/\s+/g, '');
  if (p.startsWith(PQ_MAGIC)) return openFramePQ(decodeWithChecksum(p.slice(PQ_MAGIC.length)), sk);
  return openPacket(p, sk);
}
const openFrameAny = (frame, sk) => frame[0] === PQ_VERSION ? openFramePQ(frame, sk) : openPacket(MAGIC + encodeWithChecksum(frame), sk);

const K512 = [0x428a2f98d728ae22n,0x7137449123ef65cdn,0xb5c0fbcfec4d3b2fn,0xe9b5dba58189dbbcn,0x3956c25bf348b538n,0x59f111f1b605d019n,0x923f82a4af194f9bn,0xab1c5ed5da6d8118n,0xd807aa98a3030242n,0x12835b0145706fben,0x243185be4ee4b28cn,0x550c7dc3d5ffb4e2n,0x72be5d74f27b896fn,0x80deb1fe3b1696b1n,0x9bdc06a725c71235n,0xc19bf174cf692694n,0xe49b69c19ef14ad2n,0xefbe4786384f25e3n,0x0fc19dc68b8cd5b5n,0x240ca1cc77ac9c65n,0x2de92c6f592b0275n,0x4a7484aa6ea6e483n,0x5cb0a9dcbd41fbd4n,0x76f988da831153b5n,0x983e5152ee66dfabn,0xa831c66d2db43210n,0xb00327c898fb213fn,0xbf597fc7beef0ee4n,0xc6e00bf33da88fc2n,0xd5a79147930aa725n,0x06ca6351e003826fn,0x142929670a0e6e70n,0x27b70a8546d22ffcn,0x2e1b21385c26c926n,0x4d2c6dfc5ac42aedn,0x53380d139d95b3dfn,0x650a73548baf63den,0x766a0abb3c77b2a8n,0x81c2c92e47edaee6n,0x92722c851482353bn,0xa2bfe8a14cf10364n,0xa81a664bbc423001n,0xc24b8b70d0f89791n,0xc76c51a30654be30n,0xd192e819d6ef5218n,0xd69906245565a910n,0xf40e35855771202an,0x106aa07032bbd1b8n,0x19a4c116b8d2d0c8n,0x1e376c085141ab53n,0x2748774cdf8eeb99n,0x34b0bcb5e19b48a8n,0x391c0cb3c5c95a63n,0x4ed8aa4ae3418acbn,0x5b9cca4f7763e373n,0x682e6ff3d6b2b8a3n,0x748f82ee5defb2fcn,0x78a5636f43172f60n,0x84c87814a1f0ab72n,0x8cc702081a6439ecn,0x90befffa23631e28n,0xa4506cebde82bde9n,0xbef9a3f7b2c67915n,0xc67178f2e372532bn,0xca273eceea26619cn,0xd186b8c721c0c207n,0xeada7dd6cde0eb1en,0xf57d4f7fee6ed178n,0x06f067aa72176fban,0x0a637dc5a2c898a6n,0x113f9804bef90daen,0x1b710b35131c471bn,0x28db77f523047d84n,0x32caab7b40c72493n,0x3c9ebe0a15c9bebcn,0x431d67c49c100d4cn,0x4cc5d4becb3e42b6n,0x597f299cfc657e2an,0x5fcb6fab3ad6faecn,0x6c44198c4a475817n];
const H512 = [0x6a09e667f3bcc908n,0xbb67ae8584caa73bn,0x3c6ef372fe94f82bn,0xa54ff53a5f1d36f1n,0x510e527fade682d1n,0x9b05688c2b3e6c1fn,0x1f83d9abfb41bd6bn,0x5be0cd19137e2179n];
// ───────────────────────── Stealth VALK (совместимо с src/stealth.js) ─────────────────────────
const SHA512_CONST = { K: K512, H: H512 };
function sha512(data) {
  const M = (1n << 64n) - 1n, rotr = (x, n) => ((x >> n) | (x << (64n - n))) & M;
  const l = data.length, padLen = ((l + 17 + 127) >> 7) << 7, m = new Uint8Array(padLen);
  m.set(data); m[l] = 0x80; const dv = new DataView(m.buffer); dv.setBigUint64(padLen - 8, BigInt(l) * 8n);
  const h = [...SHA512_CONST.H], w = new Array(80);
  for (let o = 0; o < padLen; o += 128) {
    for (let i = 0; i < 16; i++) w[i] = dv.getBigUint64(o + i * 8);
    for (let i = 16; i < 80; i++) {
      const a = w[i - 15], b = w[i - 2];
      w[i] = (w[i - 16] + (rotr(a, 1n) ^ rotr(a, 8n) ^ (a >> 7n)) + w[i - 7] + (rotr(b, 19n) ^ rotr(b, 61n) ^ (b >> 6n))) & M;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 80; i++) {
      const t1 = (hh + (rotr(e, 14n) ^ rotr(e, 18n) ^ rotr(e, 41n)) + ((e & f) ^ ((~e & M) & g)) + SHA512_CONST.K[i] + w[i]) & M;
      const t2 = ((rotr(a, 28n) ^ rotr(a, 34n) ^ rotr(a, 39n)) + ((a & b) ^ (a & c) ^ (b & c))) & M;
      hh = g; g = f; f = e; e = (d + t1) & M; d = c; c = b; b = a; a = (t1 + t2) & M;
    }
    [a, b, c, d, e, f, g, hh].forEach((v, i) => { h[i] = (h[i] + v) & M; });
  }
  const out = new Uint8Array(64), ov = new DataView(out.buffer); h.forEach((v, i) => ov.setBigUint64(i * 8, v)); return out;
}
// Ed25519 (RFC 8032): публичный ключ из seed — нужен, чтобы получить адрес Solana
const ED_D = mod(-121665n * inv(121666n)), ED_D2 = mod(2n * ED_D);
const ED_G = [15112221349535400772501151409588531511454012693041857206046113283949847762202n, 46316835694926478169428394003475163141307993866256225615783033603165251855960n];
ED_G.push(1n, mod(ED_G[0] * ED_G[1]));
function edAdd(p, q) {
  const A = mod((p[1] - p[0]) * (q[1] - q[0])), B = mod((p[1] + p[0]) * (q[1] + q[0])), C = mod(p[3] * ED_D2 * q[3]), D = mod(2n * p[2] * q[2]);
  const E = B - A, F = D - C, G = D + C, H = B + A;
  return [mod(E * F), mod(G * H), mod(F * G), mod(E * H)];
}
function edMul(k, pt) { let r = [0n, 1n, 1n, 0n], a = pt; while (k > 0n) { if (k & 1n) r = edAdd(r, a); a = edAdd(a, a); k >>= 1n; } return r; }
function edPubFromSeed(seed) {
  const s = sha512(seed).slice(0, 32); s[0] &= 248; s[31] &= 127; s[31] |= 64;
  const pt = edMul(leToBig(s), ED_G), zi = inv(pt[2]), x = mod(pt[0] * zi), y = mod(pt[1] * zi), out = bigToLe(y, 32);
  out[31] |= Number(x & 1n) << 7; return out;
}
// Base58 (алфавит Solana)
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function b58enc(b) { let n = 0n; for (const x of b) n = (n << 8n) | BigInt(x); let s = ''; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; } for (const x of b) { if (x === 0) s = '1' + s; else break; } return s; }
function b58dec(str) {
  let n = 0n; for (const c of str) { const i = B58.indexOf(c); if (i < 0) throw new Error('b58'); n = n * 58n + BigInt(i); }
  let hex = n.toString(16); if (hex.length % 2) hex = '0' + hex; const body = n === 0n ? [] : hex.match(/../g).map(h => parseInt(h, 16));
  let lead = 0; for (const c of str) { if (c === '1') lead++; else break; } return Uint8Array.from([...new Array(lead).fill(0), ...body]);
}
const isSolAddr = (s) => { try { return b58dec(s).length === 32; } catch (_) { return false; } };

const META = 'valk-stealth:', INFO_SCAN = enc8.encode('valknet/stealth/v1/scan'), INFO_SEED = enc8.encode('valknet/stealth/v1/ed25519-seed');
const NOTE_KIND = 'valk-stealth/1', NOTE_MAX = BUCKET - 20, MEMO_MAX = 100, VALK_MINT = '8LBPjSjXZ4MCRb8XsroUPsJV4r9BMcbwez9CU65ELgPq';
const TOKEN22 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb', DEVNET_RPC = 'https://api.devnet.solana.com';
const scanOf = (sk) => { const s = hkdf(sk, new Uint8Array(0), INFO_SCAN, 32); return { sk: s, pk: pubFromPriv(s) }; };
const metaOf = (sk) => META + encodeWithChecksum(cat(pubFromPriv(sk), scanOf(sk).pk), 2);
function parseMeta(m) {
  m = m.trim(); if (!m.startsWith(META)) throw new Error('meta');
  const b = decodeWithChecksum(m.slice(META.length), 2); if (b.length !== 64) throw new Error('meta'); return { route: b.slice(0, 32), scan: b.slice(32) };
}
const seedOf = (shared, E, scanPk) => hkdf(shared, cat(E, scanPk), INFO_SEED, 32);
function stealthCreate(meta) {
  const { route, scan } = parseMeta(meta), e = rnd(32), E = pubFromPriv(e);
  return { E, route, address: b58enc(edPubFromSeed(seedOf(dh(e, scan), E, scan))) };
}
function stealthDerive(sk, E) {
  const sc = scanOf(sk), seed = seedOf(dh(sc.sk, E), E, sc.pk), pub = edPubFromSeed(seed);
  return { seed, pub, address: b58enc(pub) };
}
// ── v2-PQ стелс (как src/stealth.js): мета = route(X25519 ‖ ek) ‖ scan(X25519 ‖ ek); seed из гибридного секрета ──
const META_PQ = 'valk-stealth-pq:', NOTE_KIND_PQ = 'valk-stealth/2-pq', PQ_NOTE_BUCKETS = 4, NOTE_PQ_MAX = PQ_NOTE_BUCKETS * BUCKET - 20;
const INFO_SEED_PQ = enc8.encode('valknet/stealth/pq/v2/ed25519-seed');
const metaPQOf = (sk) => { const r = pqIdOf(sk), c = pqIdOf(scanOf(sk).sk); return META_PQ + encodeWithChecksum(cat(r.x, r.ek, c.x, c.ek), 4); };
function parseMetaPQ(m) {
  m = m.trim(); if (!m.startsWith(META_PQ)) throw new Error('meta');
  const b = decodeWithChecksum(m.slice(META_PQ.length), 4); if (b.length !== 2 * 1216) throw new Error('meta');
  const route = { x: b.slice(0, 32), ek: b.slice(32, 1216) }, scan = { x: b.slice(1216, 1248), ek: b.slice(1248) };
  MLKEM.checkEncapsulationKey(route.ek); MLKEM.checkEncapsulationKey(scan.ek); return { route, scan };
}
function stealthCreatePQ(meta) {
  const { route, scan } = parseMetaPQ(meta), h = hybridEnc(scan);
  return { E: h.E, ct: h.ct, route, pq: true, address: b58enc(edPubFromSeed(hkdf(h.ss, cat(h.E, scan.x), INFO_SEED_PQ, 32))), vseed: hkdf(h.ss, cat(h.E, scan.x), INFO_VAULT, 32) };
}
function stealthDerivePQ(sk, E, ct) {
  const sc = scanOf(sk), ss = hybridDec(sc.sk, E, ct), seed = hkdf(ss, cat(E, sc.pk), INFO_SEED_PQ, 32), pub = edPubFromSeed(seed);
  return { seed, pub, address: b58enc(pub), vseed: hkdf(ss, cat(E, sc.pk), INFO_VAULT, 32) };
}
const b64u = (b) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64uDec = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
function toBase(ui, dec = 9) {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(ui.trim()); if (!m || (m[2] || '').length > dec) throw new Error('amount');
  return (BigInt(m[1]) * 10n ** BigInt(dec) + BigInt((m[2] || '').padEnd(dec, '0') || '0')).toString();
}
function fromBase(b, dec = 9) { const s = BigInt(b).toString().padStart(dec + 1, '0'), f = s.slice(s.length - dec).replace(/0+$/, ''); return s.slice(0, s.length - dec) + (f ? '.' + f : ''); }
function buildNote({ E, address, mint, amount, memo, sig, ct, vault }) {
  if (vault && !ct) throw new Error('vault needs a PQ cheque');
  const text = ct ? JSON.stringify({ v: 2, k: NOTE_KIND_PQ, e: b58enc(E), q: b64u(ct), a: address, m: mint, n: amount, d: 9, x: memo, s: sig || null, c: 'devnet', ...(vault ? { w: vault } : {}) })
    : JSON.stringify({ v: 1, k: NOTE_KIND, e: b58enc(E), a: address, m: mint, n: amount, d: 9, x: memo, s: sig || null, c: 'devnet' });
  if (enc8.encode(memo).length > MEMO_MAX) throw new Error('memo');
  if (enc8.encode(text).length > (ct ? NOTE_PQ_MAX : NOTE_MAX)) throw new Error('size'); return text;
}
function parseNote(text) {
  const o = JSON.parse(text), pq = !!o && o.k === NOTE_KIND_PQ && o.v === 2;
  if (!o || (!pq && (o.k !== NOTE_KIND || o.v !== 1)) || !isSolAddr(o.e) || !isSolAddr(o.a)) throw new Error('note');
  let ct = null; if (pq) { try { ct = b64uDec(o.q); } catch (_) { throw new Error('note'); } if (ct.length !== 1088) throw new Error('note'); }
  if (o.m !== 'SOL' && !isSolAddr(o.m)) throw new Error('note');
  if (o.s && b58dec(o.s).length !== 64) throw new Error('note');
  if (!/^\d+$/.test(String(o.n))) throw new Error('note');
  if (o.w != null && (!pq || !isSolAddr(o.w))) throw new Error('note');
  return { E: b58dec(o.e), address: o.a, mint: o.m, amount: String(o.n), decimals: Number.isInteger(o.d) && o.d >= 0 && o.d <= 18 ? o.d : 9, memo: String(o.x || ''), sig: o.s || null, pq, ct, vault: o.w || null };
}
// луковые слои (как src/onion.js): classic ᛚᚢᚲ (X25519) и PQ ᛩᛚᚢᚲ (X25519 + ML-KEM-768 на каждом слое)
const OMAGIC = 'ᛚᚢᚲ', PQ_OMAGIC = 'ᛩᛚᚢᚲ', MAXL = 4, SLOT = 320, PHDR = 1 + 32 + 2 + SLOT, STEP = 32 + 16 + PHDR, PQ_STEP = 32 + 1088 + 16 + PHDR;
const INFO_O = enc8.encode('valknet/onion/v1'), INFO_OPQ = enc8.encode('valknet/onion/pq/v2');
const SUITE_C = {
  magic: OMAGIC, hdr: 32, step: STEP, id: (n) => n,
  wrap(n, payload) { const e = rnd(32), E = pubFromPriv(e); return cat(E, seal(kdf(dh(e, n), cat(E, n), INFO_O), cat(enc8.encode(OMAGIC), E, n), payload)); },
  key(sk, f) { const me = pubFromPriv(sk), E = f.slice(0, 32); return { k: kdf(dh(sk, E), cat(E, me), INFO_O), aad: cat(enc8.encode(OMAGIC), E, me) }; },
};
const SUITE_PQ = {
  magic: PQ_OMAGIC, hdr: 32 + 1088, step: PQ_STEP, id: (n) => n.x,
  wrap(n, payload) { const h = hybridEnc(n); return cat(h.E, h.ct, seal(kdf(h.ss, cat(h.E, n.x), INFO_OPQ), cat(enc8.encode(PQ_OMAGIC), h.E, n.x), payload)); },
  key(sk, f) { const me = pubFromPriv(sk), E = f.slice(0, 32), ct = f.slice(32, 1120); return { k: kdf(hybridDec(sk, E, ct), cat(E, me), INFO_OPQ), aad: cat(enc8.encode(PQ_OMAGIC), E, me) }; },
};
function onionWrap(core, recipient, relays, suite = SUITE_C) {
  const L = relays.length + 1, W = MAXL * suite.step + core.length, lenBuf = (n) => Uint8Array.of(n >> 8, n & 255), z = (n) => new Uint8Array(n);
  let payload = cat(Uint8Array.of(2), z(32), lenBuf(core.length), z(SLOT), core);
  payload = cat(payload, z(W - (L - 1) * suite.step - (suite.hdr + 16) - payload.length));
  let layer = suite.wrap(recipient, payload), next = suite.id(recipient);
  for (let i = relays.length - 1; i >= 0; i--) { payload = cat(Uint8Array.of(1), next, lenBuf(layer.length), z(SLOT), layer); layer = suite.wrap(relays[i], payload); next = suite.id(relays[i]); }
  const frame = cat(layer, rnd(W - layer.length));
  return { onion: suite.magic + encodeWithChecksum(frame), size: frame.length, next };
}
function onionPeel(onion, sk) {
  const p = onion.replace(/\s+/g, ''), suite = p.startsWith(PQ_OMAGIC) ? SUITE_PQ : SUITE_C; if (!p.startsWith(suite.magic)) throw new Error('magic');
  const frame = decodeWithChecksum(p.slice(suite.magic.length)), W = frame.length;
  if (W <= suite.hdr + 16) throw new Error('layer');
  let key; try { key = suite.key(sk, frame); } catch (_) { throw new Error('layer'); }
  for (let d = 0; d < MAXL; d++) {
    const S = W - d * suite.step; if (S <= suite.hdr + 16) break; let pl; try { pl = open(key.k, key.aad, frame.subarray(suite.hdr, S)); } catch (_) { continue; }
    const len = (pl[33] << 8) | pl[34], inner = pl.subarray(PHDR, PHDR + len); if (inner.length !== len) break;
    if (pl[0] === 2) return { type: 'deliver', frame: inner.slice(), pq: suite === SUITE_PQ };
    if (pl[0] === 1) return { type: 'forward', next: addrOf(pl.slice(1, 33)), onion: suite.magic + encodeWithChecksum(cat(inner, rnd(W - inner.length))), size: W };
    break;
  }
  throw new Error('layer');
}

// ═════════════════════════ ValkNet App additions (wallet · Solana devnet · relay chat) ═════════════════════════
// ── Ed25519 signing (RFC 8032) — needed to sign Solana transactions on-device ──
const ED_L = (1n << 252n) + 27742317777372353535851937790883648493n;
const modL = (x) => { const r = x % ED_L; return r >= 0n ? r : r + ED_L; };
function edEncode(pt) { const zi = inv(pt[2]), x = mod(pt[0] * zi), y = mod(pt[1] * zi), out = bigToLe(y, 32); out[31] |= Number(x & 1n) << 7; return out; }
/** seed(32) → Solana keypair { address, publicKey, secretKey(64, solana-keygen format), sign(msg) } */
function edKeypair(seed) {
  seed = Uint8Array.from(seed); if (seed.length !== 32) throw new Error('seed');
  const h = sha512(seed), s = h.slice(0, 32); s[0] &= 248; s[31] &= 127; s[31] |= 64;
  const a = leToBig(s), prefix = h.slice(32), publicKey = edEncode(edMul(a, ED_G));
  const sign = (msg) => {
    const r = modL(leToBig(sha512(cat(prefix, msg)))), R = edEncode(edMul(r, ED_G));
    const k = modL(leToBig(sha512(cat(R, publicKey, msg))));
    return cat(R, bigToLe(modL(r + k * a), 32));
  };
  return { seed, publicKey, address: b58enc(publicKey), secretKey: cat(seed, publicKey), sign };
}
/** Import a Solana secret: JSON array of 64 (solana-keygen), Base58 64-byte secret (Phantom export) or 32-byte seed. */
function parseSolanaSecret(input) {
  const s = String(input).trim(); let b;
  if (s.startsWith('[')) { const a = JSON.parse(s); if (!Array.isArray(a)) throw new Error('key'); b = Uint8Array.from(a); }
  else b = b58dec(s);
  if (b.length !== 64 && b.length !== 32) throw new Error('key');
  const kp = edKeypair(b.slice(0, 32));
  if (b.length === 64 && !eq(kp.publicKey, b.slice(32))) throw new Error('key-mismatch');
  return kp;
}

// ── Solana: PDA / ATA / transactions (same layout as src/solana-stealth.js) ──
const SYSTEM_PROGRAM = '11111111111111111111111111111111', ATA_PROGRAM = 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL';
const LAMPORTS_PER_SIG = 5000n, GAS_LAMPORTS = 3000000n, VALK_DECIMALS = 9;
/** Ed25519 point decoding and signature verification (RFC 8032, cofactorless), for the signed relay registry. */
function edDecode(bytes) {
  const b = Uint8Array.from(bytes); if (b.length !== 32) return null; const sign = b[31] >> 7; b[31] &= 0x7f; const y = leToBig(b); if (y >= P) return null;
  const y2 = mod(y * y), u = mod(y2 - 1n), v = mod(ED_D * y2 + 1n), x2 = mod(u * inv(v));
  let x = powmod(x2, (P + 3n) / 8n);
  if (mod(x * x) !== x2) { x = mod(x * powmod(2n, (P - 1n) / 4n)); if (mod(x * x) !== x2) return null; }
  if (x === 0n && sign) return null; if (Number(x & 1n) !== sign) x = P - x;
  return [x, y, 1n, mod(x * y)];
}
function edVerify(publicKey, msg, sig) {
  try {
    publicKey = Uint8Array.from(publicKey); sig = Uint8Array.from(sig); if (publicKey.length !== 32 || sig.length !== 64) return false;
    const A = edDecode(publicKey), R = edDecode(sig.subarray(0, 32)), s = leToBig(sig.slice(32)); if (!A || !R || s >= ED_L) return false;
    const k = modL(leToBig(sha512(cat(sig.subarray(0, 32), publicKey, msg))));
    return eq(edEncode(edMul(s, ED_G)), edEncode(edAdd(R, edMul(k, A))));
  } catch (_) { return false; }
}
function isOnCurve(bytes) {
  const b = Uint8Array.from(bytes); b[31] &= 0x7f; const y = leToBig(b); if (y >= P) return false;
  const y2 = mod(y * y), u = mod(y2 - 1n), v = mod(ED_D * y2 + 1n), x2 = mod(u * inv(v));
  if (x2 === 0n) return true; return powmod(x2, (P - 1n) / 2n) === 1n;
}
function findPDA(seeds, programId) {
  const pid = b58dec(programId);
  for (let bump = 255; bump >= 0; bump--) { const h = sha256(cat(...seeds, Uint8Array.of(bump), pid, enc8.encode('ProgramDerivedAddress'))); if (!isOnCurve(h)) return b58enc(h); }
  throw new Error('pda');
}
const ataOf = (owner, mint = APP.mint, prog = TOKEN22) => findPDA([b58dec(owner), b58dec(prog), b58dec(mint)], ATA_PROGRAM);
const cu16 = (n) => { const o = []; do { let b = n & 0x7f; n >>= 7; if (n) b |= 0x80; o.push(b); } while (n); return Uint8Array.from(o); };
const u64le = (n) => { const b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, BigInt(n), true); return b; };
const am = (pubkey, isSigner, isWritable) => ({ pubkey, isSigner, isWritable });
const IX = {
  systemTransfer: (from, to, lamports) => ({ programId: SYSTEM_PROGRAM, keys: [am(from, true, true), am(to, false, true)], data: cat(Uint8Array.of(2, 0, 0, 0), u64le(lamports)) }),
  createAtaIdempotent: (payer, ata, owner, mint, prog = TOKEN22) => ({ programId: ATA_PROGRAM,
    keys: [am(payer, true, true), am(ata, false, true), am(owner, false, false), am(mint, false, false), am(SYSTEM_PROGRAM, false, false), am(prog, false, false)], data: Uint8Array.of(1) }),
  transferChecked: (src, mint, dst, authority, amount, decimals, prog = TOKEN22) => ({ programId: prog,
    keys: [am(src, false, true), am(mint, false, false), am(dst, false, true), am(authority, true, false)], data: cat(Uint8Array.of(12), u64le(amount), Uint8Array.of(decimals)) }),
  closeAccount: (account, dest, owner, prog = TOKEN22) => ({ programId: prog, keys: [am(account, false, true), am(dest, false, true), am(owner, true, false)], data: Uint8Array.of(9) }),
};
function compileMessage(feePayer, instructions, blockhash) {
  const acc = new Map();
  const add = (k, s, w) => { const e = acc.get(k); if (e) { e.s ||= s; e.w ||= w; } else acc.set(k, { k, s, w }); };
  add(feePayer, true, true);
  for (const i of instructions) { for (const m of i.keys) add(m.pubkey, m.isSigner, m.isWritable); add(i.programId, false, false); }
  const all = [...acc.values()], rank = (a) => (a.k === feePayer ? 0 : a.s && a.w ? 1 : a.s ? 2 : a.w ? 3 : 4);
  all.sort((a, b) => rank(a) - rank(b));
  const keys = all.map((a) => a.k), idx = new Map(keys.map((k, i) => [k, i])), nSig = all.filter((a) => a.s).length;
  const header = Uint8Array.of(nSig, all.filter((a) => a.s && !a.w).length, all.filter((a) => !a.s && !a.w).length);
  const compiled = instructions.map((i) => cat(Uint8Array.of(idx.get(i.programId)), cu16(i.keys.length), Uint8Array.from(i.keys.map((m) => idx.get(m.pubkey))), cu16(i.data.length), i.data));
  return { message: cat(header, cu16(keys.length), ...keys.map(b58dec), b58dec(blockhash), cu16(compiled.length), ...compiled), signerKeys: keys.slice(0, nSig) };
}
function signTx(feePayer, instructions, blockhash, signers) {
  const { message, signerKeys } = compileMessage(feePayer, instructions, blockhash);
  const sigs = signerKeys.map((k) => { const s = signers.find((x) => x.address === k); if (!s) throw new Error('missing signer ' + k); return s.sign(message); });
  return { raw: cat(cu16(sigs.length), ...sigs, message), signature: b58enc(sigs[0]), message };
}
const b64std = (b) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };

// ── RPC (devnet only) ──
const APP = { rpc: DEVNET_RPC, relay: '', mint: VALK_MINT, fetch: (...a) => fetch(...a), sleep: (ms) => new Promise((r) => setTimeout(r, ms)) };
async function rpc(method, params = []) {
  let res; // the public devnet RPC rate-limits bursts (HTTP 429): back off and retry (re-sending the same signed bytes is harmless)
  for (let i = 0; ; i++) {
    res = await APP.fetch(APP.rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
    if (res.status !== 429 || i >= 5) break;
    await APP.sleep(800 * 2 ** i);
  }
  if (!res.ok) throw new Error(`RPC ${method}: HTTP ${res.status}`);
  const j = await res.json(); if (j.error) throw new Error(`RPC ${method}: ${j.error.message}`); return j.result;
}
async function getBalances(address, mint = APP.mint) {
  const [bal, toks] = await Promise.all([rpc('getBalance', [address, { commitment: 'confirmed' }]),
    rpc('getTokenAccountsByOwner', [address, { mint }, { encoding: 'jsonParsed', commitment: 'confirmed' }])]);
  let amount = 0n, decimals = VALK_DECIMALS;
  for (const a of toks.value) { const ta = a.account.data.parsed.info.tokenAmount; amount += BigInt(ta.amount); decimals = ta.decimals; }
  return { lamports: BigInt(bal.value), valk: amount, decimals };
}
const CONFIRM_LEVELS = { processed: 0, confirmed: 1, finalized: 2 };
/** Wait until a signature reaches `level` ('confirmed' by default; 'processed' only for an intermediate step whose failure is harmless). */
async function confirmSig(signature, timeoutMs = 60000, { level = 'confirmed', every = 400 } = {}) {
  const t0 = Date.now(), want = CONFIRM_LEVELS[level] ?? 1;
  await APP.sleep(every);
  while (Date.now() - t0 < timeoutMs) {
    const { value: [st] } = await rpc('getSignatureStatuses', [[signature], { searchTransactionHistory: false }]);
    if (st?.err) throw new Error('transaction failed: ' + JSON.stringify(st.err));
    if (st && (CONFIRM_LEVELS[st.confirmationStatus] ?? -1) >= want) return signature;
    await APP.sleep(every);
  }
  const { value: [last] } = await rpc('getSignatureStatuses', [[signature], { searchTransactionHistory: true }]);
  if (last && !last.err && (CONFIRM_LEVELS[last.confirmationStatus] ?? -1) >= want) return signature;
  throw new Error('confirmation timeout ' + signature);
}
async function sendIxs(payerKp, instructions, extra = [], { level = 'confirmed', blockhash = null } = {}) {
  const bh = blockhash || (await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }])).value.blockhash;
  const { raw, signature } = signTx(payerKp.address, instructions, bh, [payerKp, ...extra]);
  await rpc('sendTransaction', [b64std(raw), { encoding: 'base64', preflightCommitment: level === 'processed' ? 'processed' : 'confirmed' }]);
  await confirmSig(signature, 60000, { level });
  return signature;
}
async function airdrop(address, lamports = 1000000000n) { const sig = await rpc('requestAirdrop', [address, Number(lamports)]); await confirmSig(sig); return sig; }
const explorerTx = (sig) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
const explorerAddr = (a) => `https://explorer.solana.com/address/${a}?cluster=devnet`;
async function sendSol(kp, to, lamports) { if (!isSolAddr(to)) throw new Error('address'); return sendIxs(kp, [IX.systemTransfer(kp.address, to, BigInt(lamports))]); }
/** Public VALK transfer: creates the recipient's Token-2022 ATA if needed (paid by sender). */
async function sendValkPublic(kp, toOwner, amountBase) {
  if (!isSolAddr(toOwner)) throw new Error('address');
  const src = ataOf(kp.address), dst = ataOf(toOwner);
  return sendIxs(kp, [IX.createAtaIdempotent(kp.address, dst, toOwner, APP.mint), IX.transferChecked(src, APP.mint, dst, kp.address, BigInt(amountBase), VALK_DECIMALS)]);
}
/** Stealth instructions: fund a fresh one-time address (ATA + VALK + a little SOL "gas" so the recipient can claim without linking wallets). */
function stealthFundIxs(payer, oneTime, amountBase, gas = GAS_LAMPORTS, mint = APP.mint) {
  const dst = ataOf(oneTime, mint);
  return [IX.createAtaIdempotent(payer, dst, oneTime, mint), IX.transferChecked(ataOf(payer, mint), mint, dst, payer, BigInt(amountBase), VALK_DECIMALS),
    ...(gas > 0n ? [IX.systemTransfer(payer, oneTime, gas)] : [])];
}
/** Sender side: meta (valk-stealth-pq:… or valk-stealth:…) → one-time address, fund it on devnet, return the signed cheque (note). */
async function stealthSend(kp, meta, amountBase, memo = '') {
  const s = meta.trim().startsWith(META_PQ) ? stealthCreatePQ(meta) : stealthCreate(meta);
  const signature = await sendIxs(kp, stealthFundIxs(kp.address, s.address, amountBase));
  const note = buildNote({ E: s.E, ct: s.ct, address: s.address, mint: APP.mint, amount: String(amountBase), memo, sig: signature });
  return { note, signature, address: s.address, route: s.route, pq: !!s.pq };
}
/** Recipient side: note → one-time keypair (throws if the cheque is not for this identity). */
function stealthOpenNote(noteText, sk) {
  const n = parseNote(noteText), d = n.pq ? stealthDerivePQ(sk, n.E, n.ct) : stealthDerive(sk, n.E);
  if (d.address !== n.address) throw new Error('cheque is not for this identity');
  if (n.vault && vaultOf(d.vseed).address !== n.vault) throw new Error('cheque vault is not for this identity');
  return { note: n, keypair: edKeypair(d.seed), vseed: d.vseed || null };
}
/** Sweep a one-time address into dest (token first, account closed, then the SOL remainder). Fees paid by the one-time "gas". */
async function stealthClaim(oneKp, dest, mint = APP.mint) {
  const txs = [], b = await getBalances(oneKp.address, mint);
  if (b.lamports < LAMPORTS_PER_SIG) throw new Error('no SOL for the fee on the one-time address');
  if (b.valk > 0n) {
    const src = ataOf(oneKp.address, mint), dst = ataOf(dest, mint);
    txs.push({ kind: 'token', signature: await sendIxs(oneKp, [IX.createAtaIdempotent(oneKp.address, dst, dest, mint),
      IX.transferChecked(src, mint, dst, oneKp.address, b.valk, b.decimals), IX.closeAccount(src, dest, oneKp.address)]) });
  }
  const lamports = BigInt((await rpc('getBalance', [oneKp.address, { commitment: 'confirmed' }])).value), out = lamports - LAMPORTS_PER_SIG;
  if (out > 0n) txs.push({ kind: 'sol', signature: await sendIxs(oneKp, [IX.systemTransfer(oneKp.address, dest, out)]) });
  if (!txs.length) throw new Error('nothing to claim');
  return txs;
}

// ── PQ vault: stealth VALK behind Winternitz one-time signatures (hash-based, quantum-resistant) ──
// On-chain verifier: Blueshift's open-source WinterWallet program (MIT, github.com/blueshift-gg/winterwallet), deployed at the
// same address on devnet and mainnet. Funds sit in a PDA = ["winterwallet", id] with no Ed25519 private key at all; every spend
// must carry a WOTS signature (SHA-256, 22 message bytes + 2 checksum chains, w = 256) and rotates the PDA to a fresh key root.
// Key schedule (ours): vaultSeed = HKDF(hybrid X25519+ML-KEM shared secret, E ‖ scanX, "valknet/stealth/pq/v3/wots-vault").
//   position 0 → wallet id (Initialize), position 1 → claim key (the sender knows positions 0–1, like any stealth seed),
//   position ≥ 2 → owner-only keys from HKDF(identity secret, id, "valknet/vault/v1/owner"); the first claim rotates to them.
const WINTER_PROGRAM = 'winter5vMwvf51xrSVPTxbAAD6qiSTmPeRTSizMCQCa', COMPUTE_BUDGET = 'ComputeBudget111111111111111111111111111111';
const WOTS_N = 22, WOTS_T = WOTS_N + 2, WOTS_SIG_LEN = 32 * WOTS_T, VAULT_ACCOUNT_LEN = 65, VAULT_MAX_POS = 64;
const W_INIT = enc8.encode('WINTERWALLET_INITIALIZE'), W_ADV = enc8.encode('WINTERWALLET_ADVANCE'), W_SEED = enc8.encode('winterwallet');
const INFO_VAULT = enc8.encode('valknet/stealth/pq/v3/wots-vault'), INFO_VOWNER = enc8.encode('valknet/vault/v1/owner');
const WOTS_SCALAR_TAG = enc8.encode('valknet/wots/v1/scalar'), VAULT_POS_TAG = enc8.encode('valknet/vault/v1/pos');
// SOL "gas" on the cheque's one-time key (fee payer for the claim; it never holds VALK): enough to create the recipient's
// Token-2022 account (≈0.00207 SOL rent) + fees. Paying yourself needs only fees (your wallet already has the account and pays as fallback).
const VAULT_GAS_LAMPORTS = 2100000n, VAULT_GAS_SELF = 500000n, TOKEN22_ATA_RENT = 2074080n; // rent of a 170-byte Token-2022 account
const VAULT_INIT_CU = 1000000, VAULT_ADVANCE_CU = 1000000; // measured on devnet: ~430k (Initialize), ~270–460k (Advance)
const u32be = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n); return b; };
const u16le = (n) => Uint8Array.of(n & 255, (n >> 8) & 255);
/** Hash chain c ← SHA-256(c), n times, on a 32-byte value. Specialised single-block SHA-256 with no allocations per step
 *  (WOTS key generation is 24 × 255 hashes per key; this is ~10× faster than the generic sha256 above). */
const WC_W = new Uint32Array(64), WC_H = new Uint32Array(8), WC_IV = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
function wotsChain(x, n) {
  if (n === 0) return Uint8Array.from(x);
  const w = WC_W, h = WC_H;
  for (let i = 0; i < 8; i++) h[i] = ((x[4 * i] << 24) | (x[4 * i + 1] << 16) | (x[4 * i + 2] << 8) | x[4 * i + 3]) >>> 0;
  for (let r = 0; r < n; r++) {
    for (let i = 0; i < 8; i++) w[i] = h[i];
    w[8] = 0x80000000; w[9] = w[10] = w[11] = w[12] = w[13] = w[14] = 0; w[15] = 256;
    for (let i = 16; i < 64; i++) { const a = w[i - 15], b = w[i - 2];
      w[i] = (w[i - 16] + (((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3)) + w[i - 7] + (((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10))) >>> 0; }
    let a = WC_IV[0], b = WC_IV[1], c = WC_IV[2], d = WC_IV[3], e = WC_IV[4], f = WC_IV[5], g = WC_IV[6], hh = WC_IV[7];
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K256[i] + w[i]) | 0;
      const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] = (WC_IV[0] + a) >>> 0; h[1] = (WC_IV[1] + b) >>> 0; h[2] = (WC_IV[2] + c) >>> 0; h[3] = (WC_IV[3] + d) >>> 0;
    h[4] = (WC_IV[4] + e) >>> 0; h[5] = (WC_IV[5] + f) >>> 0; h[6] = (WC_IV[6] + g) >>> 0; h[7] = (WC_IV[7] + hh) >>> 0;
  }
  const out = new Uint8Array(32); for (let i = 0; i < 8; i++) { out[4 * i] = h[i] >>> 24; out[4 * i + 1] = h[i] >>> 16; out[4 * i + 2] = h[i] >>> 8; out[4 * i + 3] = h[i]; }
  return out;
}
/** Merkle root of the 24 WOTS public scalars (leaf tag 0x00, node tag 0x01, rightmost self-duplication) — same as winterwallet-core. */
function wotsMerklize(leaves) {
  const stack = [], levels = [];
  for (const leaf of leaves) {
    let h = sha256(cat(Uint8Array.of(0), leaf)), level = 0;
    while (stack.length && levels[levels.length - 1] === level) { h = sha256(cat(Uint8Array.of(1), stack.pop(), h)); levels.pop(); level++; }
    stack.push(h); levels.push(level);
  }
  while (stack.length > 1) {
    let top = stack.pop(), tl = levels.pop(); const nl = levels[levels.length - 1];
    while (tl < nl) { top = sha256(cat(Uint8Array.of(1), top, top)); tl++; }
    const next = stack.pop(); levels.pop(); stack.push(sha256(cat(Uint8Array.of(1), next, top))); levels.push(tl + 1);
  }
  return stack[0];
}
/** Chain lengths for a message: 22 digest bytes + 2 checksum bytes of Σ(255 − b). */
function wotsStepsFromDigest(digest) {
  const h = digest.subarray(0, WOTS_N); let s = 0; for (const b of h) s += 255 - b;
  return [...h, s >> 8, s & 255];
}
const wotsSteps = (parts) => wotsStepsFromDigest(sha256(cat(...parts)));
/** WOTS keypair from a 32-byte seed: scalar_i = HMAC-SHA256(seed, tag ‖ i), pub_i = SHA-256^255(scalar_i). */
function wotsKey(seed) {
  const sk = []; for (let i = 0; i < WOTS_T; i++) sk.push(hmac(seed, cat(WOTS_SCALAR_TAG, Uint8Array.of(i))));
  const pk = sk.map((s) => wotsChain(s, 255));
  return { sk, pk, root: wotsMerklize(pk) };
}
function wotsSign(key, parts) { const st = wotsSteps(parts); return cat(...key.sk.map((s, i) => wotsChain(s, st[i]))); }
function wotsRecover(sig, parts, digest = null) {
  if (!sig || !ArrayBuffer.isView(sig) || sig.length !== WOTS_SIG_LEN) throw new Error('wots signature length');
  const st = digest ? wotsStepsFromDigest(digest) : wotsSteps(parts); return st.map((n, i) => wotsChain(sig.subarray(32 * i, 32 * i + 32), 255 - n));
}
const wotsVerify = (sig, parts, root) => { try { return eq(wotsMerklize(wotsRecover(sig, parts)), root); } catch (_) { return false; } };
const WOTS_CACHE = new Map(); // derived one-time keys (pure function of seed+position), so the next spend's keys can be precomputed
function vaultPosKey(seed, k) {
  const id = b64u(seed) + ':' + k; let key = WOTS_CACHE.get(id);
  if (!key) { key = wotsKey(hmac(seed, cat(VAULT_POS_TAG, u32be(k)))); WOTS_CACHE.set(id, key); if (WOTS_CACHE.size > 64) WOTS_CACHE.delete(WOTS_CACHE.keys().next().value); }
  return key;
}
/** Precompute the keys the next spends will need (call when idle). */
function vaultWarm(v, fromPos, n = 2) { for (let k = Math.max(0, fromPos); k < fromPos + n; k++) { if (canDerive(v, k)) vaultKeyAt(v, k); } }
const vaultPda = (id) => findPDA([W_SEED, id], WINTER_PROGRAM);
/** Vault handle from the stealth vault seed (+ the recipient identity secret for owner-only positions). */
function vaultOf(vseed, sk = null) {
  const k0 = vaultPosKey(vseed, 0), id = k0.root, address = vaultPda(id);
  return { seed: vseed, id, address, ata: ataOf(address), owner: sk ? hkdf(Uint8Array.from(sk), id, INFO_VOWNER, 32) : null, _k0: k0 };
}
function vaultKeyAt(v, k) {
  if (k === 0) return v._k0 || vaultPosKey(v.seed, 0);
  if (v.main) return vaultPosKey(v.seed, k);
  if (k === 1) return vaultPosKey(v.seed, 1);
  if (!v.owner) throw new Error('owner secret required'); return vaultPosKey(v.owner, k);
}
IX.computeLimit = (units) => ({ programId: COMPUTE_BUDGET, keys: [], data: cat(Uint8Array.of(2), Uint8Array.of(units & 255, (units >> 8) & 255, (units >> 16) & 255, (units >>> 24) & 255)) });
/** Initialize: WOTS(position 0) over "WINTERWALLET_INITIALIZE" proves the id; stores root(position 1). Payer covers rent. */
function vaultInitIx(payer, v) {
  const sig = wotsSign(vaultKeyAt(v, 0), [W_INIT]), next = vaultKeyAt(v, 1).root;
  return { programId: WINTER_PROGRAM, keys: [am(payer, true, true), am(v.address, false, true), am(SYSTEM_PROGRAM, false, false)], data: cat(Uint8Array.of(0), sig, next) };
}
/** Token transfer CPI (Transfer, opcode 3) signed by the vault PDA. Works for Token-2022 mints without transfer-fee/hook extensions (VALK). */
const vaultTokenTransfer = (src, dst, authority, amount, prog = TOKEN22) => ({ programId: prog, keys: [am(src, false, true), am(dst, false, true), am(authority, false, false)], data: cat(Uint8Array.of(3), u64le(amount)) });
const vaultCloseToken = (acct, dest, authority, prog = TOKEN22) => ({ programId: prog, keys: [am(acct, false, true), am(dest, false, true), am(authority, false, false)], data: Uint8Array.of(9) });
/** Advance: sign (tag, id, current root, new root, every passthrough address, payload) with the current WOTS key; run inner CPIs as the PDA. */
function vaultAdvanceIx(v, curKey, newRoot, inner = []) {
  const pass = [], pay = [Uint8Array.of(inner.length)];
  for (const i of inner) {
    if (i.keys.length > 16) throw new Error('too many accounts');
    pass.push(am(i.programId, false, false), ...i.keys.map((m) => am(m.pubkey, false, m.isWritable)));
    pay.push(Uint8Array.of(i.keys.length), u16le(i.data.length), i.data);
  }
  const payload = cat(...pay), parts = [W_ADV, v.id, curKey.root, newRoot, ...pass.map((m) => b58dec(m.pubkey)), payload];
  const sig = wotsSign(curKey, parts);
  return { programId: WINTER_PROGRAM, keys: [am(v.address, false, true), ...pass], data: cat(Uint8Array.of(1), sig, newRoot, payload), sig, parts };
}
/** On-chain vault account → { id, root, bump } or null. */
async function vaultAccount(address) {
  const r = await rpc('getAccountInfo', [address, { encoding: 'base64', commitment: 'confirmed' }]);
  if (!r || !r.value) return null;
  if (r.value.owner !== WINTER_PROGRAM) throw new Error('not a WinterWallet vault');
  const d = Uint8Array.from(atob(r.value.data[0]), (c) => c.charCodeAt(0)); if (d.length !== VAULT_ACCOUNT_LEN) throw new Error('vault data');
  return { id: d.slice(0, 32), root: d.slice(32, 64), bump: d[64], lamports: BigInt(r.value.lamports) };
}
async function vaultTokenBalance(v, mint = APP.mint) {
  const r = await rpc('getAccountInfo', [ataOf(v.address, mint), { encoding: 'jsonParsed', commitment: 'confirmed' }]);
  const ta = r && r.value && r.value.data && r.value.data.parsed ? r.value.data.parsed.info.tokenAmount : null;
  return ta ? { amount: BigInt(ta.amount), decimals: ta.decimals, exists: true } : { amount: 0n, decimals: VALK_DECIMALS, exists: false };
}
/** Which key position the vault's stored root belongs to (1 = sender-known claim key, ≥ 2 = owner-only). */
function vaultFindPosition(v, root, max = VAULT_MAX_POS) {
  for (let k = 1; k <= max; k++) { if (k >= 2 && !v.owner && !v.main) break; const key = vaultKeyAt(v, k); if (eq(key.root, root)) return { k, key }; }
  return null;
}
/** Sender: fund a PQ vault for the recipient's PQ meta. Tx 1 initialises the vault, tx 2 moves VALK into the vault's token account
 *  and a little SOL "gas" to the one-time Ed25519 address (fee payer for the claim; it never holds the VALK). */
async function stealthSendVault(kp, meta, amountBase, memo = '', mint = APP.mint, { gas = VAULT_GAS_LAMPORTS } = {}) {
  if (!meta.trim().startsWith(META_PQ)) throw new Error('PQ vault needs a valk-stealth-pq: contact');
  const s = stealthCreatePQ(meta), v = vaultOf(s.vseed);
  const initSig = await sendIxs(kp, [IX.computeLimit(VAULT_INIT_CU), vaultInitIx(kp.address, v)]);
  const signature = await sendIxs(kp, [IX.createAtaIdempotent(kp.address, v.ata, v.address, mint),
    IX.transferChecked(ataOf(kp.address, mint), mint, v.ata, kp.address, BigInt(amountBase), VALK_DECIMALS), IX.systemTransfer(kp.address, s.address, BigInt(gas))]);
  const note = buildNote({ E: s.E, ct: s.ct, address: s.address, mint, amount: String(amountBase), memo, sig: signature, vault: v.address });
  return { note, signature, initSig, address: s.address, vault: v.address, route: s.route, pq: true };
}
/** Recipient: claim a vault cheque. Always rotates the vault to an owner-only key (so the sender can no longer move it).
 *  dest = null → keep the VALK in the vault ("secure"); dest = wallet → withdraw `amount` (default all) to dest's token account.
 *  Fee payer = the cheque's one-time gas key (falls back to feeKp). A partial withdrawal leaves the change in the rotated vault. */
async function vaultClaim(opened, sk, { dest = null, amount = null, feeKp = null, mint = null, st = null, persist = () => {} } = {}) {
  const n = opened.note; if (!n.vault) throw new Error('not a vault cheque');
  const v = vaultOf(opened.vseed, sk); if (v.address !== n.vault) throw new Error('vault address mismatch');
  mint = mint || (n.mint === 'SOL' ? APP.mint : n.mint); st = st || {};
  const bal = await vaultTokenBalance(v, mint), dAta = dest ? ataOf(dest, mint) : null;
  const needAta = !!dest && !(await accountExists(dAta));
  let payer = opened.keypair;
  const gas = BigInt((await rpc('getBalance', [payer.address, { commitment: 'confirmed' }])).value);
  if (gas < (needAta ? TOKEN22_ATA_RENT + 2n * LAMPORTS_PER_SIG : 2n * LAMPORTS_PER_SIG)) { if (!feeKp) throw new Error('not enough SOL for the network fee'); payer = feeKp; }
  const amt = dest ? (amount == null ? bal.amount : BigInt(amount)) : 0n;
  if (dest && (amt <= 0n || amt > bal.amount)) throw new Error('amount');
  const all = !!dest && amt === bal.amount, toVault = !!dest && (await vaultAccount(dest).catch(() => null)) !== null;
  const inner = () => {
    if (!dest) return [];
    const ix = [vaultTokenTransfer(v.ata, dAta, v.address, amt)];
    if (all) { ix.push(vaultCloseToken(v.ata, dest, v.address)); if (toVault) ix.push(winterCloseIx(v.address, dest)); } // emptied: return rent (and the vault account itself, when sweeping into a vault)
    return ix;
  };
  const r = await vaultRun(v, st, inner, { feeKp: payer, persist, pre: needAta ? [IX.createAtaIdempotent(payer.address, dAta, dest, mint)] : [] });
  const txs = r.txs.map((x) => ({ kind: dest ? (toVault ? 'to-vault' : 'withdraw') : 'secure', signature: x.signature, position: x.position }));
  return { txs, vault: v.address, position: r.position, closed: all && toVault, remaining: bal.amount - amt };
}
/** Status of a vault cheque for the UI: initialised?, balance, and whether only you can spend it now. */
async function vaultStatus(opened, sk, mint = APP.mint) {
  const v = vaultOf(opened.vseed, sk), acct = await vaultAccount(v.address), bal = await vaultTokenBalance(v, mint);
  if (!acct) return { address: v.address, initialised: false, amount: bal.amount, ownerOnly: false, closed: false };
  const pos = vaultFindPosition(v, acct.root);
  return { address: v.address, initialised: true, amount: bal.amount, position: pos ? pos.k : null, ownerOnly: !!pos && pos.k >= 2 };
}

// ── One-time-use safety for every vault spend (stealth vaults and the main vault) ──
// A WOTS key must sign exactly one message. Before an Advance is sent anywhere, the signed instruction is persisted as `pending`
// (st.pending = { pos, ix, pre }). If the network call fails, the next attempt re-sends the SAME signed instruction (the WOTS
// preimage has no blockhash, so it can ride in a fresh transaction) instead of signing something new with the same key.
const ixToJson = (i) => ({ p: i.programId, k: i.keys.map((m) => [m.pubkey, m.isSigner ? 1 : 0, m.isWritable ? 1 : 0]), d: b64u(i.data) });
const ixFromJson = (j) => ({ programId: j.p, keys: j.k.map(([pubkey, s, w]) => am(pubkey, !!s, !!w)), data: b64uDec(j.d) });
const canDerive = (v, k) => !!v.main || k < 2 || !!v.owner;
function vaultFindPositionHint(v, root, hint = 1, max = VAULT_MAX_POS) {
  const tried = new Set(), check = (k) => { if (k < 1 || tried.has(k) || !canDerive(v, k)) return null; tried.add(k); const key = vaultKeyAt(v, k); return eq(key.root, root) ? { k, key } : null; };
  for (let k = Math.max(1, hint); k < hint + 24; k++) { const r = check(k); if (r) return r; }
  for (let k = 1, lim = Math.max(max, hint + 64); k <= lim; k++) { const r = check(k); if (r) return r; }
  return null;
}
async function sendWithPayer(feeKp, ixs) { return sendIxs(feeKp, ixs); }
/** Execute one Advance on vault v with inner CPIs; st = { pos, pending } (persisted by `persist`). Returns { signature, position, replayed }. */
// One vault operation at a time per vault (in this process): two concurrent spends could otherwise both sign with the
// same one-time key (e.g. a background fee top-up racing a payment) — that is WOTS key reuse.
const VAULT_LOCKS = new Map();
function vaultSerial(addr, fn) {
  const prev = VAULT_LOCKS.get(addr) || Promise.resolve();
  const run = prev.catch(() => {}).then(fn); const tail = run.catch(() => {});
  VAULT_LOCKS.set(addr, tail); tail.then(() => { if (VAULT_LOCKS.get(addr) === tail) VAULT_LOCKS.delete(addr); });
  return run;
}
function vaultExec(v, st, inner, opts = {}) { return vaultSerial(v.address, () => vaultExecLocked(v, st, inner, opts)); }
async function vaultExecLocked(v, st, inner, { feeKp, persist = () => {}, pre = [], acct = null, level = 'confirmed', preLevel = 'confirmed', onSigned = null, staleWaitMs = 20000 } = {}) {
  if (!feeKp) throw new Error('fee payer required');
  const opsBefore = st._ops || 0; if (acct && acct._ops !== undefined && acct._ops !== opsBefore) acct = null; // prefetched before another op ran → stale
  acct = acct || await vaultAccount(v.address); if (!acct) throw new Error('vault not initialised yet');
  let found = vaultFindPositionHint(v, acct.root, st.pos || 1); if (!found) throw new Error('vault key not found (moved elsewhere?)');
  // Never sign anything new with a key below st.pos: that key was already used (the chain view is just lagging).
  const t0 = Date.now();
  while (found.k < (st.pos || 1) && !(st.pending && st.pending.pos === found.k)) {
    if (Date.now() - t0 > staleWaitMs) throw new Error('vault is still settling a previous payment — try again in a few seconds');
    await APP.sleep(500); acct = await vaultAccount(v.address); found = acct && vaultFindPositionHint(v, acct.root, st.pos || 1);
    if (!found) throw new Error('vault key not found (moved elsewhere?)');
  }
  st._ops = opsBefore + 1;
  if (st.pending && st.pending.pos === found.k) { // an earlier signed spend at this key never landed: send exactly that one, never a new signature
    const pend = st.pending; if (pend.pre && pend.pre.length) await sendWithPayer(feeKp, pend.pre.map(ixFromJson)).catch(() => {});
    const signature = await sendWithPayer(feeKp, [IX.computeLimit(VAULT_ADVANCE_CU), ixFromJson(pend.ix)]);
    st.pos = found.k + 1; st.pending = null; await persist(st); return { signature, position: st.pos, replayed: true };
  }
  st.pending = null;
  const next = vaultKeyAt(v, found.k + 1), ix = vaultAdvanceIx(v, found.key, next.root, inner), plain = { programId: ix.programId, keys: ix.keys, data: ix.data };
  st.pending = { pos: found.k, ix: ixToJson(plain), pre: pre.map(ixToJson) }; st.pos = found.k; await persist(st); // durable BEFORE any send
  if (onSigned) onSigned();
  if (pre.length) await sendIxs(feeKp, pre, [], { level: preLevel });
  const signature = await sendIxs(feeKp, [IX.computeLimit(VAULT_ADVANCE_CU), plain], [], { level });
  st.pos = found.k + 1; st.pending = null; await persist(st);
  return { signature, position: st.pos, replayed: false };
}
/** vaultExec that, if it first had to replay an older pending spend, then runs the new one (inner built after the replay). */
async function vaultRun(v, st, buildInner, opts) {
  let r = await vaultExec(v, st, await buildInner(), opts); const out = [r];
  if (r.replayed) { r = await vaultExec(v, st, await buildInner(), { ...opts, acct: null }); out.push(r); }
  return { signature: r.signature, position: r.position, txs: out };
}
// inner WinterWallet CPIs (the vault PDA is promoted to signer by the program)
const winterWithdrawIx = (wallet, receiver, lamports) => ({ programId: WINTER_PROGRAM, keys: [am(wallet, false, true), am(receiver, false, true)], data: cat(Uint8Array.of(2), u64le(lamports)) });
const winterCloseIx = (wallet, receiver) => ({ programId: WINTER_PROGRAM, keys: [am(wallet, false, true), am(receiver, false, true)], data: Uint8Array.of(3) });

// ── Main vault: the user's own balance lives here (VALK in the PDA's token account, SOL as PDA lamports above rent) ──
// Every key position (0 = id, 1, 2, …) derives from HKDF(identity secret, "valknet/vault/v1/main"); nobody else knows any of them.
// The Ed25519 wallet key is only the network-fee payer (small SOL), refilled from the vault when it runs low.
const INFO_VMAIN = enc8.encode('valknet/vault/v1/main');
const VAULT_RENT = 1343280n /* fallback (mainnet-style rent); the live value comes from vaultRent() */, FEE_TARGET = 10000000n, FEE_LOW = 6000000n; // 0.01 SOL kept on the fee key; refill below 0.006
const mainVaultOf = (sk) => { const seed = hkdf(Uint8Array.from(sk), new Uint8Array(0), INFO_VMAIN, 32); return { ...vaultOf(seed), main: true, owner: null }; };
/** Create the main vault (Initialize, fee payer pays ≈0.00134 SOL rent) and its VALK token account if missing. */
async function ensureMainVault(sk, feeKp, mint = APP.mint) {
  const v = mainVaultOf(sk), txs = [];
  if (!(await vaultAccount(v.address))) txs.push(await sendIxs(feeKp, [IX.computeLimit(VAULT_INIT_CU), vaultInitIx(feeKp.address, v)]));
  if (!(await accountExists(v.ata))) txs.push(await sendIxs(feeKp, [IX.createAtaIdempotent(feeKp.address, v.ata, v.address, mint)]));
  return { vault: v, txs };
}
let vaultRentCache = null; // rent-exempt minimum for the 65-byte vault account, read from the cluster (it is not a constant across clusters)
async function vaultRent() { if (vaultRentCache == null) { try { vaultRentCache = BigInt(await rpc('getMinimumBalanceForRentExemption', [VAULT_ACCOUNT_LEN])); } catch (_) { return VAULT_RENT; } } return vaultRentCache; }
async function mainVaultBalances(sk, mint = APP.mint) {
  const v = mainVaultOf(sk), [acct, tok, rent] = await Promise.all([vaultAccount(v.address).catch(() => null), vaultTokenBalance(v, mint), vaultRent()]);
  const lamports = acct ? acct.lamports : BigInt((await rpc('getBalance', [v.address, { commitment: 'confirmed' }])).value);
  return { address: v.address, initialised: !!acct, valk: tok.amount, decimals: tok.decimals, lamports, sol: acct ? (lamports > rent ? lamports - rent : 0n) : lamports };
}
/** Move everything from the Ed25519 wallet into the main vault: all VALK (wallet token account closed), SOL above the fee reserve. */
async function migrateToVault(kp, sk, { keep = FEE_TARGET, mint = APP.mint } = {}) {
  const { vault: v, txs } = await ensureMainVault(sk, kp, mint), b = await getBalances(kp.address, mint), ixs = [];
  if (b.valk > 0n) ixs.push(IX.transferChecked(ataOf(kp.address, mint), mint, v.ata, kp.address, b.valk, b.decimals || VALK_DECIMALS), IX.closeAccount(ataOf(kp.address, mint), kp.address, kp.address));
  const after = b.lamports + (b.valk > 0n ? TOKEN22_ATA_RENT : 0n) - 2n * LAMPORTS_PER_SIG, sol = after > keep ? after - keep : 0n;
  if (sol > 100000n) ixs.push(IX.systemTransfer(kp.address, v.address, sol));
  if (ixs.length) txs.push(await sendIxs(kp, ixs));
  return { vault: v.address, valk: b.valk, sol, txs };
}
/** Refill the fee key from vault SOL when it is low (Advance with the program's own lamport Withdraw). */
async function topUpFeeKey(sk, st, feeKp, { persist, target = FEE_TARGET, low = FEE_LOW } = {}) {
  const fee = BigInt((await rpc('getBalance', [feeKp.address, { commitment: 'confirmed' }])).value); if (fee >= low) return null;
  const v = mainVaultOf(sk), b = await mainVaultBalances(sk); const amt = (target - fee) < b.sol ? target - fee : b.sol;
  if (amt < 100000n || fee < 3n * LAMPORTS_PER_SIG) return null;
  return vaultRun(v, st, () => [winterWithdrawIx(v.address, feeKp.address, amt)], { feeKp, persist });
}
/** Vault → vault private payment: sender's main vault pays straight into the recipient's fresh stealth vault (from the PQ meta).
 *  The VALK never touches an Ed25519 owner account; change stays in the sender's vault under the next key. */
async function vaultPay(sk, st, feeKp, meta, amountBase, memo = '', { persist, mint = APP.mint, onStep = () => {}, pre = null } = {}) {
  if (!meta.trim().startsWith(META_PQ)) throw new Error('a valk-stealth-pq: contact is required');
  const me = mainVaultOf(sk), amt = BigInt(amountBase);
  // 1) one round of parallel reads (balance, vault root, blockhash) while the payment keys are derived
  const ops = st._ops || 0;
  const [bal, acct, bh] = pre || await Promise.all([vaultTokenBalance(me, mint), vaultAccount(me.address), rpc('getLatestBlockhash', [{ commitment: 'confirmed' }])]);
  if (bal.amount < amt) throw new Error('Not enough VALK in your vault');
  if (!acct) throw new Error('vault not initialised yet');
  if (!pre) acct._ops = ops;
  const s = stealthCreatePQ(meta), rv = vaultOf(s.vseed);
  onStep('vault');
  // 2) ONE transaction creates the recipient's stealth vault AND its token account (was two). 'processed' is enough here:
  //    if that block were dropped, the payment below fails harmlessly and the signed spend is re-sent unchanged later.
  const initSig = await sendIxs(feeKp, [IX.computeLimit(VAULT_INIT_CU), vaultInitIx(feeKp.address, rv), IX.createAtaIdempotent(feeKp.address, rv.ata, rv.address, mint)], [], { level: 'processed', blockhash: bh.value.blockhash });
  onStep('sign');
  // 3) the main vault's Advance (Winternitz-signed transfer), confirmed
  const r = await vaultRun(me, st, () => [vaultTokenTransfer(me.ata, rv.ata, me.address, amt)], { feeKp, persist, acct, onSigned: () => onStep('send') });
  const note = buildNote({ E: s.E, ct: s.ct, address: s.address, mint, amount: String(amt), memo, sig: r.signature, vault: rv.address });
  return { note, signature: r.signature, initSig, vault: rv.address, from: me.address, position: r.position, route: s.route, pq: true };
}
/** What the app's Send button runs: checks, vault → vault payment, encrypted note to the recipient, and (afterwards, in the
 *  background) a fee-key refill if it ran low. onStep(name) reports progress: check → vault → sign → send → notify → done. */
async function appSend(sk, st, feeKp, contact, amountBase, memo = '', { persist = () => {}, onStep = () => {}, sigOpts = {}, from = null, mint = APP.mint } = {}) {
  onStep('check');
  const me = mainVaultOf(sk);
  const ops = st._ops || 0;
  const [fee, bal, acct, bh] = await Promise.all([rpc('getBalance', [feeKp.address, { commitment: 'confirmed' }]).then((x) => BigInt(x.value)), vaultTokenBalance(me, mint), vaultAccount(me.address), rpc('getLatestBlockhash', [{ commitment: 'confirmed' }])]);
  if (acct) acct._ops = ops; // the prefetched root is only trusted if no other vault operation ran in between
  let pre = [bal, acct, bh];
  if (fee < PAY_FEE_NEED) { // not enough SOL on the fee key for the new vault's rent: refill from the vault first
    await topUpFeeKey(sk, st, feeKp, { persist, low: PAY_FEE_NEED + 1n }); pre = null;
  }
  vaultWarm(me, (st.pos || 1) + 1, 1);
  const r = await vaultPay(sk, st, feeKp, contact.meta, amountBase, memo, { persist, mint, onStep, pre });
  onStep('notify');
  let delivered = false;
  try { await sendEnvelope({ k: 'cheque', note: r.note, f: from, ts: Date.now() }, sk, contact, undefined, sigOpts); delivered = true; } catch (_) {}
  onStep('done');
  topUpFeeKey(sk, st, feeKp, { persist }).catch(() => null); // background, never blocks the payment
  return { ...r, delivered };
}
const PAY_FEE_NEED = 2500000n; // ≈ stealth-vault rent + its token account + 3 fees, with margin
/** Withdraw from the main vault to an EXTERNAL address (Ed25519 owner — not quantum-safe once it lands there). */
async function vaultWithdrawExternal(sk, st, feeKp, to, amountBase, { asset = 'valk', persist, mint = APP.mint } = {}) {
  if (!isSolAddr(to)) throw new Error('address');
  const v = mainVaultOf(sk), amt = BigInt(amountBase);
  if (asset === 'sol') { const b = await mainVaultBalances(sk); if (b.sol < amt) throw new Error('Not enough SOL in your vault'); return vaultRun(v, st, () => [winterWithdrawIx(v.address, to, amt)], { feeKp, persist }); }
  const bal = await vaultTokenBalance(v, mint); if (bal.amount < amt) throw new Error('Not enough VALK in your vault');
  const dst = ataOf(to, mint), pre = (await accountExists(dst)) ? [] : [IX.createAtaIdempotent(feeKp.address, dst, to, mint)];
  return vaultRun(v, st, () => [vaultTokenTransfer(v.ata, dst, v.address, amt)], { feeKp, persist, pre });
}

// ── Encryption at rest (optional password / PIN): PBKDF2-SHA256 (600k iterations, WebCrypto) → AES-256-GCM ──
const LOCK_TAG = 'valknet/lock/v1', LOCK_ITER = 600000;
async function lockKeyFrom(password, salt, iter = LOCK_ITER) {
  if (!password) throw new Error('Enter your password');
  const base = await crypto.subtle.importKey('raw', enc8.encode(String(password).normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function sealJson(key, salt, iter, obj) {
  const iv = rnd(12), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc8.encode(LOCK_TAG) }, key, enc8.encode(JSON.stringify(obj))));
  return { enc: LOCK_TAG, kdf: 'PBKDF2-SHA256', iter, salt: b64u(salt), iv: b64u(iv), ct: b64u(ct) };
}
const isLockBlob = (b) => !!b && b.enc === LOCK_TAG && typeof b.ct === 'string';
async function openJson(key, blob) {
  try { return JSON.parse(dec8.decode(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64uDec(blob.iv), additionalData: enc8.encode(LOCK_TAG) }, key, b64uDec(blob.ct))))); }
  catch (_) { throw new Error('Wrong password'); }
}
/** Encrypt any JSON value with a password (fresh salt). Returns { blob, key, salt, iter } so callers can re-seal without re-deriving. */
async function lockWithPassword(obj, password, iter = LOCK_ITER) { const salt = rnd(16), key = await lockKeyFrom(password, salt, iter); return { blob: await sealJson(key, salt, iter, obj), key, salt, iter }; }
async function unlockWithPassword(blob, password) {
  if (!isLockBlob(blob)) throw new Error('not an encrypted ValkNet blob');
  const iter = Number(blob.iter); if (!Number.isInteger(iter) || iter < 100000 || iter > 5000000) throw new Error('bad key-derivation parameters');
  const salt = b64uDec(blob.salt), key = await lockKeyFrom(password, salt, iter);
  return { obj: await openJson(key, blob), key, salt, iter };
}

// ── Chat & cheque envelopes over the ciphertext-only relay ──
// mailbox id = SHA-256("valknet/app/v1/mailbox" ‖ X25519 route key)[0..16] — the relay sees only this id and opaque runes.
const MBOX_INFO = enc8.encode('valknet/app/v1/mailbox');
const mailboxOf = (routeX) => hexOf(sha256(cat(MBOX_INFO, routeX)).subarray(0, 16));
const contactIdOf = (meta) => hexOf(sha256(enc8.encode(meta.replace(/\s+/g, ''))).subarray(0, 16));
/** Contact = the PQ stealth meta-address (route X25519+ML-KEM ‖ scan X25519+ML-KEM): one string for chat AND private payments. */
function parseContact(str) {
  const meta = String(str).replace(/\s+/g, ''); const { route, scan } = parseMetaPQ(meta);
  return { meta, route, scan, id: contactIdOf(meta), mbox: mailboxOf(route.x), fp: fingerprint(route.x) };
}

// ── Contact safety runes (display only — encryption is unchanged) ──
// Elder Futhark, 24 runes of the U+16A0 block. This is a pairwise verification fingerprint
// (like Signal safety numbers): both parties independently derive the same 20-rune string
// from their X25519 + ML-KEM-768 public keys. 20 × log2(24) ≈ 91.73 bits (≥ 80).
// Construction: SHA-256("valknet-rune-fp-v1" ‖ lo ‖ hi) where lo, hi are the two parties'
// (X25519 ‖ ML-KEM-768 ek) blobs sorted lexicographically, then unbiased base-24 encoding
// by rejection sampling (skip bytes ≥ 240 = 24×10). Extra SHA-256(digest ‖ counter) blocks
// are only used if the first digest doesn't yield 20 accepted bytes.
const FUTHARK24 = [...'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'];
const RUNE_FP_TAG = 'valknet-rune-fp-v1', RUNE_FP_SELF_TAG = 'valknet-rune-fp-self-v1', RUNE_FP_LEN = 20;
function cmpBytes(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}
function partyKeyBlob(party) {
  if (!party || !(party.x instanceof Uint8Array) || party.x.length !== 32 || !(party.ek instanceof Uint8Array) || party.ek.length !== 1184) throw new Error('party keys');
  return cat(party.x, party.ek);
}
/** Unbiased map of a digest onto n Elder Futhark runes (rejection sampling). */
function encodeFuthark24(seed, n = RUNE_FP_LEN) {
  let out = '', i = 0, round = 0, buf = seed;
  while (out.length < n) {
    if (i >= buf.length) { round++; if (round > 32) throw new Error('rune encode'); buf = sha256(cat(seed, Uint8Array.of(round))); i = 0; }
    const b = buf[i++];
    if (b >= 240) continue;
    out += FUTHARK24[b % 24];
  }
  return out;
}
function formatRuneFp(runes) {
  const s = [...String(runes)].filter((r) => r !== ' ' && r !== '\u00a0').join('');
  const parts = [];
  for (let i = 0; i < s.length; i += 5) parts.push(s.slice(i, i + 5));
  return parts.join(' ');
}
function parseRuneFp(s) {
  const r = [...String(s || '')].filter((c) => c !== ' ' && c !== '\u00a0');
  if (r.length !== RUNE_FP_LEN || r.some((c) => !FUTHARK24.includes(c))) throw new Error('rune fingerprint');
  return r.join('');
}
// v2 (when BOTH parties' hybrid signing-key ids are known): each blob also carries the 32-byte id of the party's
// Ed25519 + ML-DSA-65 signing key, so matching runes also prove nobody swapped the post-quantum signature keys.
const RUNE_FP_TAG2 = 'valknet-rune-fp-v2', RUNE_FP_SELF_TAG2 = 'valknet-rune-fp-self-v2';
const sigHOf = (party) => (party && party.sigH && party.sigH.length === 32 ? party.sigH : null);
function runeFingerprint(a, b) {
  const v2 = !!(sigHOf(a) && sigHOf(b));
  const A = v2 ? cat(partyKeyBlob(a), a.sigH) : partyKeyBlob(a), B = v2 ? cat(partyKeyBlob(b), b.sigH) : partyKeyBlob(b);
  const [lo, hi] = cmpBytes(A, B) <= 0 ? [A, B] : [B, A];
  return formatRuneFp(encodeFuthark24(sha256(cat(enc8.encode(v2 ? RUNE_FP_TAG2 : RUNE_FP_TAG), lo, hi))));
}
function selfRuneFingerprint(party) {
  if (sigHOf(party)) return formatRuneFp(encodeFuthark24(sha256(cat(enc8.encode(RUNE_FP_SELF_TAG2), partyKeyBlob(party), party.sigH))));
  return formatRuneFp(encodeFuthark24(sha256(cat(enc8.encode(RUNE_FP_SELF_TAG), partyKeyBlob(party)))));
}
// ── Hybrid identity signatures: Ed25519 + ML-DSA-65 (FIPS 204, @noble/post-quantum) ──
// Both keys are derived from the identity secret; a signature is valid only if BOTH verify, so it stays unforgeable as long as
// either Ed25519 (classical) or ML-DSA-65 (post-quantum) holds. Used to sign every chat/cheque envelope and the relay registry.
// Public key blob = Ed25519 pk (32) ‖ ML-DSA-65 pk (1952); its id h = SHA-256("valknet/sig-pk/v1" ‖ blob).
const INFO_SIG_ED = enc8.encode('valknet/id/v1/sig-ed25519'), INFO_SIG_PQ = enc8.encode('valknet/id/v1/sig-ml-dsa-65');
const HSIG_TAG = enc8.encode('valknet/hybrid-sig/v1'), SIGPK_TAG = enc8.encode('valknet/sig-pk/v1'), ENV_SIG_TAG = enc8.encode('valknet/envelope-sig/v1');
const MLDSA_PK = 1952, MLDSA_SIG = 3309, SIGPK_LEN = 32 + MLDSA_PK, HSIG_LEN = 64 + MLDSA_SIG;
const sigCache = new Map(), ENVELOPE_MAX_BYTES = 64 * 1024 - 512; // relay limit (RELAY_MAX_BYTES) with headroom
const sigPkHash = (blob) => sha256(cat(SIGPK_TAG, blob));
function sigIdOf(sk) {
  const k = hexOf(sk); let v = sigCache.get(k); if (v) return v;
  if (!MLDSA) throw new Error('ML-DSA-65 is not available');
  const ed = edKeypair(hkdf(Uint8Array.from(sk), new Uint8Array(0), INFO_SIG_ED, 32)), pq = MLDSA.keygen(hkdf(Uint8Array.from(sk), new Uint8Array(0), INFO_SIG_PQ, 32));
  const pk = cat(ed.publicKey, pq.publicKey);
  v = { ed, pqSk: pq.secretKey, pk, h: sigPkHash(pk) }; sigCache.set(k, v); return v;
}
/** Hybrid signature (64-byte Ed25519 ‖ 3309-byte ML-DSA-65) over HSIG_TAG ‖ msg. */
function hybridSign(sid, msg) { const m = cat(HSIG_TAG, msg); return cat(sid.ed.sign(m), MLDSA.sign(m, sid.pqSk)); }
function hybridVerify(pkBlob, msg, sig) {
  try {
    if (!pkBlob || pkBlob.length !== SIGPK_LEN || !sig || sig.length !== HSIG_LEN || !MLDSA) return false;
    const m = cat(HSIG_TAG, msg);
    return edVerify(pkBlob.subarray(0, 32), m, sig.subarray(0, 64)) && MLDSA.verify(sig.subarray(64), m, pkBlob.subarray(32));
  } catch (_) { return false; }
}
/** What an envelope signature covers: sender route key, recipient route key, the exact body JSON, signer key id, acked peer key id. */
const envelopeSigMsg = (S, R, bodyJson, h, k) => cat(ENV_SIG_TAG, S, R, sha256(enc8.encode(bodyJson)), h, k || new Uint8Array(32));
function myContact(sk) { const meta = metaPQOf(sk); return { ...parseContact(meta), mbox: mailboxOf(pubFromPriv(sk)) }; }
/** Seal {k:'msg'|'cheque', ...} for a contact: PQ hybrid packet (sealed sender, padded). */
/** Every envelope is hybrid-signed (Ed25519 + ML-DSA-65). opts.peerSigH = the recipient's key id I have pinned (acknowledges it);
 *  opts.includePk = false omits my 1984-byte public key once the peer has acknowledged it (saves ~2.6 KB per message). */
function sealEnvelope(body, skS, contact, { peerSigH = null, includePk = true } = {}) {
  const sid = sigIdOf(skS), inner = { v: 1, ...body }, json = JSON.stringify(inner);
  const sig = hybridSign(sid, envelopeSigMsg(pubFromPriv(skS), contact.route.x, json, sid.h, peerSigH));
  const seal = (withPk) => encryptPacketPQ(JSON.stringify({ ...inner, a: { h: b64u(sid.h), ...(withPk ? { p: b64u(sid.pk) } : {}), ...(peerSigH ? { k: b64u(peerSigH) } : {}), s: b64u(sig) } }), skS, contact.route).packet;
  let packet = seal(includePk);
  if (includePk && enc8.encode(packet).length > ENVELOPE_MAX_BYTES) packet = seal(false); // long text: drop the key (recipient may have it pinned)
  if (enc8.encode(packet).length > ENVELOPE_MAX_BYTES) throw new Error('message too long');
  return packet;
}
/** Open an envelope with my sk → { body, senderPub, sender, sig } (throws if not for me / tampered).
 *  sig = null (unsigned, legacy) | { ok: true|false|null, h, pk, ackMine } — ok null = signer key unknown (pk omitted and not pinned);
 *  pkOf(hHex) → pinned public key blob (b64u) for a key id, if any. */
function openEnvelope(packet, sk, { pkOf = null } = {}) {
  const r = openAny(packet, sk); const body = JSON.parse(r.text);
  if (!body || body.v !== 1 || (body.k !== 'msg' && body.k !== 'cheque')) throw new Error('envelope');
  let sig = null;
  if (body.a && typeof body.a === 'object') {
    const a = body.a; delete body.a;
    try {
      const h = b64uDec(a.h), k = a.k ? b64uDec(a.k) : null; if (h.length !== 32 || (k && k.length !== 32)) throw new Error('sig');
      const hHex = hexOf(h), pinned = pkOf ? pkOf(hHex) : null, pkB64 = a.p || pinned || null;
      const pk = pkB64 ? b64uDec(pkB64) : null;
      const ok = !pk ? null : (eq(sigPkHash(pk), h) && hybridVerify(pk, envelopeSigMsg(r.senderPub, pubFromPriv(sk), JSON.stringify(body), h, k), b64uDec(a.s)));
      sig = { ok, h: hHex, pk: ok ? b64u(pk) : null, ackMine: !!k && eq(k, sigIdOf(sk).h) };
    } catch (_) { sig = { ok: false, h: null, pk: null, ackMine: false }; }
  }
  return { body, senderPub: r.senderPub, sender: r.sender, sig };
}
/** The sender's claimed contact must belong to the key that actually sealed the packet. */
function verifySender(contact, senderPub) { return eq(contact.route.x, senderPub); }
async function relayJson(path, init) {
  const res = await APP.fetch(APP.relay + path, init); const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `relay HTTP ${res.status}`); return j;
}
const RELAY_MAX_TTL_MS = 14 * 24 * 3600 * 1000;
const CHAT_TTL = { off: 0, '1h': 3600_000, '24h': 86_400_000, '7d': 7 * 86_400_000 };
function clampRelayExp(exp, now = Date.now()) {
  const e = Number(exp);
  if (!Number.isFinite(e) || e <= now) return 0;
  return Math.min(Math.floor(e), now + RELAY_MAX_TTL_MS);
}
function purgeExpiredMsgs(msgs, now = Date.now()) {
  if (!Array.isArray(msgs)) return [];
  return msgs.filter((m) => !(m && m.exp && Number(m.exp) <= now));
}
/** Parse a scanned QR / pasted string: invite or pay link, stealth meta, or Solana address. */
function parseScannedText(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const hashAt = s.indexOf('#');
  const hash = hashAt >= 0 ? s.slice(hashAt) : (/^(pay|c)=/i.test(s) ? '#' + s : '');
  const link = hash ? parseLink(hash) : null;
  if (link) return { kind: link.type, link, text: s };
  if (s.startsWith('valk-stealth-pq:')) return { kind: 'meta', text: s };
  if (typeof isSolAddr === 'function' && isSolAddr(s)) return { kind: 'address', text: s };
  return { kind: 'unknown', text: s };
}
const relayPost = (mbox, packet, exp) => {
  const e = clampRelayExp(exp);
  if (e) return relayJson(`/api/mbox/${mbox}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: packet, exp: e }) });
  return relayJson(`/api/mbox/${mbox}`, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: packet });
};
const relayFetch = (mbox, after = 0) => relayJson(`/api/mbox/${mbox}?after=${after}`);
const dirPut = (meta) => relayJson('/api/dir', { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: meta });
async function dirGet(id) {
  const j = await relayJson(`/api/dir/${id}`); if (contactIdOf(j.meta) !== id) throw new Error('directory entry does not match its id');
  return parseContact(j.meta);
}
/** Send a chat message or a cheque to a contact through the relay. */
async function sendEnvelope(body, sk, contact, exp, sigOpts = {}) { const e = clampRelayExp(exp); const packet = sealEnvelope(e ? { ...body, exp: e } : body, sk, contact, sigOpts); return { ...(await relayPostMulti(contact.mbox, packet, e || undefined)), packet, exp: e || undefined }; }

// ── Open relay network: several ciphertext-only relays (home relay + signed registry + your own) ──
// Senders post the same sealed packet to N relays (rendezvous-ranked per mailbox, home first for backward compatibility);
// recipients poll every known relay (≤ 8), merge, and dedupe by the ciphertext hash. A relay that is down is skipped.
const REGISTRY_PUB = '4b1a45462c38214d1e08528010948645fd1b9c0cd5804b00d64d807d6629ff6f';
const REGISTRY_URLS = ['/relays.json', 'https://valknet-playground.valknet.workers.dev/relays.json'];
const RELAY_POLL_MAX = 8, RELAY_TIMEOUT_MS = 6000;
Object.assign(APP, { homeUrl: '', registry: [], custom: [], fanout: 3, receipts: true, health: {} });
const normRelayUrl = (url) => { const u = new URL(String(url).trim()); if (!/^https?:$/.test(u.protocol)) throw new Error('relay URL must start with https://'); return u.origin; };
const relayKey = (url) => (url || APP.homeUrl || 'home');
const relayBase = (url) => (!url || url === APP.homeUrl ? '' : url);
const relayOrigin = (url) => (relayBase(url) || APP.homeUrl);
async function fetchT(url, init = {}, ms = RELAY_TIMEOUT_MS) {
  const ac = typeof AbortController === 'function' ? new AbortController() : null, t = ac && setTimeout(() => ac.abort(), ms);
  try { return await APP.fetch(url, ac ? { ...init, signal: ac.signal } : init); } finally { if (t) clearTimeout(t); }
}
async function relayJsonAt(url, path, init) {
  const t0 = Date.now(), k = relayKey(url);
  try {
    const res = await fetchT(relayBase(url) + path, init); const j = await res.json().catch(() => ({}));
    if (!res.ok && res.status >= 500) throw new Error(j.error || `relay HTTP ${res.status}`);
    APP.health[k] = { ...(APP.health[k] || {}), ok: true, ms: Date.now() - t0, at: Date.now(), err: '' };
    if (!res.ok) throw Object.assign(new Error(j.error || `relay HTTP ${res.status}`), { status: res.status });
    return j;
  } catch (e) { if (!e.status) APP.health[k] = { ...(APP.health[k] || {}), ok: false, at: Date.now(), err: String(e.message || e).slice(0, 80) }; throw e; }
}
/** All relays this client knows: home first, then registry, then custom (deduped). */
function relayPool() {
  const out = [''], seen = new Set([relayKey('')]);
  for (const r of [...APP.registry, ...APP.custom]) { let u; try { u = normRelayUrl(r.url || r); } catch (_) { continue; } const k = relayKey(relayBase(u)); if (!seen.has(k)) { seen.add(k); out.push(relayBase(u)); } }
  return out;
}
/** Rendezvous ranking: home first, others by SHA-256(mailbox ‖ relay). Deterministic, so every sender ranks a mailbox's relays the same way. */
function pickRelays(mbox, pool = relayPool(), n = APP.fanout) {
  const home = pool.includes('') ? [''] : [];
  const rest = pool.filter((u) => u !== '').map((u) => [hexOf(sha256(enc8.encode(mbox + '|' + relayKey(u)))), u]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]);
  return [...home, ...rest].map((u, i) => ({ url: u, rank: i, primary: i < Math.max(1, n) }));
}
// ── Two-hop routing: entry relay A forwards an X25519/AES-GCM blob to exit relay B (see relay/relay-core.mjs). A learns who you
// are (IP) but not the mailbox; B learns the mailbox but not who you are. Only useful if A and B are run by different people.
const HOP_INFO_C = enc8.encode('valknet/hop/v1'), hopKeyCache = {};
APP.hops = true; APP.lastRoute = null;
async function hopKeyOf(url) {
  const k = relayKey(url), c = hopKeyCache[k]; if (c && Date.now() - c.at < 3600000) return c.pk;
  const j = await relayJsonAt(url, '/api/hop-key'); const pk = b64uDec(String(j.pk || '')); if (pk.length !== 32) throw new Error('bad hop key');
  hopKeyCache[k] = { pk, at: Date.now() }; return pk;
}
function hopEntryFor(exit) {
  const ek = relayKey(exit), c = relayPool().filter((u) => relayKey(u) !== ek && (APP.health[relayKey(u)] || {}).ok !== false);
  return c.length ? c[Math.floor(Math.random() * c.length)] : null;
}
async function hopCall(entry, exit, msg) {
  const pk = await hopKeyOf(exit), esk = rnd(32), eph = pubFromPriv(esk), shared = dh(esk, pk);
  const key = await crypto.subtle.importKey('raw', hkdf(shared, cat(eph, pk), HOP_INFO_C, 32), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  const iv = rnd(12), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc8.encode(JSON.stringify(msg))));
  const r = await relayJsonAt(entry, '/api/hop', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: relayOrigin(exit), eph: b64u(eph), iv: b64u(iv), ct: b64u(ct) }) });
  const out = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64uDec(r.iv) }, key, b64uDec(r.ct))));
  if (out && out.error) throw new Error(out.error);
  APP.lastRoute = { entry: relayKey(entry), exit: relayKey(exit), at: Date.now() };
  return out;
}
/** Run a mailbox op on relay `url` through another relay when hops are on; falls back to a direct call (counted in APP.hopStats). */
APP.hopStats = { hop: 0, direct: 0 };
async function viaHop(url, msg, direct) {
  const entry = APP.hops ? hopEntryFor(url) : null;
  if (entry !== null) { try { const r = await hopCall(entry, url, msg); APP.hopStats.hop++; return r; } catch (_) { /* exit without hop support or entry down → direct */ } }
  APP.hopStats.direct++; return direct();
}
function relayPostAt(url, mbox, packet, exp) {
  const e = clampRelayExp(exp);
  return viaHop(url, { op: 'post', mbox, data: packet, ...(e ? { exp: e } : {}) }, () => relayPostDirect(url, mbox, packet, e));
}
function relayPostDirect(url, mbox, packet, exp) {
  const e = clampRelayExp(exp);
  if (e) return relayJsonAt(url, `/api/mbox/${mbox}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: packet, exp: e }) });
  return relayJsonAt(url, `/api/mbox/${mbox}`, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: packet });
}
/** Post one packet to N relays; on failure fall over to the next-ranked relay. Throws only if no relay accepted it. */
async function relayPostMulti(mbox, packet, exp, n = APP.fanout) {
  const ranked = pickRelays(mbox, relayPool(), n), want = Math.min(Math.max(1, n), ranked.length), delivered = [], failed = [];
  let first = null, i = 0;
  while (delivered.length < want && i < ranked.length) {
    const batch = ranked.slice(i, i + (want - delivered.length)); i += batch.length;
    const res = await Promise.allSettled(batch.map((r) => relayPostAt(r.url, mbox, packet, exp)));
    res.forEach((r, j) => { if (r.status === 'fulfilled') { delivered.push(relayKey(batch[j].url)); first ||= r.value; } else failed.push({ relay: relayKey(batch[j].url), error: String(r.reason && r.reason.message || r.reason) }); });
  }
  if (!delivered.length) throw new Error('no relay accepted the message' + (failed[0] ? ': ' + failed[0].error : ''));
  return { ...first, delivered, failed };
}
const packetHash = (data) => hexOf(sha256(enc8.encode(String(data))));
/** Poll every known relay (≤ 8). Returns merged items (deduped by ciphertext hash, oldest first) and updated per-relay cursors. */
async function relayFetchMulti(mbox, cursors = {}) {
  const pool = relayPool().slice(0, RELAY_POLL_MAX), next = { ...cursors }, byHash = new Map(), errors = [];
  await Promise.all(pool.map(async (url) => {
    const k = relayKey(url);
    try {
      for (let guard = 0; guard < 10; guard++) {
        const after = next[k] || 0, r = await viaHop(url, { op: 'list', mbox, after }, () => relayJsonAt(url, `/api/mbox/${mbox}?after=${after}`));
        if ((next[k] || 0) > (r.last || 0)) next[k] = 0; // relay was reset → start over (dedupe protects us)
        for (const it of r.items || []) { const h = it.h || packetHash(it.data); const prev = byHash.get(h); const one = { ...it, h, relay: k, relays: prev ? [...prev.relays, { relay: k, seq: it.seq }] : [{ relay: k, seq: it.seq }] }; byHash.set(h, prev ? { ...prev, relays: one.relays } : one); next[k] = Math.max(next[k] || 0, it.seq); }
        if ((r.items || []).length < 100) break;
      }
    } catch (e) { errors.push({ relay: k, error: String(e.message || e) }); }
  }));
  if (errors.length === pool.length) throw new Error('all relays unreachable');
  return { items: [...byHash.values()].sort((a, b) => a.ts - b.ts), cursors: next, errors, polled: pool.map(relayKey) };
}
/** Per-epoch receipt key, derived from the identity secret (unlinkable to the wallet; one key per day). */
function receiptKey(sk, epoch) { const e = new Uint8Array(4); new DataView(e.buffer).setUint32(0, epoch); return edKeypair(sha256(cat(enc8.encode('valknet/receipt/v1'), Uint8Array.from(sk), e))); }
const EPOCH_MS = 24 * 3600 * 1000, epochOf = (t = Date.now()) => Math.floor(t / EPOCH_MS);
const receiptMessage = (relay, epoch, h) => `valknet-receipt/v1|${relay}|${epoch}|${h}`;
/** A signed delivery receipt: "relay R served me ciphertext h in epoch e". */
function makeReceipt(sk, relay, mbox, seq, h, epoch = epochOf()) {
  const kp = receiptKey(sk, epoch);
  return { v: 1, relay, epoch, mbox, seq, h, pk: hexOf(kp.publicKey), sig: hexOf(kp.sign(enc8.encode(receiptMessage(relay, epoch, h)))) };
}
const verifyReceipt = (r) => !!r && /^[0-9a-f]{64}$/.test(r.pk || '') && /^[0-9a-f]{128}$/.test(r.sig || '') && edVerify(unhex(r.pk), enc8.encode(receiptMessage(r.relay, r.epoch, r.h)), unhex(r.sig));
const unhex = (h) => Uint8Array.from(String(h).match(/../g) || [], (x) => parseInt(x, 16));
/** Send receipts for items I opened, grouped by the relay(s) that served them. Best-effort; relays without receipts support are skipped. */
async function sendReceipts(sk, mbox, items) {
  if (!APP.receipts || !items.length) return { sent: 0 };
  const by = new Map(), epoch = epochOf();
  for (const it of items) for (const r of it.relays || [{ relay: it.relay, seq: it.seq }]) { const url = r.relay === relayKey('') ? '' : r.relay; if (!by.has(url)) by.set(url, []); by.get(url).push(makeReceipt(sk, relayOrigin(url), mbox, r.seq, it.h, epoch)); }
  let sent = 0;
  await Promise.all([...by].map(async ([url, list]) => { for (let i = 0; i < list.length; i += 100) { try { const j = await relayJsonAt(url, '/api/receipt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ receipts: list.slice(i, i + 100) }) }); sent += j.accepted || 0; } catch (_) {} } }));
  return { sent };
}
/** Signed relay registry: {v:1, payload:"<json>", sig, pub}. The payload lists relays; the signature must verify against REGISTRY_PUB. */
// Hybrid registry signature: Ed25519 (REGISTRY_PUB) AND ML-DSA-65 (key pinned by SHA-256 = REGISTRY_PQ_HASH) must both verify.
const REGISTRY_PQ_HASH = 'd7908abf409717a544b1fb38cd7ed3285e3ff196b729b51999d8d29fc7ee6e6f', REG_PQ_TAG = enc8.encode('valknet/registry/v2/ml-dsa-65');
const b64stdDec = (s) => Uint8Array.from(atob(String(s)), (c) => c.charCodeAt(0));
function verifyRegistry(doc, pub = REGISTRY_PUB, pqHash = pub === REGISTRY_PUB ? REGISTRY_PQ_HASH : null) {
  if (!doc || typeof doc.payload !== 'string' || !/^[0-9a-f]{128}$/.test(doc.sig || '') || !/^[0-9a-f]{64}$/.test(pub || '')) throw new Error('registry: malformed');
  if (!edVerify(unhex(pub), enc8.encode(doc.payload), unhex(doc.sig))) throw new Error('registry: bad signature');
  if (pqHash) {
    let pk, sig; try { pk = b64stdDec(doc.pqpub); sig = b64stdDec(doc.pqsig); } catch (_) { throw new Error('registry: missing ML-DSA signature'); }
    if (hexOf(sha256(pk)) !== pqHash) throw new Error('registry: ML-DSA key mismatch');
    let ok = false; try { ok = !!MLDSA && MLDSA.verify(sig, cat(REG_PQ_TAG, enc8.encode(doc.payload)), pk); } catch (_) {}
    if (!ok) throw new Error('registry: bad ML-DSA signature');
  }
  const j = JSON.parse(doc.payload); if (j.network !== 'solana-devnet' || !Array.isArray(j.relays)) throw new Error('registry: wrong network');
  return { ...j, relays: j.relays.filter((r) => { try { normRelayUrl(r.url); return true; } catch (_) { return false; } }).slice(0, 32) };
}
async function loadRegistry(urls = REGISTRY_URLS) {
  let best = null;
  for (const url of urls) { try { const res = await fetchT(url, {}, 5000); if (!res.ok) continue; const reg = verifyRegistry(await res.json()); if (!best || (reg.seq || 0) > (best.seq || 0)) best = reg; } catch (_) {} }
  if (best) APP.registry = best.relays; return best;
}
/** Health check: /api/health + /api/info (latency, version, reward address). */
async function relayCheck(url) {
  const base = relayBase(url), k = relayKey(base), t0 = Date.now();
  try {
    const h = await relayJsonAt(base, '/api/health'); if (h.service !== 'valknet-relay') throw new Error('not a ValkNet relay');
    let info = {}; try { info = await relayJsonAt(base, '/api/info'); } catch (_) {}
    APP.health[k] = { ok: true, ms: Date.now() - t0, at: Date.now(), err: '', version: h.version || 'legacy', name: info.name || '', reward: info.reward || '', receipts: !!h.receipts };
  } catch (e) { APP.health[k] = { ...(APP.health[k] || {}), ok: false, at: Date.now(), err: String(e.message || e).slice(0, 80) }; }
  return APP.health[k];
}
/** Directory entries are public contact cards: publish to every relay, read from the first that has it. */
async function dirPutAll(meta) { const r = await Promise.allSettled(relayPool().slice(0, RELAY_POLL_MAX).map((u) => relayJsonAt(u, '/api/dir', { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: meta }))); const ok = r.find((x) => x.status === 'fulfilled'); if (!ok) throw new Error('directory unreachable'); return ok.value; }
async function dirGetAny(id) {
  let last; for (const u of relayPool().slice(0, RELAY_POLL_MAX)) { try { const j = await relayJsonAt(u, `/api/dir/${id}`); if (contactIdOf(j.meta) !== id) throw new Error('directory entry does not match its id'); return parseContact(j.meta); } catch (e) { last = e; } }
  throw last || new Error('not found');
}

/** Test VALK faucet (devnet): the relay co-signs a token transfer; the app rebuilds the exact message itself, so the user only ever signs
 *  "create my token account + receive VALK" (fee and ATA rent are paid by the user's devnet SOL). */
async function requestFaucet(kp) {
  const info = await relayJson('/api/faucet');
  const [mine0, pool] = await Promise.all([getBalances(kp.address, VALK_MINT), getBalances(info.address, VALK_MINT)]);
  if (pool.valk < BigInt(info.amount)) throw new Error('The test VALK faucet is empty right now — try again later.');
  if (mine0.lamports < 2500000n) throw new Error('Your wallet needs ~0.0025 devnet SOL for the fee and token account. Get devnet SOL first.');
  const { value } = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]);
  const j = await relayJson('/api/faucet', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: kp.address, blockhash: value.blockhash }) });
  if (j.faucet !== info.address || j.blockhash !== value.blockhash) throw new Error('unexpected faucet response');
  const amount = BigInt(j.amount); if (amount <= 0n || amount > 10000000000000n || !isSolAddr(j.faucet)) throw new Error('unexpected faucet response');
  const mine = ataOf(kp.address, VALK_MINT);
  const ixs = [IX.createAtaIdempotent(kp.address, mine, kp.address, VALK_MINT), IX.transferChecked(ataOf(j.faucet, VALK_MINT), VALK_MINT, mine, j.faucet, amount, VALK_DECIMALS)];
  const { message, signerKeys } = compileMessage(kp.address, ixs, j.blockhash);
  if (signerKeys.length !== 2 || signerKeys[0] !== kp.address || signerKeys[1] !== j.faucet) throw new Error('unexpected faucet signers');
  const mySig = kp.sign(message), raw = cat(cu16(2), mySig, b58dec(j.signature), message), signature = b58enc(mySig);
  await rpc('sendTransaction', [b64std(raw), { encoding: 'base64', preflightCommitment: 'confirmed' }]);
  await confirmSig(signature);
  return { signature, amount };
}

// ── Fee-sponsored faucet: the faucet is the fee payer, creates the user's token account and drips a little SOL, so a wallet with 0 SOL can start ──
const FAUCET_DRIP = 6000000n, FAUCET_MIN_SOL = 9000000n;
function sponsoredFaucetIxs(user, faucetAddr, amount, drip = FAUCET_DRIP, valkOwner = user) {
  const mine = ataOf(valkOwner, VALK_MINT); // valkOwner = the user's vault PDA: test VALK lands straight in the vault
  return [IX.createAtaIdempotent(faucetAddr, mine, valkOwner, VALK_MINT),
    IX.transferChecked(ataOf(faucetAddr, VALK_MINT), VALK_MINT, mine, faucetAddr, BigInt(amount), VALK_DECIMALS),
    IX.systemTransfer(faucetAddr, user, BigInt(drip))];
}
const codeErr = (code, msg) => Object.assign(new Error(msg), { code });
/** The user signs nothing and needs no SOL. The app rebuilds the exact message itself and only attaches the faucet's signature. */
async function requestSponsored(kp, vault = null) {
  const info = await relayJson('/api/faucet');
  const [pool, mine0] = await Promise.all([getBalances(info.address, VALK_MINT), getBalances(kp.address, VALK_MINT)]);
  if (pool.valk < BigInt(info.amount)) throw codeErr('EMPTY', 'The test-token tap is empty right now. Please try again later.');
  if (pool.lamports < FAUCET_MIN_SOL) throw codeErr('SPONSOR_OUT', 'Free fee sponsoring is used up for now.');
  const amount = BigInt(info.amount), drip = BigInt(info.drip || FAUCET_DRIP);
  if (amount <= 0n || amount > 10000000000000n || drip > 20000000n || !isSolAddr(info.address)) throw new Error('unexpected faucet response');
  const { value } = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]);
  const j = await relayJson('/api/faucet', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: kp.address, blockhash: value.blockhash, mode: 'sponsored', ...(vault ? { vault } : {}) }) });
  if (j.faucet !== info.address || j.blockhash !== value.blockhash) throw new Error('unexpected faucet response');
  const { message, signerKeys } = compileMessage(info.address, sponsoredFaucetIxs(kp.address, info.address, amount, drip, vault || kp.address), value.blockhash);
  if (signerKeys.length !== 1 || signerKeys[0] !== info.address) throw new Error('unexpected faucet signers');
  const sigBytes = b58dec(j.signature), raw = cat(cu16(1), sigBytes, message), signature = b58enc(sigBytes);
  await rpc('sendTransaction', [b64std(raw), { encoding: 'base64', preflightCommitment: 'confirmed' }]);
  await confirmSig(signature);
  return { signature, amount, drip, sponsored: true, balanceBefore: mine0 };
}

// ── Swap to VALK + pay network fees in VALK (devnet demo; mainnet = config change) ──
// Everything about the swap lives in SWAP_CONFIG. `active` picks the network: 'devnet' settles with a treasury + test tokens (no value),
// 'mainnet' would route through the Jupiter aggregator (quote + swap) against a real VALK/USDC or VALK/SOL pool. XRP has no native Solana token → not offered.
const SWAP_CONFIG = {
  active: 'devnet',
  label: 'Test network, demo rate, not real money · Тестовая сеть, демо-курс, не настоящие деньги',
  limits: { maxOutValk: 1000, perAddressSwapsDay: 5, perAddressValkDay: 2000, dailyValkBudget: 20000, claimsDay: 60, claimPerAddressDay: 1, ipOpsDay: 20 },
  // Fee payer in VALK: the relay pays SOL; the user pays this much VALK (base units, 9 dec) to the treasury inside the same transaction.
  fee: { valk: 50000000n, valkWithNewAccount: 250000000n, maxTransfers: 2, perAddressDay: 20, dailyTotal: 300, dailyNewAccounts: 40, maxMessageBytes: 1232 },
  networks: {
    devnet: {
      provider: 'treasury', cluster: 'devnet', valkMint: VALK_MINT,
      // `rate` = VALK per 1 whole token — arbitrary round demo numbers, NOT market prices. `claim` = free test tokens per address per day (omitted for native SOL; get it from a public devnet faucet).
      tokens: {
        SOL: { native: true, decimals: 9, name: 'Devnet SOL', rate: 500n },
        tUSDT: { mint: '88kiNoZ6Radn1Txw9ovvwywExRGcjfQ25CYHdunr96Bf', decimals: 6, name: 'Test USDT', rate: 10n, claim: '100' },
        tBTC: { mint: '5FKfuhhikqi8ZzsJQ3QJZptRen3GLCL34ihbWsGsWG9k', decimals: 8, name: 'Test BTC', rate: 2000n, claim: '0.1' },
        tETH: { mint: '5B2NtcpUGKadQcepkB5XEWJ3sQL9ycZmbzoHZbwo2Ggu', decimals: 8, name: 'Test ETH', rate: 200n, claim: '1' },
        tXRP: { mint: 'J3Wj2eYfhab9amsqDdQvKko32hjTa4AT6gRu5Y1kqMqP', decimals: 6, name: 'Test XRP', rate: 5n, claim: '100' },
      },
    },
    mainnet: {
      provider: 'jupiter', cluster: 'mainnet-beta', valkMint: '', // set when VALK exists on mainnet
      jupiter: { api: 'https://lite-api.jup.ag/swap/v1', slippageBps: 50 }, rpc: 'https://api.mainnet-beta.solana.com',
      // Reference mainnet mints (verify before shipping). Real tokens only; no XRP.
      tokens: {
        SOL: { mint: 'So11111111111111111111111111111111111111112', decimals: 9, name: 'SOL', native: true },
        USDC: { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6, name: 'USDC' },
        USDT: { mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6, name: 'USDT' },
        wBTC: { mint: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh', decimals: 8, name: 'Wrapped BTC (Wormhole)' },
        wETH: { mint: '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs', decimals: 8, name: 'Wrapped ETH (Wormhole)' },
      },
    },
  },
};
const swapNet = () => SWAP_CONFIG.networks[SWAP_CONFIG.active];
const swapTokenOf = (sym) => { const t = Object.prototype.hasOwnProperty.call(swapNet().tokens, sym) ? swapNet().tokens[sym] : null; if (!t) throw new Error('unknown token ' + sym); return t; };
/** VALK out (base units, 9 dec) for `amountIn` base units of a demo-rate test token. Rounds down; refuses dust and oversized swaps. */
function swapQuote(sym, amountIn) {
  const t = swapTokenOf(sym); if (swapNet().provider !== 'treasury') throw new Error('demo quote is devnet-only');
  const a = BigInt(amountIn); if (a <= 0n) throw new Error('amount must be positive');
  const out = a * t.rate * 10n ** BigInt(VALK_DECIMALS) / 10n ** BigInt(t.decimals);
  if (out <= 0n) throw new Error('amount too small');
  if (out > BigInt(SWAP_CONFIG.limits.maxOutValk) * 10n ** 9n) throw new Error(`swap too large (max ${SWAP_CONFIG.limits.maxOutValk} VALK per swap)`);
  return { out, rate: t.rate, decimals: t.decimals };
}
const claimBase = (sym) => { const t = swapTokenOf(sym); if (t.native || !t.claim) throw new Error(sym + ' is not claimable here — get devnet SOL from a public faucet'); return BigInt(toBase(t.claim, t.decimals)); };
/** Strict parse of a /api/swap request body (also used by the Worker). */
function parseSwapRequest(b) {
  b = b || {}; const action = b.action;
  if (action !== 'claim' && action !== 'swap') throw new Error('unknown action');
  if (!isSolAddr(String(b.address || ''))) throw new Error('invalid Solana address');
  if (!isSolAddr(String(b.blockhash || ''))) throw new Error('invalid blockhash');
  const t = swapTokenOf(String(b.symbol));
  if (action === 'claim' && (t.native || !t.claim)) throw new Error(b.symbol + ' is not claimable here — get devnet SOL from a public faucet');
  const r = { action, address: b.address, symbol: b.symbol, blockhash: b.blockhash };
  if (b.dest != null) { if (action !== 'swap' || !isSolAddr(String(b.dest))) throw new Error('invalid destination'); r.dest = b.dest; } // VALK owner (the user's vault PDA)
  if (action === 'swap') { if (!/^\d{1,20}$/.test(String(b.amount))) throw new Error('invalid amount'); r.amountIn = BigInt(b.amount); r.out = swapQuote(b.symbol, r.amountIn).out; }
  return r;
}
const faucetValkAta = (faucet) => ataOf(faucet, VALK_MINT);
function claimIxs(user, faucet, sym) {
  const t = swapTokenOf(sym), mine = ataOf(user, t.mint);
  return [IX.createAtaIdempotent(faucet, mine, user, t.mint), IX.transferChecked(ataOf(faucet, t.mint), t.mint, mine, faucet, claimBase(sym), t.decimals)];
}
/** Atomic devnet swap: user sends the asset to the treasury (user signs), treasury sends VALK back (faucet signs). Fee payer = faucet.
 *  Native SOL is a System transfer to the treasury address (no wrap). Test tokens are Token-2022 transferChecked. */
function swapIxs(user, faucet, sym, amountIn, dest = user) {
  const t = swapTokenOf(sym), { out } = swapQuote(sym, amountIn), mine = ataOf(dest, VALK_MINT);
  const pay = t.native ? IX.systemTransfer(user, faucet, BigInt(amountIn))
    : IX.transferChecked(ataOf(user, t.mint), t.mint, ataOf(faucet, t.mint), user, BigInt(amountIn), t.decimals);
  return [IX.createAtaIdempotent(faucet, mine, dest, VALK_MINT), pay,
    IX.transferChecked(ataOf(faucet, VALK_MINT), VALK_MINT, mine, faucet, out, VALK_DECIMALS)];
}
const swapRequestMessage = (r, faucet) => compileMessage(faucet, r.action === 'claim' ? claimIxs(r.address, faucet, r.symbol) : swapIxs(r.address, faucet, r.symbol, r.amountIn, r.dest || r.address), r.blockhash);

// ── Pay network fees in VALK: the relay is fee payer, the user's own transfers + a VALK fee to the treasury ride in one transaction ──
function decodeLegacyMessage(msg) {
  let p = 0; const need = (n) => { if (p + n > msg.length) throw new Error('truncated message'); };
  const sv = () => { let n = 0, s = 0; for (;;) { need(1); const b = msg[p++]; n |= (b & 0x7f) << s; if (!(b & 0x80)) return n; s += 7; if (s > 14) throw new Error('bad length'); } };
  need(3); if (msg[0] & 0x80) throw new Error('versioned transactions are not accepted'); const h = { sigs: msg[0], roSigned: msg[1], roUnsigned: msg[2] }; p = 3;
  const nk = sv(); if (nk > 32) throw new Error('too many accounts'); const keys = []; for (let i = 0; i < nk; i++) { need(32); keys.push(b58enc(msg.subarray(p, p + 32))); p += 32; }
  need(32); const blockhash = b58enc(msg.subarray(p, p + 32)); p += 32; const ni = sv(); if (ni > 8) throw new Error('too many instructions'); const ixs = [];
  for (let i = 0; i < ni; i++) { need(1); const pi = msg[p++], na = sv(); need(na); const acc = Array.from(msg.subarray(p, p + na)); p += na; const dl = sv(); need(dl); const data = msg.slice(p, p + dl); p += dl; ixs.push({ pi, acc, data }); }
  if (p !== msg.length) throw new Error('trailing bytes'); return { h, keys, blockhash, ixs };
}
/** Server-side gate for the VALK fee-payer relay. The faucet signs only if the message is: fee payer = faucet, one extra signer (the user), only VALK
 *  transferChecked from the user's own token account (authority = user) + at most one create-ATA paid by the faucet, and one transfer of ≥ the fee to the treasury.
 *  The faucet's own key can never be a source, authority, or recipient-owner of a transfer, so the fee payer cannot be drained beyond network fees. */
function verifyFeePayerMessage(msg, faucet) {
  const F = SWAP_CONFIG.fee; if (msg.length > F.maxMessageBytes) throw new Error('message too large');
  const d = decodeLegacyMessage(msg), K = d.keys, treasury = faucetValkAta(faucet);
  if (d.h.sigs !== 2 || K[0] !== faucet || K.length < 4) throw new Error('fee payer must be the relay and there must be exactly one user signer');
  const user = K[1]; if (user === faucet || !isSolAddr(user)) throw new Error('bad user signer');
  if (K.filter((k) => k === faucet).length !== 1 || new Set(K).size !== K.length) throw new Error('duplicate accounts');
  const userAta = ataOf(user, VALK_MINT);
  let transfers = 0, creates = 0, fee = 0n; const dsts = [];
  for (const ix of d.ixs) {
    const prog = K[ix.pi], a = ix.acc.map((i) => { if (i >= K.length) throw new Error('bad account index'); return K[i]; });
    if (prog === TOKEN22 && ix.data.length === 10 && ix.data[0] === 12) {
      if (a.length !== 4 || a[1] !== VALK_MINT || a[0] !== userAta || a[3] !== user || ix.data[9] !== VALK_DECIMALS) throw new Error('only VALK transfers from your own account are allowed');
      if (a[2] === userAta) throw new Error('transfer to self');
      const amt = new DataView(ix.data.buffer, ix.data.byteOffset + 1, 8).getBigUint64(0, true); if (amt <= 0n) throw new Error('zero transfer');
      transfers++; if (a[2] === treasury) fee += amt; else dsts.push(a[2]);
    } else if (prog === ATA_PROGRAM && ix.data.length === 1 && ix.data[0] === 1) {
      if (a.length !== 6 || a[0] !== faucet || a[3] !== VALK_MINT || a[5] !== TOKEN22 || a[4] !== SYSTEM_PROGRAM || a[1] !== ataOf(a[2], VALK_MINT) || a[2] === faucet) throw new Error('only one VALK token-account creation is allowed');
      creates++;
    } else throw new Error('instruction not allowed');
  }
  if (transfers < 2 || transfers > F.maxTransfers + 1 || creates > 1) throw new Error('unexpected instruction set');
  const need = creates ? F.valkWithNewAccount : F.valk; if (fee < need) throw new Error(`fee too low (need ${fromBase(need)} VALK)`);
  if (dsts.length < 1) throw new Error('no payment instruction');
  for (let i = 0; i < K.length; i++) if (K[i] === faucet && i !== 0) throw new Error('relay key reused');
  return { user, fee, creates, transfers };
}
/** User-side: build a regular VALK transfer paid for in VALK. Returns the message the relay is asked to co-sign. */
function feePayerPayIxs(user, faucet, to, amountBase, dstExists) {
  const F = SWAP_CONFIG.fee, dst = ataOf(to, VALK_MINT), mine = ataOf(user, VALK_MINT), ixs = [];
  if (!dstExists) ixs.push(IX.createAtaIdempotent(faucet, dst, to, VALK_MINT));
  ixs.push(IX.transferChecked(mine, VALK_MINT, dst, user, BigInt(amountBase), VALK_DECIMALS));
  ixs.push(IX.transferChecked(mine, VALK_MINT, faucetValkAta(faucet), user, dstExists ? F.valk : F.valkWithNewAccount, VALK_DECIMALS));
  return ixs;
}
async function accountExists(address) { const r = await rpc('getAccountInfo', [address, { encoding: 'base64', commitment: 'confirmed' }]); return !!(r && r.value); }
/** Send VALK paying the network fee in VALK (user needs 0 SOL). */
async function sendValkFeeInValk(kp, to, amountBase) {
  if (!isSolAddr(to)) throw new Error('address');
  const info = await relayJson('/api/feepay'); if (!isSolAddr(info.address)) throw new Error('unexpected relay response');
  const [exists, mine, pool] = await Promise.all([accountExists(ataOf(to, VALK_MINT)), getBalances(kp.address, VALK_MINT), getBalances(info.address, VALK_MINT)]);
  if (pool.lamports < FAUCET_MIN_SOL) throw codeErr('SPONSOR_OUT', 'The fee relay has no SOL left for now. Try again later.');
  const fee = exists ? SWAP_CONFIG.fee.valk : SWAP_CONFIG.fee.valkWithNewAccount;
  if (mine.valk < BigInt(amountBase) + fee) throw new Error(`Not enough VALK: you need the amount plus a ${fromBase(fee)} VALK network fee.`);
  const { value } = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]);
  const { message, signerKeys } = compileMessage(info.address, feePayerPayIxs(kp.address, info.address, to, amountBase, exists), value.blockhash);
  if (signerKeys.length !== 2 || signerKeys[0] !== info.address || signerKeys[1] !== kp.address) throw new Error('unexpected signers');
  const j = await relayJson('/api/feepay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: b64std(message) }) });
  const mySig = kp.sign(message), raw = cat(cu16(2), b58dec(j.signature), mySig, message);
  await rpc('sendTransaction', [b64std(raw), { encoding: 'base64', preflightCommitment: 'confirmed' }]);
  const signature = j.signature; await confirmSig(signature); return { signature, fee }; // a tx id is its first signature = the fee payer's (relay's)
}

// ── Swap client: provider chosen by SWAP_CONFIG (devnet treasury demo | Jupiter on mainnet) ──
async function swapInfo() { return relayJson('/api/swap'); }
async function swapRequest(kp, action, symbol, amountIn, dest = null) {
  const info = await swapInfo(); if (!isSolAddr(info.address)) throw new Error('unexpected swap response');
  const t = swapTokenOf(symbol); if (action === 'claim' && (t.native || !t.claim)) throw new Error(symbol + ' is not claimable here — get devnet SOL from a public faucet');
  const fetches = [getBalances(info.address, VALK_MINT), getBalances(kp.address, t.native ? undefined : t.mint)];
  if (!t.native && action === 'claim') fetches.push(getBalances(info.address, t.mint));
  const [pool, mine, srcPool] = await Promise.all(fetches);
  if (pool.lamports < FAUCET_MIN_SOL) throw codeErr('SPONSOR_OUT', 'Free fee sponsoring is used up for now. Try again later.');
  const need = action === 'claim' ? claimBase(symbol) : swapQuote(symbol, amountIn).out;
  if (action === 'claim' && srcPool.valk < need) throw codeErr('EMPTY', 'The test-token tap is empty right now. Please try again later.');
  if (action === 'swap') {
    if (pool.valk < need) throw codeErr('EMPTY', 'The VALK pool is empty right now. Please try again later.');
    const have = t.native ? mine.lamports : mine.valk;
    if (have < BigInt(amountIn)) throw new Error(t.native ? 'You don’t have enough SOL. Get practice SOL at faucet.solana.com (devnet), then try again.' : `You don’t have enough ${symbol}. Get free ${symbol} first.`);
  }
  const { value } = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]);
  const req = { action, address: kp.address, symbol, blockhash: value.blockhash, ...(action === 'swap' ? { amount: String(amountIn), ...(dest ? { dest } : {}) } : {}) };
  const j = await relayJson('/api/swap', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(req) });
  if (j.faucet !== info.address || j.blockhash !== value.blockhash) throw new Error('unexpected swap response');
  const { message, signerKeys } = swapRequestMessage({ ...req, ...(action === 'swap' ? { amountIn: BigInt(amountIn) } : {}) }, info.address);
  const fsig = b58dec(j.signature);
  let raw, signature;
  if (action === 'claim') { if (signerKeys.length !== 1) throw new Error('unexpected signers'); raw = cat(cu16(1), fsig, message); signature = b58enc(fsig); }
  else { if (signerKeys.length !== 2 || signerKeys[0] !== info.address || signerKeys[1] !== kp.address) throw new Error('unexpected signers'); const ms = kp.sign(message); raw = cat(cu16(2), fsig, ms, message); signature = b58enc(fsig); }
  await rpc('sendTransaction', [b64std(raw), { encoding: 'base64', preflightCommitment: 'confirmed' }]);
  await confirmSig(signature); return { signature, amount: need };
}
const requestTestToken = (kp, symbol) => swapRequest(kp, 'claim', symbol);
/** Sign a serialized Solana transaction (legacy or v0) returned by an aggregator such as Jupiter: puts our signature in our slot. */
function signSerializedTx(b64, kp) {
  const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); let p = 0; const sv = () => { let n = 0, s = 0; for (;;) { const b = raw[p++]; n |= (b & 0x7f) << s; if (!(b & 0x80)) return n; s += 7; } };
  const ns = sv(), sigAt = p; p += 64 * ns; const msg = raw.slice(p); let q = msg[0] & 0x80 ? 1 : 0; const req = msg[q]; q += 3; let n = 0, s = 0; for (;;) { const b = msg[q++]; n |= (b & 0x7f) << s; if (!(b & 0x80)) break; s += 7; }
  let idx = -1; for (let i = 0; i < Math.min(req, n); i++) if (b58enc(msg.subarray(q + 32 * i, q + 32 * i + 32)) === kp.address) idx = i;
  if (idx < 0 || ns !== req) throw new Error('transaction does not need our signature');
  const out = raw.slice(); out.set(kp.sign(msg), sigAt + 64 * idx); return out;
}
/** Mainnet path: Jupiter quote → swap transaction → user signs → send. Disabled until SWAP_CONFIG.active = 'mainnet' and networks.mainnet.valkMint is set. */
async function jupiterSwap(kp, symbol, amountIn) {
  const net = swapNet(); if (net.provider !== 'jupiter' || !net.valkMint) throw new Error('Mainnet swaps are not enabled yet (devnet demo only).');
  const t = swapTokenOf(symbol), J = net.jupiter, get = async (u, init) => { const r = await APP.fetch(u, init); if (!r.ok) throw new Error('Jupiter HTTP ' + r.status); return r.json(); };
  const quote = await get(`${J.api}/quote?inputMint=${t.mint}&outputMint=${net.valkMint}&amount=${BigInt(amountIn)}&slippageBps=${J.slippageBps}`);
  const sw = await get(`${J.api}/swap`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ quoteResponse: quote, userPublicKey: kp.address, wrapAndUnwrapSol: true }) });
  const raw = signSerializedTx(sw.swapTransaction, kp);
  const sig = await APP.fetch(net.rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'sendTransaction', params: [b64std(raw), { encoding: 'base64', skipPreflight: false }] }) }).then((r) => r.json());
  if (sig.error) throw new Error(sig.error.message); return { signature: sig.result, amount: BigInt(quote.outAmount) };
}
/** One entry point for the UI: devnet demo treasury today, Jupiter on mainnet later. */
function swapToValk(kp, symbol, amountIn, dest = null) { return swapNet().provider === 'jupiter' ? jupiterSwap(kp, symbol, amountIn) : swapRequest(kp, 'swap', symbol, amountIn, dest); }

// ── Share links: #c=<contact id>&n=<name> (invite), #pay=<contact id>&a=<amount>&m=<memo>&n=<name> (payment request) ──
const cleanText = (x, n) => String(x || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
function parseLink(hash) {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, '')), pay = p.get('pay'), id = (pay || p.get('c') || '').toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(id)) return null;
  const out = { type: pay ? 'pay' : 'invite', id, name: cleanText(p.get('n'), 24) };
  if (pay) { out.memo = cleanText(p.get('m'), 90); const a = p.get('a'); if (a) { try { const b = toBase(a); if (BigInt(b) > 0n) { out.amount = a.trim(); out.base = b; } } catch (_) {} } }
  return out;
}
function makeLink(origin, { type = 'invite', id, name = '', amount = '', memo = '' }) {
  const q = new URLSearchParams(); q.set(type === 'pay' ? 'pay' : 'c', id);
  if (type === 'pay') { if (amount) q.set('a', String(amount).trim()); if (memo) q.set('m', cleanText(memo, 90)); }
  if (name) q.set('n', cleanText(name, 24));
  return origin.replace(/\/$/, '') + '/#' + q.toString();
}

if (typeof globalThis !== 'undefined') globalThis.VALK = {
  APP, ALPHABET, encodeWithChecksum, decodeWithChecksum, sha256, sha512, hkdf, pubFromPriv, addrOf, secretOf, secretFrom, fingerprint, rnd, cat, eq, hexOf,
  FUTHARK24, RUNE_FP_TAG, RUNE_FP_SELF_TAG, RUNE_FP_LEN, encodeFuthark24, formatRuneFp, parseRuneFp, partyKeyBlob, runeFingerprint, selfRuneFingerprint,
  MLKEM, pqIdOf, pqAddrOf, parsePQAddr, encryptPacketPQ, openAny, encryptPacket, metaOf, metaPQOf, parseMetaPQ, stealthCreate, stealthCreatePQ, stealthDerive, stealthDerivePQ,
  buildNote, parseNote, toBase, fromBase, b58enc, b58dec, isSolAddr, edKeypair, parseSolanaSecret, isOnCurve, findPDA, ataOf, IX, compileMessage, signTx, b64std,
  rpc, getBalances, confirmSig, sendIxs, airdrop, sendSol, sendValkPublic, stealthFundIxs, stealthSend, stealthOpenNote, stealthClaim, explorerTx, explorerAddr,
  requestFaucet, requestSponsored, sponsoredFaucetIxs, FAUCET_DRIP, FAUCET_MIN_SOL, parseLink, makeLink, parseScannedText, mailboxOf, contactIdOf, parseContact, myContact, sealEnvelope, openEnvelope, verifySender, relayPost, relayFetch, dirPut, dirGet, sendEnvelope,
  clampRelayExp, purgeExpiredMsgs, CHAT_TTL, RELAY_MAX_TTL_MS, edVerify, edDecode, REGISTRY_PUB, REGISTRY_URLS, normRelayUrl, relayKey, relayPool, pickRelays, relayPostAt, relayPostDirect, relayPostMulti, relayFetchMulti, packetHash, hopCall, hopKeyOf, hopEntryFor,
  SWAP_CONFIG, swapNet, swapTokenOf, swapQuote, claimBase, parseSwapRequest, swapRequestMessage, claimIxs, swapIxs, faucetValkAta, decodeLegacyMessage, verifyFeePayerMessage, feePayerPayIxs, sendValkFeeInValk, swapInfo, requestTestToken, swapToValk, signSerializedTx, accountExists,
  vaultExec, vaultRun, vaultFindPositionHint, ixToJson, ixFromJson, winterWithdrawIx, winterCloseIx, mainVaultOf, ensureMainVault, mainVaultBalances, vaultRent, migrateToVault, topUpFeeKey, vaultPay, appSend, vaultWarm, lockKeyFrom, sealJson, openJson, isLockBlob, lockWithPassword, unlockWithPassword, LOCK_ITER, vaultWithdrawExternal, VAULT_RENT, FEE_TARGET, FEE_LOW,
  WINTER_PROGRAM, VAULT_GAS_LAMPORTS, VAULT_GAS_SELF, wotsChain, WOTS_N, WOTS_SIG_LEN, wotsKey, wotsSign, wotsRecover, wotsVerify, wotsMerklize, wotsSteps, vaultOf, vaultKeyAt, vaultPda, vaultInitIx, vaultAdvanceIx, vaultTokenTransfer, vaultCloseToken, vaultAccount, vaultTokenBalance, vaultFindPosition, stealthSendVault, vaultClaim, vaultStatus,
  MLDSA, REGISTRY_PQ_HASH, sigIdOf, sigPkHash, hybridSign, hybridVerify, envelopeSigMsg, SIGPK_LEN, HSIG_LEN, b64u, b64uDec, RUNE_FP_TAG2,
  receiptKey, makeReceipt, verifyReceipt, receiptMessage, epochOf, EPOCH_MS, sendReceipts, verifyRegistry, loadRegistry, relayCheck, dirPutAll, dirGetAny, unhex, VALK_MINT, TOKEN22, DEVNET_RPC, GAS_LAMPORTS, META_PQ, PQ_MAGIC,
};
