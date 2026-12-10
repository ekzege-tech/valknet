// ValkNet App core — browser + Node (vm) compatible plain script. Crypto is the same code as playground/index.html,
// cross-checked against src/*.js by test/app.test.js. Only Uint8Array, BigInt, TextEncoder, crypto.getRandomValues, fetch.
'use strict';
// ═══ BEGIN app/vendor/mldsa65.js (inlined by tools/build-app.mjs — do not edit by hand) ═══
/*! @noble/post-quantum 0.7.1 ml_dsa65 (FIPS 204) + ml_kem768 (FIPS 203), @noble/curves x25519/ed25519, @noble/hashes sha3 — MIT, (c) Paul Miller (paulmillr.com). Bundled by tools/build-mldsa-vendor.mjs. */
(()=>{var io=Object.defineProperty;var fo=(t,e,n)=>e in t?io(t,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):t[e]=n;var A=(t,e,n)=>fo(t,typeof e!="symbol"?e+"":e,n);function fe(t){return t instanceof Uint8Array||ArrayBuffer.isView(t)&&t.constructor.name==="Uint8Array"&&"BYTES_PER_ELEMENT"in t&&t.BYTES_PER_ELEMENT===1}var Me=t=>t?`"${t}" `:"";function pt(t,e=""){if(typeof t!="number")throw new TypeError(Me(e)+"expected number, got "+typeof t);if(!Number.isSafeInteger(t)||t<0)throw new RangeError(Me(e)+"expected integer >= 0, got "+t);return t}function $n(t,e=""){if(typeof t!="boolean")throw new TypeError(Me(e)+"expected boolean, got type="+typeof t);return t}function $(t,e,n=""){if(fe(t)&&(e===void 0||t.length===e))return t;e!==void 0&&pt(e,"length");let o=fe(t),r=e!==void 0?` of length ${e}`:"",s=o?`length=${t.length}`:`type=${typeof t}`,c=Me(n)+"expected Uint8Array"+r+", got "+s;throw o?new RangeError(c):new TypeError(c)}function Zn(t){if(typeof t!="function"||typeof t.create!="function")throw new TypeError("expected hash wrapped by utils.createHasher");if(pt(t.outputLen),pt(t.blockLen),t.outputLen<1||t.blockLen<1)throw new Error("hash blockLen / outputLen must be >= 1")}var ao=(t,e)=>{if(t===null||typeof t!="object"||Array.isArray(t))throw new TypeError((e==="object"?"":`"${e}" `)+"expected object, got type="+typeof t)},zn=(t,e)=>{ao(t,e);let n=Object.getPrototypeOf(t);if(n!==Object.prototype&&n!==null)throw new TypeError(`"${e}" expected plain object`);if(Object.hasOwn(t,"__proto__"))throw new TypeError(`"${e}.__proto__" is not allowed`)};function ae(t,e=!0){if(t.destroyed)throw new Error("hash was destroyed");if(e&&t.finished)throw new Error("digest() was already called")}function Fe(t,e){$(t,void 0,"output");let n=e.outputLen;if(!(t.length>=n))throw new RangeError('"output" expected length >= '+n)}function be(t){return new Uint32Array(t.buffer,t.byteOffset,Math.floor(t.byteLength/4))}function ue(...t){for(let e=0;e<t.length;e++)t[e].fill(0)}function Ce(t){return new DataView(t.buffer,t.byteOffset,t.byteLength)}var Yn=new Uint8Array(new Uint32Array([287454020]).buffer)[0]===68;function uo(t){return t<<24&4278190080|t<<8&16711680|t>>>8&65280|t>>>24&255}function lo(t){for(let e=0;e<t.length;e++)t[e]=uo(t[e]);return t}var de=Yn?t=>t:lo,Gn=typeof Uint8Array.from([]).toHex=="function"&&typeof Uint8Array.fromHex=="function",ho=Array.from({length:256},(t,e)=>e.toString(16).padStart(2,"0"));function le(t){if($(t),Gn)return t.toHex();let e="";for(let n=0;n<t.length;n++)e+=ho[t[n]];return e}function Pn(t){return t>=48&&t<=57?t-48:t>=65&&t<=70?t-55:t>=97&&t<=102?t-87:void 0}function je(t){if(typeof t!="string")throw new TypeError("hex string expected, got "+typeof t);if(Gn)try{return Uint8Array.fromHex(t)}catch(r){throw r instanceof SyntaxError?new RangeError(r.message):r}let e=t.length,n=e/2;if(e%2)throw new RangeError("hex string expected, got unpadded hex of length "+e);let o=new Uint8Array(n);for(let r=0,s=0;r<n;r++,s+=2){let c=Pn(t.charCodeAt(s)),i=Pn(t.charCodeAt(s+1));if(c===void 0||i===void 0){let f=t[s]+t[s+1];throw new RangeError('hex string expected, got non-hex character "'+f+'" at index '+s)}o[r]=c*16+i}return o}function he(...t){let e=0;for(let o=0;o<t.length;o++){let r=t[o];$(r),e+=r.length}let n=new Uint8Array(e);for(let o=0,r=0;o<t.length;o++){let s=t[o];n.set(s,r),r+=s.length}return n}function ln(t,e,n="opts"){return zn(t,"defaults"),e!==void 0&&zn(e,n),Object.assign(Object.create(null),t,e)}function ge(t,e={}){if(typeof t!="function")throw new TypeError('"hashCons" expected function, got type='+typeof t);e=ln({},e,"info");let n=(r,s)=>t(s).update(r).digest(),o=t(void 0);return n.outputLen=o.outputLen,n.blockLen=o.blockLen,n.canXOF=o.canXOF,n.create=r=>t(r),Object.assign(n,e),Object.freeze(n)}function He(t=32){pt(t,"bytesLength");let e=typeof globalThis=="object"?globalThis.crypto:null;if(typeof e?.getRandomValues!="function")throw new Error("crypto.getRandomValues must be defined");if(t>65536)throw new RangeError(`"bytesLength" expected <= 65536, got ${t}`);return e.getRandomValues(new Uint8Array(t))}var Vt=t=>({oid:Uint8Array.from([6,9,96,134,72,1,101,3,4,2,t])});/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */function me(t,e,n=()=>{}){if(!Array.isArray(t))throw new TypeError(`"${e}" expected array, got type=${typeof t}`);for(let o=0;o<t.length;o++)n(t[o],`${e}[${o}]`);return t}var ut=(t,e,n)=>$(t,e,n),hn=pt;function Ht(t,e="object"){if(t===null||typeof t!="object"||Array.isArray(t))throw new TypeError(e==="object"?"expected valid options object":`"${e}" expected object, got type=${typeof t}`);return t}function Qt(t,e){if(typeof t!="function")throw new TypeError(`"${e}" is invalid: expected function, got ${typeof t}`);return t}var Wn=le,pn=(...t)=>he(...t),Vn=t=>je(t),we=fe,Ee=t=>He(t),Ue=BigInt(0),Xn=BigInt(1),po=t=>t?`"${t}" `:"";function St(t,e=""){if(typeof t!="boolean")throw new TypeError(po(e)+"expected boolean, got type="+typeof t);return t}function xo(t){if(typeof t=="bigint"){if(!Ut(t))throw new RangeError("positive bigint expected, got "+t)}else hn(t);return t}function pe(t,e=""){if(typeof t!="number"){let n=e&&`"${e}" `;throw new TypeError(n+"expected number, got type="+typeof t)}if(!Number.isSafeInteger(t)){let n=e&&`"${e}" `;throw new RangeError(n+"expected safe integer, got "+t)}}function Qn(t){if(typeof t!="string")throw new TypeError("hex string expected, got "+typeof t);return t===""?Ue:BigInt("0x"+t)}function De(t){return Qn(le(t))}function Mt(t){return Qn(le(Dt($(t)).reverse()))}function xn(t,e){if(pt(e),e===0)throw new Error("zero output length is invalid");t=xo(t);let n=e*2,o=t.toString(16);if(o.length>n)throw new RangeError("number is too large");return je(o.padStart(n,"0"))}function qe(t,e){return xn(t,e).reverse()}function Dt(t){return Uint8Array.from(ut(t))}function Ut(t){return typeof t=="bigint"&&Ue<=t}function yn(t,e,n){return Ut(t)&&Ut(e)&&Ut(n)&&e<=t&&t<n}function Jt(t,e,n,o){if(!yn(e,n,o))throw new RangeError("expected valid "+t+": "+n+" <= n < "+o+", got "+e)}function bn(t){if(t<Ue)throw new Error("expected non-negative bigint, got "+t);return t===Ue?0:t.toString(2).length}var Jn=t=>(pe(t,"n"),(Xn<<BigInt(t))-Xn);function Tt(t,e={},n={},o="object"){Ht(t,o),Ht(e,"fields"),Ht(n,"optFields");function r(c,i,f){let a=o==="object"?`param "${String(c)}"`:`"${o}.${String(c)}"`,d=t[c];if(!Object.hasOwn(t,c)&&(f?d!==void 0:i!=="function"))throw new TypeError(`${a} is invalid: expected own property`);if(f&&d===void 0)return;let y=typeof d;if(y!==i||d===null)throw new TypeError(`${a} is invalid: expected ${i}, got ${y}`)}let s=(c,i)=>Object.entries(c).forEach(([f,a])=>r(f,a,i));s(e,!1),s(n,!0)}var Ke=BigInt(4294967295),tr=BigInt(32);function yo(t,e=!1){return e?{h:Number(t&Ke),l:Number(t>>tr&Ke)}:{h:Number(t>>tr&Ke)|0,l:Number(t&Ke)|0}}function ze(t,e=!1){let n=t.length,o=new Uint32Array(n),r=new Uint32Array(n);for(let s=0;s<n;s++){let{h:c,l:i}=yo(t[s],e);[o[s],r[s]]=[c,i]}return[o,r]}var bo=t=>t/2**32|0,go=t=>t>>>0;function er(t,e,n,o){let r=bo(n),s=go(n);t.setUint32(e,o?s:r,o),t.setUint32(e+4,o?r:s,o)}var gn=(t,e,n)=>t>>>n,mn=(t,e,n)=>t<<32-n|e>>>n,te=(t,e,n)=>t>>>n|e<<32-n,ee=(t,e,n)=>t<<32-n|e>>>n,Be=(t,e,n)=>t<<64-n|e>>>n-32,Te=(t,e,n)=>t>>>n-32|e<<64-n;function It(t,e,n,o){let r=(e>>>0)+(o>>>0);return{h:t+n+(r/2**32|0)|0,l:r|0}}var nr=(t,e,n)=>(t>>>0)+(e>>>0)+(n>>>0),rr=(t,e,n,o)=>e+n+o+(t/2**32|0)|0,or=(t,e,n,o)=>(t>>>0)+(e>>>0)+(n>>>0)+(o>>>0),sr=(t,e,n,o,r)=>e+n+o+r+(t/2**32|0)|0,cr=(t,e,n,o,r)=>(t>>>0)+(e>>>0)+(n>>>0)+(o>>>0)+(r>>>0),ir=(t,e,n,o,r,s)=>e+n+o+r+s+(t/2**32|0)|0;var wo=BigInt(0),Oe=BigInt(1),Eo=BigInt(2),Bo=BigInt(7),To=BigInt(256),Oo=BigInt(113),ur=[],dr=[],lr=[];for(let t=0,e=Oe,n=1,o=0;t<24;t++){[n,o]=[o,(2*n+3*o)%5],ur.push(2*(5*o+n)),dr.push((t+1)*(t+2)/2%64);let r=wo;for(let s=0;s<7;s++)e=(e<<Oe^(e>>Bo)*Oo)%To,e&Eo&&(r^=Oe<<(Oe<<BigInt(s))-Oe);lr.push(r)}var hr=ze(lr,!0),Ao=hr[0],_o=hr[1],So=(t,e,n)=>t<<n|e>>>32-n,Ro=(t,e,n)=>e<<n|t>>>32-n,vo=(t,e,n)=>e<<n-32|t>>>64-n,Lo=(t,e,n)=>t<<n-32|e>>>64-n,fr=(t,e,n)=>n>32?vo(t,e,n):So(t,e,n),ar=(t,e,n)=>n>32?Lo(t,e,n):Ro(t,e,n),xe=new Uint32Array(5*2);function Io(t,e=24){if(!(t instanceof Uint32Array))throw new TypeError('"s" expected Uint32Array(50), got type='+typeof t);if(t.length!==50)throw new RangeError('"s" expected Uint32Array(50), got length='+t.length);if(pt(e,"rounds"),e<1||e>24)throw new Error('"rounds" expected integer 1..24');for(let n=24-e;n<24;n++){for(let s=0;s<10;s++)xe[s]=t[s]^t[s+10]^t[s+20]^t[s+30]^t[s+40];for(let s=0;s<10;s+=2){let c=(s+8)%10,i=(s+2)%10,f=xe[i],a=xe[i+1],d=fr(f,a,1)^xe[c],y=ar(f,a,1)^xe[c+1];for(let w=0;w<50;w+=10)t[s+w]^=d,t[s+w+1]^=y}let o=t[2],r=t[3];for(let s=0;s<24;s++){let c=dr[s],i=fr(o,r,c),f=ar(o,r,c),a=ur[s];o=t[a],r=t[a+1],t[a]=i,t[a+1]=f}for(let s=0;s<50;s+=10){let c=t[s],i=t[s+1],f=t[s+2],a=t[s+3];t[s]^=~t[s+2]&t[s+4],t[s+1]^=~t[s+3]&t[s+5],t[s+2]^=~t[s+4]&t[s+6],t[s+3]^=~t[s+5]&t[s+7],t[s+4]^=~t[s+6]&t[s+8],t[s+5]^=~t[s+7]&t[s+9],t[s+6]^=~t[s+8]&c,t[s+7]^=~t[s+9]&i,t[s+8]^=~c&f,t[s+9]^=~i&a}t[0]^=Ao[n],t[1]^=_o[n]}ue(xe)}var Pe=class t{constructor(e,n,o,r=!1,s=24){A(this,"state");A(this,"pos",0);A(this,"posOut",0);A(this,"finished",!1);A(this,"state32");A(this,"destroyed",!1);A(this,"blockLen");A(this,"suffix");A(this,"outputLen");A(this,"canXOF");A(this,"enableXOF",!1);A(this,"rounds");if(pt(e,"blockLen"),pt(n,"suffix"),pt(s,"rounds"),$n(r,"enableXOF"),this.blockLen=e,this.suffix=n,this.outputLen=o,this.enableXOF=r,this.canXOF=r,this.rounds=s,pt(o,"outputLen"),!(0<e&&e<200))throw new Error('"blockLen" must be 1..199');this.state=new Uint8Array(200),this.state32=be(this.state)}clone(){return this._cloneInto()}keccak(){de(this.state32),Io(this.state32,this.rounds),de(this.state32),this.posOut=0,this.pos=0}update(e){ae(this),$(e);let{blockLen:n,state:o,state32:r}=this,s=e.length,c=n%4===0&&e.byteOffset%4===0,i=n/4,f=c&&s>=n?be(e):void 0;for(let a=0;a<s;){if(f!==void 0&&this.pos===0&&a%4===0&&s-a>=n){for(let y=0,w=a/4;y<i;y++)r[y]^=f[w+y];a+=n,this.pos=n,this.keccak();continue}let d=Math.min(n-this.pos,s-a);for(let y=0;y<d;y++)o[this.pos++]^=e[a++];this.pos===n&&this.keccak()}return this}finish(){if(this.finished)return;this.finished=!0;let{state:e,suffix:n,pos:o,blockLen:r}=this;e[o]^=n,n&128&&o===r-1&&this.keccak(),e[r-1]^=128,this.keccak()}writeInto(e){ae(this,!1),$(e),this.finish();let n=this.state,{blockLen:o}=this;for(let r=0,s=e.length;r<s;){this.posOut>=o&&this.keccak();let c=Math.min(o-this.posOut,s-r);e.set(n.subarray(this.posOut,this.posOut+c),r),this.posOut+=c,r+=c}return e}xofInto(e){if(!this.enableXOF)throw new Error("XOF is not enabled");return this.writeInto(e)}xof(e){return pt(e),this.xofInto(new Uint8Array(e))}digestInto(e){if(Fe(e,this),this.finished)throw new Error("digest() was already called");this.writeInto(e.length===this.outputLen?e:e.subarray(0,this.outputLen)),this.destroy()}digest(){let e=new Uint8Array(this.outputLen);return this.digestInto(e),e}destroy(){this.destroyed=!0,ue(this.state)}_cloneInto(e){let{blockLen:n,suffix:o,outputLen:r,rounds:s,enableXOF:c}=this;return e||(e=new t(n,o,r,c,s)),e.blockLen=n,e.state32.set(this.state32),e.pos=this.pos,e.posOut=this.posOut,e.finished=this.finished,e.rounds=s,e.suffix=o,e.outputLen=r,e.enableXOF=c,e.canXOF=this.canXOF,e.destroyed=this.destroyed,e}},pr=(t,e,n,o={})=>ge(()=>new Pe(e,t,n),o);var $e=pr(6,136,32,Vt(8));var xr=pr(6,72,64,Vt(10));var yr=(t,e,n,o={})=>ge((r={})=>(r=ln({},r),new Pe(e,t,r.dkLen===void 0?n:r.dkLen,!0)),o),br=yr(31,168,16,Vt(11)),xt=yr(31,136,32,Vt(12));/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */var dt=BigInt(0),Q=BigInt(1),ne=BigInt(2),wr=BigInt(3),wn=BigInt(4),Er=BigInt(5),No=BigInt(7),Br=BigInt(8),ko=BigInt(9),Mo=BigInt(15),Tr=BigInt(16),Fo=BigInt("0x10000000000000000");function G(t,e){if(e<=dt)throw new Error("mod: expected positive modulus, got "+e);let n=t%e;return n>=dt?n:e+n}function Co(t,e,n){if(n<=Q)throw new Error("pow: expected modulus > 1, got "+n);if(typeof e!="bigint")throw new TypeError("invalid exponent: expected bigint, got "+typeof e);if(e<dt)throw new Error("invalid exponent, negatives unsupported");if(e===dt)return Q;if(e===Q)return t;let o=t%n;if(o<dt&&(o+=n),e<Fo){let i=Q;for(;e>dt;)e&Q&&(i=i*o%n),o=o*o%n,e>>=Q;return i}let r=[];for(;e>dt;)r.push(Number(e&Mo)),e>>=wn;let s=new Array(16);s[0]=Q,s[1]=o;for(let i=2;i<16;i++)s[i]=s[i-1]*o%n;let c=s[r[r.length-1]];for(let i=r.length-2;i>=0;i--){c=c*c%n,c=c*c%n,c=c*c%n,c=c*c%n;let f=r[i];f!==0&&(c=c*s[f]%n)}return c}function Ot(t,e,n){if(n<=Q)throw new Error("pow2: expected modulus > 1, got "+n);if(e<dt)throw new Error("pow2: expected non-negative exponent, got "+e);let o=t;for(;e-- >dt;)o*=o,o%=n;return o}function gr(t,e){if(t===dt)throw new Error("invert: expected non-zero number");if(e<=Q)throw new Error("invert: expected modulus > 1, got "+e);let n=G(t,e),o=e,r=dt,s=Q;for(;n!==dt;){let i=o/n,f=o-n*i,a=r-s*i;o=n,n=f,r=s,s=a}if(o!==Q)throw new Error("invert: does not exist");return G(r,e)}function En(t,e,n){let o=t;if(!o.eql(o.sqr(e),n))throw new Error("Cannot find square root")}function Bn(t,e){if((t&Q)===dt)throw new Error(e+": expected odd modulus, got "+t)}function Or(t,e){let n=t,o=(n.ORDER+Q)/wn,r=n.pow(e,o);return En(n,r,e),r}function jo(t,e){let n=t,o=(n.ORDER-Er)/Br,r=n.mul(e,ne),s=n.pow(r,o),c=n.mul(e,s),i=n.mul(n.mul(c,ne),s),f=n.mul(c,n.sub(i,n.ONE));return En(n,f,e),f}function Ho(t){let e=Ge(t),n=Ar(t),o=n(e,e.neg(e.ONE)),r=n(e,o),s=n(e,e.neg(o)),c=(t+No)/Tr;return(i,f)=>{let a=i,d=a.pow(f,c),y=a.mul(d,o),w=a.mul(d,r),x=a.mul(d,s),v=a.eql(a.sqr(y),f),E=a.eql(a.sqr(w),f);d=a.cmov(d,y,v),y=a.cmov(x,w,E);let L=a.eql(a.sqr(y),f),N=a.cmov(d,y,L);return En(a,N,f),N}}function Ar(t){if(t<wr)throw new Error("sqrt is not defined for small field");Bn(t,"tonelliShanks");let e=t-Q,n=0;for(;e%ne===dt;)e/=ne,n++;let o=ne,r=Ge(t);for(;Ae(r,o)===1;)if(o++>1e3)throw new Error("Cannot find square root: probably non-prime P");if(n===1)return Or;let s=r.pow(o,e),c=(e+Q)/ne;return function(f,a){let d=f;if(d.is0(a))return a;if(Ae(d,a)!==1)throw new Error("Cannot find square root");let y=n,w=d.mul(d.ONE,s),x=d.pow(a,e),v=d.pow(a,c);for(;!d.eql(x,d.ONE);){if(d.is0(x))throw new Error("Cannot find square root: probably non-prime P");let E=1,L=d.sqr(x);for(;!d.eql(L,d.ONE);)if(E++,L=d.sqr(L),E===y)throw new Error("Cannot find square root");let N=Q<<BigInt(y-E-1),g=d.pow(w,N);y=E,w=d.sqr(g),x=d.mul(x,w),v=d.mul(v,g)}return v}}function Uo(t){return Bn(t,"Fp.sqrt"),t%wn===wr?Or:t%Br===Er?jo:t%Tr===ko?Ho(t):Ar(t)}var _r=(t,e)=>(G(t,e)&Q)===Q,Do=["create","isValid","is0","neg","inv","sqrt","sqr","eql","add","sub","mul","pow","div","addN","subN","mulN","sqrN"];function ye(t){if(Ht(t,"field"),typeof t.ORDER!="bigint")throw new TypeError('param "ORDER" is invalid: expected bigint, got '+typeof t.ORDER);pe(t.BYTES,"BYTES"),pe(t.BITS,"BITS");for(let e of Do)Qt(t[e],"field."+e);if(t.BYTES<1||t.BITS<1)throw new Error("invalid field: expected BYTES/BITS > 0");if(t.ORDER<=Q)throw new Error("invalid field: expected ORDER > 1, got "+t.ORDER);return t}function Ye(t,e,n=!1){ye(t),me(e,"nums"),St(n,"passZero");let o=t,r=new Array(e.length).fill(n?o.ZERO:void 0),s=e.reduce((i,f,a)=>o.is0(f)?i:(r[a]=i,o.mul(i,f)),o.ONE),c=o.inv(s);return e.reduceRight((i,f,a)=>o.is0(f)?i:(r[a]=o.mul(i,r[a]),o.mul(i,f)),c),r}function Ae(t,e){ye(t);let n=t;Bn(n.ORDER,"FpLegendre");let o=(n.ORDER-Q)/ne,r=n.pow(e,o),s=n.eql(r,n.ONE),c=n.eql(r,n.ZERO),i=n.eql(r,n.neg(n.ONE));if(!s&&!c&&!i)throw new Error("invalid Legendre symbol result");return s?1:c?0:-1}function qo(t,e){if(e!==void 0&&hn(e),t<=dt)throw new Error("invalid n length: expected positive n, got "+t);if(e!==void 0&&e<1)throw new Error("invalid n length: expected positive bit length, got "+e);let n=bn(t);if(e!==void 0&&e<n)throw new Error(`invalid n length: expected nBitLength (${e}) >= bitLen(n) (${n})`);let o=e!==void 0?e:n,r=Math.ceil(o/8);return{nBitLength:o,nByteLength:r}}var mr=new WeakMap,Ze=class{constructor(e,n={}){A(this,"ORDER");A(this,"BITS");A(this,"BYTES");A(this,"isLE");A(this,"ZERO",dt);A(this,"ONE",Q);A(this,"_lengths");A(this,"_mod");if(e<=Q)throw new Error("invalid field: expected ORDER > 1, got "+e);let o;this.isLE=!1,n!=null&&typeof n=="object"&&(typeof n.BITS=="number"&&(o=n.BITS),typeof n.sqrt=="function"&&Object.defineProperty(this,"sqrt",{value:n.sqrt,enumerable:!0}),typeof n.isLE=="boolean"&&(this.isLE=n.isLE),n.allowedLengths&&(this._lengths=Object.freeze(n.allowedLengths.slice())),typeof n.modFromBytes=="boolean"&&(this._mod=n.modFromBytes));let{nBitLength:r,nByteLength:s}=qo(e,o);if(s>2048)throw new Error("invalid field: expected ORDER of <= 2048 bytes");this.ORDER=e,this.BITS=r,this.BYTES=s,Object.freeze(this)}create(e){return G(e,this.ORDER)}isValid(e){if(typeof e!="bigint")throw new TypeError("invalid field element: expected bigint, got "+typeof e);return dt<=e&&e<this.ORDER}is0(e){return e===dt}isValidNot0(e){return!this.is0(e)&&this.isValid(e)}isOdd(e){return(e&Q)===Q}neg(e){return G(-e,this.ORDER)}eql(e,n){return e===n}sqr(e){return G(e*e,this.ORDER)}add(e,n){return G(e+n,this.ORDER)}sub(e,n){return G(e-n,this.ORDER)}mul(e,n){return G(e*n,this.ORDER)}pow(e,n){return Co(e,n,this.ORDER)}div(e,n){return G(e*gr(n,this.ORDER),this.ORDER)}sqrN(e){return e*e}addN(e,n){return e+n}subN(e,n){return e-n}mulN(e,n){return e*n}inv(e){return gr(e,this.ORDER)}sqrt(e){let n=mr.get(this);return n||mr.set(this,n=Uo(this.ORDER)),n(this,e)}toBytes(e){return this.isLE?qe(e,this.BYTES):xn(e,this.BYTES)}fromBytes(e,n=!1){ut(e);let{_lengths:o,BYTES:r,isLE:s,ORDER:c,_mod:i}=this;if(o){if(e.length<1||!o.includes(e.length)||e.length>r)throw new Error("Field.fromBytes: expected "+o+" bytes, got "+e.length);let a=new Uint8Array(r);a.set(e,s?0:a.length-e.length),e=a}if(e.length!==r)throw new Error("Field.fromBytes: expected "+r+" bytes, got "+e.length);let f=s?Mt(e):De(e);if(i&&(f=G(f,c)),!n&&!this.isValid(f))throw new Error("invalid field element: outside of range 0..ORDER");return f}invertBatch(e){return Ye(this,e,!0)}cmov(e,n,o){return St(o,"condition"),o?n:e}};function Ge(t,e={}){return Object.freeze(Ze.prototype),new Ze(t,e)}function _e(t,e="n"){if(typeof t!="number")throw new TypeError(`wrong u32 integer "${e}": expected number, got type=${typeof t}`);if(!Number.isSafeInteger(t)||t<0||t>4294967295)throw new RangeError(`wrong u32 integer "${e}": expected 0..4294967295, got ${t}`);return t}function Rr(t){return _e(t,"x"),(t&t-1)===0&&t!==0}function Tn(t,e){if(_e(t),typeof e!="number")throw new TypeError('"bits" expected number, got type='+typeof e);if(!Number.isSafeInteger(e)||e<0||e>32)throw new Error(`expected integer 0 <= bits <= 32, got ${e}`);let n=0;for(let o=0;o<e;o++,t>>>=1)n=n<<1|t&1;return n>>>0}function vr(t){return _e(t),31-Math.clz32(t)}function Sr(t){if(!t||typeof t!="object"||typeof t.length!="number")throw new TypeError('"values" expected array-like, got type='+typeof t);let e=t.length;if(!Rr(e))throw new Error("expected positive power-of-two length, got "+e);let n=vr(e);for(let o=0;o<e;o++){let r=Tn(o,n);if(o<r){let s=t[o];t[o]=t[r],t[r]=s}}return t}var On=(t,e)=>{Tt(e,{N:"number",roots:"object",dit:"boolean"},{invertButterflies:"boolean",skipStages:"number",brp:"boolean"},"coreOpts");let{N:n,roots:o,dit:r,invertButterflies:s=!1,skipStages:c=0,brp:i=!0}=e;_e(n,"coreOpts.N");let f=vr(n);if(!Rr(n))throw new Error("FFT: Polynomial size should be power of two");_e(c,"coreOpts.skipStages");let a=f===0?0:f-1;if(c>a)throw new Error(`FFT: wrong skipStages: expected 0 <= skipStages <= ${a}`);if(o.length!==n)throw new Error(`FFT: wrong roots length: expected ${n}, got ${o.length}`);let d=r!==s;return y=>{if(y.length!==n)throw new Error("FFT: wrong Polynomial length");r&&i&&Sr(y);for(let w=0,x=1;w<f-c;w++){let v=r?w+1+c:f-w,E=1<<v,L=E>>1,N=n>>v;for(let g=0;g<n;g+=E)for(let l=0,u=x++;l<L;l++){let h=s?r?n-u:u:l*N,p=g+l,T=g+l+L,O=o[h],m=y[T],I=y[p];if(d){let R=t.mul(m,O);y[p]=t.add(I,R),y[T]=t.sub(I,R)}else s?(y[p]=t.add(m,I),y[T]=t.mul(t.sub(m,I),O)):(y[p]=t.add(I,m),y[T]=t.mul(t.sub(I,m),O))}}return!r&&i&&Sr(y),y}};/*! noble-post-quantum - MIT License (c) 2024 Paul Miller (paulmillr.com) */var it=$;var re=He;function Ko(t,e,n=()=>{}){if(!Array.isArray(t))throw new TypeError(`"${e}" expected array, got type=${typeof t}`);for(let o=0;o<t.length;o++)n(t[o],`${e}[${o}]`);return t}function zo(t,e="object"){if(t===null||typeof t!="object"||Array.isArray(t))throw new TypeError(e==="object"?"expected valid options object":`"${e}" expected object, got type=${typeof t}`);return t}function Nt(t,e){if(t=$(t),e=$(e),t.length!==e.length)return!1;let n=0;for(let o=0;o<t.length;o++)n|=t[o]^e[o];return n===0}function An(t){return new Uint8Array($(t))}function Po(t){if(fe(t))throw new TypeError('"opts" expected object, got Uint8Array');zo(t,"opts");let e=Object.getPrototypeOf(t);if(e!==null&&e!==Object.prototype)throw new TypeError('"opts" expected a plain object')}var $o=Object.freeze(["context"]),Zo=Object.freeze(["context","extraEntropy"]);function Xe(t,e){Po(t);let n=Object.assign(Object.create(null),t);for(let[o,r]of Object.entries(n))if(r!==void 0&&!e.includes(o))throw new TypeError('unexpected option "'+String(o)+'"; expected one of: '+e.join(", "));return Object.freeze(n)}function _n(t,e=$o){let n=Xe(t,e);return n.context!==void 0&&$(n.context,void 0,"opts.context"),n}function We(t,e=Zo){let n=Xe(t,e);return n.context!==void 0&&$(n.context,void 0,"opts.context"),n.extraEntropy!==!1&&n.extraEntropy!==void 0&&$(n.extraEntropy,void 0,"opts.extraEntropy"),n}function kt(t,...e){let n=r=>typeof r=="number"?r:r.bytesLen,o=e.reduce((r,s)=>r+n(s),0);return{bytesLen:o,encode:r=>{let s=new Uint8Array(o);for(let c=0,i=0;c<e.length;c++){let f=e[c],a=n(f),d=typeof f=="number"?r[c]:f.encode(r[c]);$(d,a,t),s.set(d,i),typeof f!="number"&&d.fill(0),i+=a}return s},decode:r=>{$(r,o,t);let s=[];for(let c of e){let i=n(c),f=r.subarray(0,i);s.push(typeof c=="number"?f:c.decode(f)),r=r.subarray(i)}return s}}}function Rt(t,e){let n=t,o=e*n.bytesLen;return{bytesLen:o,encode:r=>{let s=Ko(r,"u");if(s.length!==e)throw new RangeError(`vecCoder.encode: wrong length=${s.length}. Expected: ${e}`);let c=new Uint8Array(o);for(let i=0,f=0;i<s.length;i++){let a=n.encode(s[i]);c.set(a,f),a.fill(0),f+=a.length}return c},decode:r=>{$(r,o);let s=[];for(let c=0;c<r.length;c+=n.bytesLen)s.push(n.decode(r.subarray(c,c+n.bytesLen)));return s}}}function K(...t){for(let e of t)if(Array.isArray(e))for(let n of e)n.fill(0);else e.fill(0)}function Ve(t){if(pt(t,"bits"),t>32)throw new RangeError('"bits" expected <= 32, got '+t);return t===32?4294967295:~(-1<<t)>>>0}var Lr=Uint8Array.of();function Sn(t,e=Lr){if($(t,void 0,"msg"),$(e,void 0,"ctx"),e.length>255)throw new RangeError("context should be 255 bytes or less");return he(new Uint8Array([0,e.length]),e,t)}var Yo=Uint8Array.from([6,9,96,134,72,1,101,3,4,2]),Go={"060960864801650304020b":32,"060960864801650304020c":64};function Rn(t,e=0){if(typeof t!="function"||typeof t.create!="function")throw new TypeError('"hash" expected hash function, got type='+typeof t);Zn(t),pt(e,"requiredStrength");let n=t.oid;if($(n,void 0,"hash.oid"),!Nt(n.subarray(0,10),Yo))throw new Error('"hash.oid" is invalid: expected NIST hash');let o=Go[le(n)];if(o!==void 0&&t.outputLen!==o)throw new Error("Pre-hash XOF output length must be "+o+" bytes for this OID, got: "+t.outputLen);let r=t.outputLen*8/2;if(e>r)throw new Error("Pre-hash security strength too low: "+r+", required: "+e)}function vn(t,e,n=Lr){if(Rn(t),$(e,void 0,"msg"),$(n,void 0,"ctx"),n.length>255)throw new RangeError("context should be 255 bytes or less");let o=t(e);return he(new Uint8Array([1,n.length]),n,t.oid,o)}/*! noble-post-quantum - MIT License (c) 2024 Paul Miller (paulmillr.com) */var Qe=t=>{let{newPoly:e,N:n,Q:o,F:r,ROOT_OF_UNITY:s,brvBits:c,isKyber:i}=t,f=(l,u=o)=>{let h=l%u|0;return(h>=0?h|0:u+h|0)|0},a=(l,u=o)=>{let h=f(l,u)|0;return(h>u>>1?h-u|0:h)|0};function d(){let l=e(n);for(let u=0;u<n;u++){let h=Tn(u,c),p=BigInt(s)**BigInt(h)%BigInt(o);l[u]=Number(p)|0}return l}let y=d(),w=l=>{throw new Error("not implemented")},x=i?{add:(l,u)=>{let h=l+u|0;return h>=o?h-o|0:h},sub:(l,u)=>{let h=l-u|0;return h<0?h+o|0:h},mul:(l,u)=>f((l|0)*(u|0))|0,inv:w}:{add:(l,u)=>f((l|0)+(u|0))|0,sub:(l,u)=>f((l|0)-(u|0))|0,mul:(l,u)=>f((l|0)*(u|0))|0,inv:w},v={N:n,roots:y,invertButterflies:!0,skipStages:i?1:0,brp:!1},E=On(x,{dit:!1,...v}),L=On(x,{dit:!0,...v}),N={encode:l=>E(l),decode:l=>{L(l);for(let u=0;u<l.length;u++)l[u]=f(r*l[u]);return l}};return{mod:f,smod:a,nttZetas:y,NTT:{encode:l=>N.encode(l),decode:l=>N.decode(l)},bitsCoder:(l,u)=>{for(let T=0,O=0;T<n;T++)O+=l,O>32&&Ve(O),O%=8;let h=Ve(l),p=l*(n/8);return{bytesLen:p,encode:T=>{let O=T,m=new Uint8Array(p);for(let I=0,R=0,D=0,H=0;I<O.length;I++)for(R|=(u.encode(O[I])&h)<<D,D+=l;D>=8;D-=8,R>>=8)m[H++]=R&255;return m},decode:T=>{let O=e(n);for(let m=0,I=0,R=0,D=0;m<T.length;m++)for(I|=T[m]<<R,R+=8;R>=l;R-=l,I>>=l)O[D++]=u.decode(I&h);return O}}}}},Ir=t=>(e,n)=>{n||(n=t.blockLen);let o=new Uint8Array(e.length+2);o.set(e);let r=e.length,s=new Uint8Array(n),c=t.create({}),i=0,f=0;return{stats:()=>({calls:i,xofs:f}),get:(a,d)=>(o[r+0]=a,o[r+1]=d,c.destroy(),c=t.create({}).update(o),i++,()=>(f++,c.xofInto(s))),clean:()=>{c.destroy(),K(s,o)}}},Je=Ir(br),Nr=Ir(xt);/*! noble-post-quantum - MIT License (c) 2024 Paul Miller (paulmillr.com) */var kr=Object.freeze(["extraEntropy","externalMu"]),Xo=Object.freeze(["externalMu"]);function Mr(t,e){let n=Xe(t,e);return n.externalMu!==void 0&&St(n.externalMu,"opts.externalMu"),n}var V=256,zt=8380417,Wo=1753,Vo=8347681,oe=13,Ln=Math.floor((zt-1)/88)|0,In=Math.floor((zt-1)/32)|0,Qo=Object.freeze({2:Object.freeze({K:4,L:4,D:oe,GAMMA1:2**17,GAMMA2:Ln,TAU:39,ETA:2,OMEGA:80}),3:Object.freeze({K:6,L:5,D:oe,GAMMA1:2**19,GAMMA2:In,TAU:49,ETA:4,OMEGA:55}),5:Object.freeze({K:8,L:7,D:oe,GAMMA1:2**19,GAMMA2:In,TAU:60,ETA:2,OMEGA:75})}),Et=t=>new Int32Array(t),Y=Qe({N:V,Q:zt,F:Vo,ROOT_OF_UNITY:Wo,newPoly:Et,isKyber:!1,brvBits:8}),Fr=t=>t,Se=(t,e=Fr,n=Fr)=>Y.bitsCoder(t,{encode:o=>e(n(o)),decode:o=>n(e(o))}),qt=(t,e)=>{let n=t,o=e;for(let r=0;r<n.length;r++)n[r]=Y.mod(n[r]+o[r]);return n},Cr=(t,e)=>{let n=t,o=e;for(let r=0;r<n.length;r++)n[r]=Y.mod(n[r]-o[r]);return n},Jo=t=>{let e=t;for(let n=0;n<V;n++)e[n]<<=oe;return e},Re=(t,e)=>{let n=t;for(let o=0;o<V;o++)if(Math.abs(Y.smod(n[o]))>=e)return!0;return!1},Kt=(t,e)=>{let n=t,o=e,r=Et(V);for(let s=0;s<n.length;s++)r[s]=Y.mod(n[s]*o[s]);return r};function tn(t){let e=t,n=Et(V);for(let o=0;o<V;){let r=e();if(r.length%3)throw new Error("RejNTTPoly: unaligned block");for(let s=0;o<V&&s<=r.length-3;s+=3){let c=(r[s+0]|r[s+1]<<8|r[s+2]<<16)&8388607;c<zt&&(n[o++]=c)}}return n}function ts(t){let e=t,{K:n,L:o,GAMMA1:r,GAMMA2:s,TAU:c,ETA:i,OMEGA:f}=e,{CRH_BYTES:a,TR_BYTES:d,C_TILDE_BYTES:y,XOF128:w,XOF256:x,securityLevel:v}=e;if(![2,4].includes(i))throw new Error("Wrong ETA");if(![1<<17,1<<19].includes(r))throw new Error("Wrong GAMMA1");if(![Ln,In].includes(s))throw new Error("Wrong GAMMA2");let E=c*i,L=b=>{let M=Y.mod(b),S=Y.smod(M,2*s)|0;return M-S===zt-1?{r1:0,r0:S-1|0}:{r1:Math.floor((M-S)/(2*s))|0,r0:S}},N=b=>L(b).r1,g=b=>L(b).r0,l=(b,M)=>b<=s||b>zt-s||b===zt-s&&M===0?0:1,u=Math.floor((zt-1)/(2*s)),h=(b,M)=>{let{r1:S,r0:_}=L(M);return b===1?_>0?Y.mod(S+1,u)|0:Y.mod(S-1,u)|0:S|0},p=b=>{let M=Y.mod(b),S=Y.smod(M,2**oe)|0;return{r1:Math.floor((M-S)/2**oe)|0,r0:S}},T={bytesLen:f+n,encode:b=>{let M=b;if(M===!1)throw new Error("hint.encode: hint is false");let S=new Uint8Array(f+n);for(let _=0,F=0;_<n;_++){for(let C=0;C<V;C++)M[_][C]!==0&&(S[F++]=C);S[f+_]=F}return S},decode:b=>{let M=[],S=0;for(let _=0;_<n;_++){let F=Et(V);if(b[f+_]<S||b[f+_]>f)return!1;for(let C=S;C<b[f+_];C++){if(C>S&&b[C]<=b[C-1])return!1;F[b[C]]=1}S=b[f+_],M.push(F)}for(let _=S;_<f;_++)if(b[_]!==0)return!1;return M}},O=Se(i===2?3:4,b=>i-b,b=>{if(!(-i<=b&&b<=i))throw new Error(`malformed key s1/s3 ${b} outside of ETA range [${-i}, ${i}]`);return b}),m=Se(13,b=>(1<<oe-1)-b),I=Se(10),R=Se(r===1<<17?18:20,b=>Y.smod(r-b)),D=Se(s===Ln?6:4),H=Rt(D,n),B=kt("publicKey",32,Rt(I,n)),j=kt("secretKey",32,32,d,Rt(O,o),Rt(O,n),Rt(m,n)),k=kt("signature",y,Rt(R,o),T),q=i===2?b=>b<15?2-b%5:!1:b=>b<9?4-b:!1;function P(b){let M=b,S=Et(V);for(let _=0;_<V;){let F=M();for(let C=0;_<V&&C<F.length;C+=1){let z=q(F[C]&15),J=q(F[C]>>4&15);z!==!1&&(S[_++]=z),_<V&&J!==!1&&(S[_++]=J)}}return S}let Z=b=>{let M=Et(V),S=xt.create({}).update(b),_=new Uint8Array(xt.blockLen);S.xofInto(_);let F=_.slice(0,8);for(let C=V-c,z=8,J=0,ft=0;C<V;C++){let at=C+1;for(;at>C;)at=_[z++],!(z<xt.blockLen)&&(S.xofInto(_),z=0);M[C]=M[at],M[at]=1-((F[J]>>ft++&1)<<1),ft>=8&&(J++,ft=0)}return M},tt=b=>{let M=b,S=Et(V),_=Et(V);for(let F=0;F<M.length;F++){let{r0:C,r1:z}=p(M[F]);S[F]=C,_[F]=z}return{r0:S,r1:_}},rt=(b,M)=>{let S=b,_=M;for(let F=0;F<V;F++)S[F]=h(_[F],S[F]);return S},yt=(b,M)=>{let S=b,_=M,F=Et(V),C=0;for(let z=0;z<V;z++){let J=l(S[z],_[z]);F[z]=J,C+=J}return{v:F,cnt:C}},lt=32,Bt=kt("seed",32,64,32),ot=Object.freeze({info:Object.freeze({type:"internal-ml-dsa"}),lengths:Object.freeze({secretKey:j.bytesLen,publicKey:B.bytesLen,seed:32,signature:k.bytesLen,signRand:lt}),keygen:b=>{let M=new Uint8Array(34),S=b===void 0;S&&(b=re(32)),it(b,32,"seed"),M.set(b),S&&K(b),M[32]=n,M[33]=o;let[_,F,C]=Bt.decode(xt(M,{dkLen:Bt.bytesLen})),z=x(F),J=[];for(let U=0;U<o;U++)J.push(P(z.get(U&255,U>>8&255)));let ft=[];for(let U=o;U<o+n;U++)ft.push(P(z.get(U&255,U>>8&255)));let at=J.map(U=>Y.NTT.encode(U.slice())),st=[],ct=[],wt=w(_),et=Et(V);for(let U=0;U<n;U++){K(et);for(let nt=0;nt<o;nt++){let ht=tn(wt.get(nt,U));qt(et,Kt(ht,at[nt]))}Y.NTT.decode(et);let{r0:Yt,r1:X}=tt(qt(et,ft[U]));st.push(Yt),ct.push(X)}let _t=B.encode([_,ct]),Ft=xt(_t,{dkLen:d}),Zt=j.encode([_,C,Ft,J,ft,st]);return wt.clean(),z.clean(),K(_,F,C,J,ft,at,et,st,ct,Ft,M),{publicKey:_t,secretKey:Zt}},getPublicKey:b=>{let[M,S,_,F,C,z]=j.decode(b),J=w(M),ft=F.map(ct=>Y.NTT.encode(ct.slice())),at=[],st=Et(V);for(let ct=0;ct<n;ct++){st.fill(0);for(let et=0;et<o;et++){let _t=tn(J.get(et,ct));qt(st,Kt(_t,ft[et]))}Y.NTT.decode(st),qt(st,C[ct]);let{r1:wt}=tt(st);at.push(wt)}return J.clean(),K(st,ft,z,F,C),B.encode([M,at])},sign:(b,M,S={})=>{S=We(S,kr),S=Mr(S,kr);let{extraEntropy:_,externalMu:F=!1}=S;F&&it(b,a,"mu");let C=_===!1||_===void 0,z=_===!1?new Uint8Array(32):_===void 0?re(lt):_;it(z,32,"extraEntropy");let J=(()=>{try{return j.decode(M)}catch(X){throw C&&K(z),X}})(),[ft,at,st,ct,wt,et]=J,_t=[],Ft=w(ft);for(let X=0;X<n;X++){let nt=[];for(let ht=0;ht<o;ht++)nt.push(tn(Ft.get(ht,X)));_t.push(nt)}Ft.clean();for(let X=0;X<o;X++)Y.NTT.encode(ct[X]);for(let X=0;X<n;X++)Y.NTT.encode(wt[X]),Y.NTT.encode(et[X]);let Zt=F?b:xt.create({dkLen:a}).update(st).update(b).digest(),U=xt.create({dkLen:a}).update(at).update(z).update(Zt).digest();C&&K(z),it(U,a);let Yt=x(U,R.bytesLen);t:for(let X=0;;){let nt=[];for(let W=0;W<o;W++,X++)nt.push(R.decode(Yt.get(X&255,X>>8)()));let ht=nt.map(W=>Y.NTT.encode(W.slice())),vt=[];for(let W=0;W<n;W++){let Wt=Et(V);for(let Lt=0;Lt<o;Lt++)qt(Wt,Kt(_t[W][Lt],ht[Lt]));Y.NTT.decode(Wt),vt.push(Wt)}let Gt=vt.map(W=>W.map(N)),Xt=xt.create({dkLen:y}).update(Zt).update(H.encode(Gt)).digest(),Ct=Y.NTT.encode(Z(Xt)),jt=ct.map(W=>Kt(W,Ct));for(let W=0;W<o;W++)if(qt(Y.NTT.decode(jt[W]),nt[W]),Re(jt[W],r-E)){K(Xt,jt,Ct,Gt,vt,ht,nt);continue t}let qn=0,ie=[];for(let W=0;W<n;W++){let Wt=Y.NTT.decode(Kt(wt[W],Ct)),Lt=Cr(vt[W],Wt).map(g);if(Re(Lt,s-E)){K(Xt,jt,Ct,Gt,vt,ht,nt,ie,Wt,Lt);continue t}let dn=Y.NTT.decode(Kt(et[W],Ct));if(Re(dn,s)){K(Xt,jt,Ct,Gt,vt,ht,nt,ie,Wt,Lt,dn);continue t}qt(Lt,dn);let Kn=yt(Lt,Gt[W]);ie.push(Kn.v),qn+=Kn.cnt}if(qn>f){K(Xt,jt,Ct,Gt,vt,ht,nt,ie);continue}Yt.clean();let co=k.encode([Xt,jt,ie]);return K(Xt,jt,ie,Ct,Gt,vt,ht,nt,U,ct,wt,et,..._t),F||K(Zt),co}throw new Error("Unreachable code path reached, report this error")},verify:(b,M,S,_={})=>{_=Mr(_,Xo);let{externalMu:F=!1}=_;F&&it(M,a,"mu");let[C,z]=B.decode(S),J=xt(S,{dkLen:d});if(b.length!==k.bytesLen)return!1;let[ft,at,st]=k.decode(b);if(st===!1)return!1;for(let U=0;U<o;U++)if(Re(at[U],r-E))return!1;let ct=F?M:xt.create({dkLen:a}).update(J).update(M).digest(),wt=Y.NTT.encode(Z(ft)),et=at.map(U=>U.slice());for(let U=0;U<o;U++)Y.NTT.encode(et[U]);let _t=[],Ft=w(C);for(let U=0;U<n;U++){let Yt=Kt(Y.NTT.encode(Jo(z[U])),wt),X=Et(V);for(let ht=0;ht<o;ht++){let vt=tn(Ft.get(ht,U));qt(X,Kt(vt,et[ht]))}let nt=Y.NTT.decode(Cr(X,Yt));_t.push(rt(nt,st[U]))}Ft.clean();let Zt=xt.create({dkLen:y}).update(ct).update(H.encode(_t)).digest();for(let U of st)if(!(U.reduce((X,nt)=>X+nt,0)<=f))return!1;for(let U of at)if(Re(U,r-E))return!1;return Nt(ft,Zt)}});return Object.freeze({info:Object.freeze({type:"ml-dsa"}),internal:ot,securityLevel:v,keygen:ot.keygen,lengths:ot.lengths,getPublicKey:ot.getPublicKey,sign:(b,M,S={})=>{S=We(S);let _=Sn(b,S.context),F=ot.sign(_,M,{extraEntropy:S.extraEntropy,externalMu:!1});return K(_),F},verify:(b,M,S,_={})=>(_=_n(_),it(b,void 0,"signature"),ot.verify(b,Sn(M,_.context),S,{externalMu:!1})),prehash:b=>{Rn(b,v);let M=b;return Object.freeze({info:Object.freeze({type:"hashml-dsa"}),securityLevel:v,lengths:ot.lengths,keygen:ot.keygen,getPublicKey:ot.getPublicKey,sign:(S,_,F={})=>{F=We(F);let C=vn(M,S,F.context),z=ot.sign(C,_,{extraEntropy:F.extraEntropy,externalMu:!1});return K(C),z},verify:(S,_,F,C={})=>(C=_n(C),it(S,void 0,"signature"),ot.verify(S,vn(M,_,C.context),F,{externalMu:!1}))})}})}var jr=ts({...Qo[3],CRH_BYTES:64,TR_BYTES:64,C_TILDE_BYTES:48,XOF128:Je,XOF256:Nr,securityLevel:192});/*! noble-post-quantum - MIT License (c) 2024 Paul Miller (paulmillr.com) */var gt=256,bt=3329,es=3303,ns=17,mt=Qe({N:gt,Q:bt,F:es,ROOT_OF_UNITY:ns,newPoly:t=>new Uint16Array(t),brvBits:7,isKyber:!0}),rs=Object.freeze({512:Object.freeze({N:gt,Q:bt,K:2,ETA1:3,ETA2:2,du:10,dv:4,RBGstrength:128}),768:Object.freeze({N:gt,Q:bt,K:3,ETA1:2,ETA2:2,du:10,dv:4,RBGstrength:192}),1024:Object.freeze({N:gt,Q:bt,K:4,ETA1:2,ETA2:2,du:11,dv:5,RBGstrength:256})}),os=t=>{if(t>=12)return{encode:n=>n,decode:n=>n>=bt?n-bt:n};let e=2**(t-1);return{encode:n=>((n<<t)+bt/2)/bt,decode:n=>n*bt+e>>>t}},ss=t=>mt.bitsCoder(t,t===12?{encode:e=>e,decode:e=>e>=bt?e-bt:e}:{encode:e=>e,decode:e=>e}),ve=t=>t===12?ss(12):mt.bitsCoder(t,os(t));function se(t,e){let n=t,o=e;for(let r=0;r<gt;r++){let s=n[r]+o[r];n[r]=s>=bt?s-bt:s}}function cs(t,e){let n=t,o=e;for(let r=0;r<gt;r++){let s=n[r]-o[r];n[r]=s<0?s+bt:s}}function is(t,e,n,o,r){let s=mt.mod(mt.mod(e*o)*r+t*n),c=mt.mod(t*o+e*n);return{c0:s,c1:c}}function en(t,e){let n=t,o=e;for(let r=0;r<gt/2;r++){let s=mt.nttZetas[64+(r>>1)];r&1&&(s=-s);let{c0:c,c1:i}=is(n[2*r+0],n[2*r+1],o[2*r+0],o[2*r+1],s);n[2*r+0]=c,n[2*r+1]=i}return n}function Nn(t){let e=t,n=new Uint16Array(gt);for(let o=0;o<gt;){let r=e();if(r.length%3)throw new Error("SampleNTT: unaligned block");for(let s=0;o<gt&&s+3<=r.length;s+=3){let c=(r[s+0]>>0|r[s+1]<<8)&4095,i=(r[s+1]>>4|r[s+2]<<4)&4095;c<bt&&(n[o++]=c),o<gt&&i<bt&&(n[o++]=i)}}return n}var fs=(t,e)=>{let n=new Uint16Array(gt),o=be(t);de(o);let r=0;for(let s=0,c=0,i=0,f=0;s<o.length;s++){let a=o[s];for(let d=0;d<32;d++)i+=a&1,a>>=1,r+=1,r===e?(f=i,i=0):r===2*e&&(n[c++]=mt.mod(f-i),i=0,r=0)}if(de(o),r)throw new Error(`sampleCBD: leftover bits: ${r}`);return n};function Le(t,e,n,o){return fs(t(o*gt/4,e,n),o)}var as=t=>{let e=t,{K:n,PRF:o,XOF:r,HASH512:s,ETA1:c,ETA2:i,du:f,dv:a}=e,d=ve(1),y=ve(a),w=ve(f),x=kt("publicKey",Rt(ve(12),n),32),v=Rt(ve(12),n),E=kt("ciphertext",Rt(w,n),y),L=kt("seed",32,32),N=(g,l,u,h)=>{let p=[];for(let R=0;R<n;R++)p.push(mt.NTT.encode(Le(o,h,R,c)));let T=new Uint16Array(gt),O=[];for(let R=0;R<n;R++){let D=Le(o,h,n+R,i),H=new Uint16Array(gt);for(let B=0;B<n;B++){let j=l(R,B);se(H,en(j,p[B]))}se(D,mt.NTT.decode(H)),O.push(D),se(T,en(g[R],p[R])),K(H)}let m=Le(o,h,2*n,i);se(m,mt.NTT.decode(T));let I=d.decode(u);return se(I,m),K(g,p,T,m),E.encode([O,I])};return{secretCoder:v,lengths:{secretKey:v.bytesLen,publicKey:x.bytesLen,cipherText:E.bytesLen},keygen:g=>{it(g,32,"seed");let l=new Uint8Array(33);l.set(g),l[32]=n;let u=s(l),[h,p]=L.decode(u),T=[],O=[];for(let R=0;R<n;R++)T.push(mt.NTT.encode(Le(o,p,R,c)));let m=r(h);for(let R=0;R<n;R++){let D=mt.NTT.encode(Le(o,p,n+R,c));for(let H=0;H<n;H++){let B=Nn(m.get(H,R));se(D,en(B,T[H]))}O.push(D)}m.clean();let I={publicKey:x.encode([O,h]),secretKey:v.encode(T)};return K(h,p,T,O,l,u),I},encrypt:(g,l,u)=>{let[h,p]=x.decode(g),T=r(p),O=N(h,(m,I)=>Nn(T.get(m,I)),l,u);return T.clean(),O},prepare:g=>{let[l,u]=x.decode(g),h=r(u),p=[];for(let T=0;T<n;T++)for(let O=0;O<n;O++)p.push(Nn(h.get(T,O)));return h.clean(),{encrypt:(T,O)=>N(l.map(m=>m.slice()),(m,I)=>p[m*n+I].slice(),T,O),clean:()=>K(l,p)}},decrypt:(g,l)=>{let[u,h]=E.decode(g),p=v.decode(l),T=new Uint16Array(gt);for(let m=0;m<n;m++)se(T,en(p[m],mt.NTT.encode(u[m])));cs(h,mt.NTT.decode(T));let O=d.encode(h);return K(T,p,u,h),O}}};function us(t){let e=t,n=as(e),{HASH256:o,HASH512:r,KDF:s}=e,{secretCoder:c,lengths:i}=n,f=kt("secretKey",i.secretKey,i.publicKey,32,32),a=32,d=64,y=(x,v)=>{let E=x.subarray(0,384*e.K),L=c.encode(c.decode(An(E))),N=Nt(L,E);if(K(L),!N)throw new Error(`ML-KEM.${v}: wrong publicKey modulus`)},w=Object.freeze({...i,seed:64,msg:a,msgRand:a,secretKey:f.bytesLen});return Object.freeze({info:Object.freeze({type:"ml-kem"}),lengths:w,keygen:x=>{let v=x===void 0,E=v?re(d):x,L,N;try{it(E,d,"seed");let g=n.keygen(E.subarray(0,32)),l=g.publicKey;L=g.secretKey,N=o(l);let u=f.encode([L,l,N,E.subarray(32)]);return{publicKey:l,secretKey:u}}finally{L!==void 0&&K(L),N!==void 0&&K(N),v&&K(E)}},getPublicKey:x=>{let[v,E,L,N]=f.decode(x);return Uint8Array.from(E)},encapsulate:(x,v)=>{let E=v===void 0,L=E?re(a):v,N;try{return it(x,i.publicKey,"publicKey"),it(L,a,"message"),y(x,"encapsulate"),N=r.create().update(L).update(o(x)).digest(),{cipherText:n.encrypt(x,L,N.subarray(32,64)),sharedSecret:N.subarray(0,32)}}finally{N!==void 0&&K(N.subarray(32)),E&&K(L)}},decapsulate:(x,v)=>{it(v,f.bytesLen,"secretKey"),it(x,i.cipherText,"cipherText");let E=f.bytesLen-96,L=E+32,N=o(v.subarray(E/2,L));if(!Nt(N,v.subarray(L,L+32)))throw new Error("invalid secretKey: hash check failed");let[g,l,u,h]=f.decode(v),p=n.decrypt(x,g),T=r.create().update(p).update(u).digest(),O=T.subarray(0,32),m=n.encrypt(l,p,T.subarray(32,64)),I=Nt(x,m),R=s.create({dkLen:32}).update(h).update(x).digest();return K(p,m,T.subarray(32),I?R:O),I?O:R},prepare:x=>{it(x,i.publicKey,"publicKey"),y(x,"prepare");let v=An(x),E=o(v),L=n.prepare(v);return Object.freeze({publicKey:v,encapsulate:N=>{let g=N===void 0,l=g?re(a):N,u;try{return it(l,a,"message"),u=r.create().update(l).update(E).digest(),{cipherText:L.encrypt(l,u.subarray(32,64)),sharedSecret:u.subarray(0,32)}}finally{u!==void 0&&K(u.subarray(32)),g&&K(l)}},decapsulate:(N,g)=>{it(g,f.bytesLen,"secretKey"),it(N,i.cipherText,"cipherText");let[l,u,h,p]=f.decode(g);if(!Nt(u,v)||!Nt(h,E))throw new Error("ML-KEM.decapsulate: secretKey does not match prepared publicKey");let T=n.decrypt(N,l),O=r.create().update(T).update(E).digest(),m=O.subarray(0,32),I=L.encrypt(T,O.subarray(32,64)),R=Nt(N,I),D=s.create({dkLen:32}).update(p).update(N).digest();return K(T,I,O.subarray(32),R?D:m),R?m:D},clean:L.clean})}})}function ds(t,e,n){return xt.create({dkLen:t}).update(e).update(new Uint8Array([n])).digest()}var ls={HASH256:$e,HASH512:xr,KDF:xt,XOF:Je,PRF:ds},hs=t=>us({...ls,...t});var Hr=hs(rs[768]);var nn=class{constructor(e,n,o,r){A(this,"blockLen");A(this,"outputLen");A(this,"canXOF",!1);A(this,"padOffset");A(this,"isLE");A(this,"buffer");A(this,"view");A(this,"finished",!1);A(this,"length",0);A(this,"pos",0);A(this,"destroyed",!1);this.blockLen=e,this.outputLen=n,this.padOffset=o,this.isLE=r,this.buffer=new Uint8Array(e),this.view=Ce(this.buffer)}update(e){ae(this),$(e);let{view:n,buffer:o,blockLen:r}=this,s=e.length,c=!1;for(let i=0;i<s;){let f=Math.min(r-this.pos,s-i);if(f===r){let a=Ce(e);for(;r<=s-i;i+=r)this.process(a,i);c=!0;continue}o.set(i===0&&f===s?e:e.subarray(i,i+f),this.pos),this.pos+=f,i+=f,this.pos===r&&(this.process(n,0),this.pos=0,c=!0)}return this.length+=e.length,c&&this.roundClean(),this}digestInto(e){ae(this),Fe(e,this),this.finished=!0;let{buffer:n,view:o,blockLen:r,isLE:s}=this,{pos:c}=this;n[c++]=128,n.fill(0,c),this.padOffset>r-c&&(this.process(o,0),n.fill(0)),er(o,r-8,this.length*8,s),this.process(o,0),this.roundClean();let i=e===n?o:Ce(e),f=this.outputLen,a=f/4,d=this.get();if(f%4||a>d.length)throw new Error("invalid outputLen");for(let y=0;y<a;y++)i.setUint32(4*y,d[y],s)}digest(){let{buffer:e,outputLen:n}=this;this.digestInto(e);let o=e.slice(0,n);return this.destroy(),o}_cloneIntoMeta(e){let{buffer:n,length:o,finished:r,destroyed:s,pos:c}=this;return e.destroyed=s,e.finished=r,e.length=o,e.pos=c,c&&e.buffer.set(n),e}clone(){return this._cloneInto()}};var Ur=Uint32Array.from([1779033703,4089235720,3144134277,2227873595,1013904242,4271175723,2773480762,1595750129,1359893119,2917565137,2600822924,725511199,528734635,4215389547,1541459225,327033209]);var Dr=ze(["0x428a2f98d728ae22","0x7137449123ef65cd","0xb5c0fbcfec4d3b2f","0xe9b5dba58189dbbc","0x3956c25bf348b538","0x59f111f1b605d019","0x923f82a4af194f9b","0xab1c5ed5da6d8118","0xd807aa98a3030242","0x12835b0145706fbe","0x243185be4ee4b28c","0x550c7dc3d5ffb4e2","0x72be5d74f27b896f","0x80deb1fe3b1696b1","0x9bdc06a725c71235","0xc19bf174cf692694","0xe49b69c19ef14ad2","0xefbe4786384f25e3","0x0fc19dc68b8cd5b5","0x240ca1cc77ac9c65","0x2de92c6f592b0275","0x4a7484aa6ea6e483","0x5cb0a9dcbd41fbd4","0x76f988da831153b5","0x983e5152ee66dfab","0xa831c66d2db43210","0xb00327c898fb213f","0xbf597fc7beef0ee4","0xc6e00bf33da88fc2","0xd5a79147930aa725","0x06ca6351e003826f","0x142929670a0e6e70","0x27b70a8546d22ffc","0x2e1b21385c26c926","0x4d2c6dfc5ac42aed","0x53380d139d95b3df","0x650a73548baf63de","0x766a0abb3c77b2a8","0x81c2c92e47edaee6","0x92722c851482353b","0xa2bfe8a14cf10364","0xa81a664bbc423001","0xc24b8b70d0f89791","0xc76c51a30654be30","0xd192e819d6ef5218","0xd69906245565a910","0xf40e35855771202a","0x106aa07032bbd1b8","0x19a4c116b8d2d0c8","0x1e376c085141ab53","0x2748774cdf8eeb99","0x34b0bcb5e19b48a8","0x391c0cb3c5c95a63","0x4ed8aa4ae3418acb","0x5b9cca4f7763e373","0x682e6ff3d6b2b8a3","0x748f82ee5defb2fc","0x78a5636f43172f60","0x84c87814a1f0ab72","0x8cc702081a6439ec","0x90befffa23631e28","0xa4506cebde82bde9","0xbef9a3f7b2c67915","0xc67178f2e372532b","0xca273eceea26619c","0xd186b8c721c0c207","0xeada7dd6cde0eb1e","0xf57d4f7fee6ed178","0x06f067aa72176fba","0x0a637dc5a2c898a6","0x113f9804bef90dae","0x1b710b35131c471b","0x28db77f523047d84","0x32caab7b40c72493","0x3c9ebe0a15c9bebc","0x431d67c49c100d4c","0x4cc5d4becb3e42b6","0x597f299cfc657e2a","0x5fcb6fab3ad6faec","0x6c44198c4a475817"].map(t=>BigInt(t))),ps=Dr[0],xs=Dr[1],Pt=new Uint32Array(80),$t=new Uint32Array(80),kn=class extends nn{constructor(n,o){super(128,n,16,!1);A(this,"Ah",0);A(this,"Al",0);A(this,"Bh",0);A(this,"Bl",0);A(this,"Ch",0);A(this,"Cl",0);A(this,"Dh",0);A(this,"Dl",0);A(this,"Eh",0);A(this,"El",0);A(this,"Fh",0);A(this,"Fl",0);A(this,"Gh",0);A(this,"Gl",0);A(this,"Hh",0);A(this,"Hl",0);this.Ah=o[0]|0,this.Al=o[1]|0,this.Bh=o[2]|0,this.Bl=o[3]|0,this.Ch=o[4]|0,this.Cl=o[5]|0,this.Dh=o[6]|0,this.Dl=o[7]|0,this.Eh=o[8]|0,this.El=o[9]|0,this.Fh=o[10]|0,this.Fl=o[11]|0,this.Gh=o[12]|0,this.Gl=o[13]|0,this.Hh=o[14]|0,this.Hl=o[15]|0}get(){let{Ah:n,Al:o,Bh:r,Bl:s,Ch:c,Cl:i,Dh:f,Dl:a,Eh:d,El:y,Fh:w,Fl:x,Gh:v,Gl:E,Hh:L,Hl:N}=this;return[n,o,r,s,c,i,f,a,d,y,w,x,v,E,L,N]}set(n,o,r,s,c,i,f,a,d,y,w,x,v,E,L,N){this.Ah=n|0,this.Al=o|0,this.Bh=r|0,this.Bl=s|0,this.Ch=c|0,this.Cl=i|0,this.Dh=f|0,this.Dl=a|0,this.Eh=d|0,this.El=y|0,this.Fh=w|0,this.Fl=x|0,this.Gh=v|0,this.Gl=E|0,this.Hh=L|0,this.Hl=N|0}_cloneInto(n){return(n||(n=new this.constructor)).set(...this.get()),this._cloneIntoMeta(n)}process(n,o){for(let u=0;u<16;u++,o+=4)Pt[u]=n.getUint32(o),$t[u]=n.getUint32(o+=4);for(let u=16;u<80;u++){let h=Pt[u-15]|0,p=$t[u-15]|0,T=te(h,p,1)^te(h,p,8)^gn(h,p,7),O=ee(h,p,1)^ee(h,p,8)^mn(h,p,7),m=Pt[u-2]|0,I=$t[u-2]|0,R=te(m,I,19)^Be(m,I,61)^gn(m,I,6),D=ee(m,I,19)^Te(m,I,61)^mn(m,I,6),H=or(O,D,$t[u-7],$t[u-16]),B=sr(H,T,R,Pt[u-7],Pt[u-16]);Pt[u]=B|0,$t[u]=H|0}let{Ah:r,Al:s,Bh:c,Bl:i,Ch:f,Cl:a,Dh:d,Dl:y,Eh:w,El:x,Fh:v,Fl:E,Gh:L,Gl:N,Hh:g,Hl:l}=this;for(let u=0;u<80;u++){let h=te(w,x,14)^te(w,x,18)^Be(w,x,41),p=ee(w,x,14)^ee(w,x,18)^Te(w,x,41),T=w&v^~w&L,O=x&E^~x&N,m=cr(l,p,O,xs[u],$t[u]),I=ir(m,g,h,T,ps[u],Pt[u]),R=m|0,D=te(r,s,28)^Be(r,s,34)^Be(r,s,39),H=ee(r,s,28)^Te(r,s,34)^Te(r,s,39),B=r&c^r&f^c&f,j=s&i^s&a^i&a;g=L|0,l=N|0,L=v|0,N=E|0,v=w|0,E=x|0,{h:w,l:x}=It(d|0,y|0,I|0,R|0),d=f|0,y=a|0,f=c|0,a=i|0,c=r|0,i=s|0;let k=nr(R,H,j);r=rr(k,I,D,B),s=k|0}({h:r,l:s}=It(this.Ah|0,this.Al|0,r|0,s|0)),{h:c,l:i}=It(this.Bh|0,this.Bl|0,c|0,i|0),{h:f,l:a}=It(this.Ch|0,this.Cl|0,f|0,a|0),{h:d,l:y}=It(this.Dh|0,this.Dl|0,d|0,y|0),{h:w,l:x}=It(this.Eh|0,this.El|0,w|0,x|0),{h:v,l:E}=It(this.Fh|0,this.Fl|0,v|0,E|0),{h:L,l:N}=It(this.Gh|0,this.Gl|0,L|0,N|0),{h:g,l}=It(this.Hh|0,this.Hl|0,g|0,l|0),this.set(r,s,c,i,f,a,d,y,w,x,v,E,L,N,g,l)}roundClean(){ue(Pt,$t)}destroy(){this.destroyed=!0,ue(this.buffer),this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0)}},Mn=class extends kn{constructor(){super(64,Ur)}};var Fn=ge(()=>new Mn,Vt(3));/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */var Hn=BigInt(0),Ie=BigInt(1),ys=BigInt(4),Cn=16,qr=128,bs=5,Kr=2**31;function Ne(t){let e=t;if(typeof e!="function")throw new TypeError('"Point" expected constructor, got type='+typeof t);Qt(e.fromAffine,"Point.fromAffine"),Qt(e.fromBytes,"Point.fromBytes"),Qt(e.fromHex,"Point.fromHex"),Ht(e.BASE,"Point.BASE"),Ht(e.ZERO,"Point.ZERO"),ye(e.Fp),ye(e.Fn)}function Pr(t,e){Ne(t),$r(e,t);let n=Ye(t.Fp,e.map(o=>o.Z));return e.map((o,r)=>t.fromAffine(o.toAffine(n[r])))}function gs(t,e,n=1){if(!Number.isSafeInteger(t)||t<n||t>e)throw new Error("invalid window size, expected ["+n+".."+e+"], got W="+t)}function ms(t,e){let n=t*(4*e+128);if(n>Kr)throw new Error("invalid window size: table would need ~"+Math.ceil(n/2**20)+" MiB, max "+Kr/2**20+" MiB")}function ws(t,e){if(t!==void 0){Qt(t,"randomBytes");try{let n=t(e);if(!we(n)||n.length!==e)return}catch{return}return t}}function $r(t,e){me(t,"points"),t.forEach((n,o)=>{if(!(n instanceof e))throw new Error("invalid point at index "+o)})}function Es(t,e,n){if(!Array.isArray(t))throw new Error("array of scalars expected");t.forEach((o,r)=>{if(!(n===void 0?e.isValid(o):Ut(o)&&o<n))throw new Error("invalid scalar at index "+r)})}var Zr=new WeakMap;function jn(t){return Zr.get(t)||1}function Bs(t,e){let n=t.double(),o=[t];for(let r=1;r<e;r++)o.push(o[r-1].add(n));return o}function Ts(t,e){let n=2**e,o=n/2,r=BigInt(n-1),s=[];for(;t>Hn;){let c=0;t&Ie&&(c=Number(t&r),c>=o&&(c-=n),t-=BigInt(c)),s.push(c),t>>=Ie}return s}function Os(t,e,n){let o=2**e,r=o/2,s=BigInt(o-1),c=BigInt(e),i=[];for(let f=0;f<n;f++){let a=Number(t&s);t>>=c,a>r&&(a-=o,t+=Ie),i.push(a)}if(t!==Hn)throw new Error("invalid wnaf");return i}function As(t,e,n){let o=0;for(let s of n)o=Math.max(o,s.length);let r=t;for(let s=o-1;s>=0;s--){s!==o-1&&(r=r.double());for(let c=0;c<n.length;c++){let i=n[c][s];if(i){let f=e[c][Math.abs(i)-1>>1];r=r.add(i<0?f.negate():f)}}}return r}var rn=class{constructor(e,n){A(this,"Point");A(this,"BASE");A(this,"ZERO");A(this,"randomBytes");A(this,"wnafPrecomputes",new WeakMap);A(this,"baseCanBeBlinded");A(this,"bits");Ne(e),this.randomBytes=ws(n,Cn),this.Point=e,this.BASE=e.BASE,this.ZERO=e.ZERO,this.bits=e.Fn.BITS}buildWnafTable(e,n,o){let r=Math.ceil(o/n)+1,s=2**(n-1),c=[],i=e;for(let f=0;f<r;f++){let a=i;for(let d=0;d<s;d++)c.push(a),a=a.add(i);i=c[c.length-1].double()}return{W:n,bits:o,windows:r,comp:c}}wnafCachedCT(e,n){let{W:o,windows:r,comp:s}=e,c=2**(o-1),i=Os(n,o,r),f=this.ZERO,a=this.BASE;for(let d=0;d<r;d++){let y=i[d],w=d*c,x=Math.abs(y)-1,v=s[w];for(let L=1;L<c;L++)v=L===x?s[w+L]:v;let E=v.negate();y===0?a=a.add(s[w]):f=f.add(y<0?E:v)}return{p:f,f:a}}getWnafPrecomputes(e,n,o,r){let s=this.wnafPrecomputes.get(n),c=s?.find(i=>i.W===e&&i.bits===o);return c||(c=this.buildWnafTable(n,e,o),typeof r=="function"&&(c={...c,comp:r(c.comp)}),s||(s=[],this.wnafPrecomputes.set(n,s)),s.push(c)),c}assertPoint(e){if(!(e instanceof this.Point))throw new TypeError('"point" expected Point instance, got type='+typeof e)}validateMulInput(e,n){if(this.assertPoint(e),!yn(n,Ie,this.Point.Fn.ORDER))throw new Error("invalid scalar")}runCT(e,n,o,r){let s=jn(e);return s===1?this.fixedWindowCT(e,n,o):this.wnafCachedCT(this.getWnafPrecomputes(s,e,o,r),n)}mulCT(e,n,o){return this.validateMulInput(e,n),this.runCT(e,n,this.bits,o)}mulCTBlinded(e,n,o){if(this.validateMulInput(e,n),this.randomBytes===void 0)throw new Error("randomBytes is required for scalar blinding");let r=this.Point.Fn.BITS+qr,s=this.randomBytes(Cn);if(!we(s)||s.length!==Cn)throw new Error("randomBytes returned invalid byte array");s[0]=s[0]&63|128;let c=n+De(s)*this.Point.Fn.ORDER;return this.runCT(e,c,r,o)}fixedWindowCT(e,n,o){let r=bs,s=1<<r,c=Jn(r),i=new Array(s);i[0]=this.ZERO;for(let d=1;d<s;d++)i[d]=i[d-1].add(e);let f=Math.ceil(o/r),a=this.ZERO;for(let d=f-1;d>=0;d--){if(d!==f-1)for(let x=0;x<r;x++)a=a.double();let y=Number(n>>BigInt(d*r)&c),w=i[0];for(let x=1;x<s;x++)w=x===y?i[x]:w;a=a.add(w)}return{p:a,f:a}}shouldBlind(e,n){return this.randomBytes===void 0?!1:n===Ie?!0:e!==this.BASE?!1:(this.baseCanBeBlinded===void 0&&(this.baseCanBeBlinded=this.mulUnsafe(this.BASE,this.Point.Fn.ORDER).is0()),this.baseCanBeBlinded)}mulSecret(e,n,o,r){return this.shouldBlind(e,o)?this.mulCTBlinded(e,n,r):this.mulCT(e,n,r)}mulUnsafe(e,n,o){if(this.assertPoint(e),!Ut(n))throw new Error("invalid scalar");let r=jn(e);if(r===1||n>=this.Point.Fn.ORDER)return _s(this.Point,[e],[n],!0);let s=this.getWnafPrecomputes(r,e,this.bits,o);return this.wnafCachedCT(s,n).p}setWindowSize(e,n){this.assertPoint(e),gs(n,this.bits);let o=Math.ceil((this.bits+qr)/n)+1;ms(o*2**(n-1),this.Point.Fp.BYTES),Zr.set(e,n),this.wnafPrecomputes.delete(e)}hasWindowSize(e){return jn(e)!==1}};function _s(t,e,n,o=!1){if(Ne(t),$r(e,t),St(o,"allowOversized"),Es(n,t.Fn,o?t.Fn.ORDER**ys:void 0),e.length!==n.length)throw new Error("arrays of points and scalars must have equal length");let r=e.map(c=>Bs(c,4)),s=n.map(c=>Ts(c,4));return As(t.ZERO,r,s)}function zr(t,e,n){if(e){if(e.ORDER!==t)throw new Error("Field.ORDER must match order: Fp == p, Fn == n");return ye(e),e}else return Ge(t,{isLE:n})}function Yr(t,e,n={},o){if(t!=="weierstrass"&&t!=="edwards")throw new Error('expected curve type "weierstrass" or "edwards"');if(o===void 0&&(o=t==="edwards"),!e||typeof e!="object")throw new Error(`expected valid ${t} CURVE object`);Tt(n);for(let f of["p","n","h"]){let a=e[f];if(!(Ut(a)&&a!==Hn))throw new Error(`CURVE.${f} must be positive bigint`)}let r=zr(e.p,n.Fp,o),s=zr(e.n,n.Fn,o),i=["Gx","Gy","a",t==="weierstrass"?"b":"d"];for(let f of i)if(!r.isValid(e[f]))throw new Error(`CURVE.${f} must be valid field element of CURVE.Fp`);return e=Object.freeze(Object.assign({},e)),{CURVE:e,Fp:r,Fn:s}}function on(t,e){return function(o){let r=t(o);return{secretKey:r,publicKey:e(r)}}}/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */var sn=BigInt(0),cn=BigInt(1),fn=BigInt(2),Ss=BigInt(4),Gr=BigInt(8);function Rs(t,e,n,o){let r=t.sqr(n),s=t.sqr(o),c=t.add(t.mul(e.a,r),s),i=t.add(t.ONE,t.mul(e.d,t.mul(r,s)));return t.eql(c,i)}function Xr(t,e={}){Tt(e,{},{},"extraOpts");let n=e,o=Yr("edwards",t,n,n.FpFnLE),{Fp:r,Fn:s}=o,c=o.CURVE,{h:i}=c;if(Ae(r,c.a)!==1)throw new Error("edwards: CURVE.a must be a square in Fp for complete addition formulas");if(Ae(r,c.d)!==-1)throw new Error("edwards: CURVE.d must be a non-square in Fp for complete addition formulas");Tt(n,{},{uvRatio:"function",randomBytes:"function"});let f=n.randomBytes===void 0?Ee:n.randomBytes,a=fn<<BigInt(r.BYTES*8)-cn;function d(l){if(!r.isOdd)throw new Error("Field does not have .isOdd()");return r.isOdd(l)}let y=n.uvRatio===void 0?(l,u)=>{try{return{isValid:!0,value:r.sqrt(r.div(l,u))}}catch{return{isValid:!1,value:sn}}}:n.uvRatio;if(!Rs(r,c,c.Gx,c.Gy))throw new Error("bad curve params: generator point");let w=r.eql(c.a,r.neg(r.ONE))?l=>r.neg(l):r.eql(c.a,r.ONE)?l=>l:l=>r.mul(c.a,l);function x(l,u,h=!1){let p=h?cn:sn;return Jt("coordinate "+l,u,p,a),u}function v(l){if(!(l instanceof E))throw new Error("EdwardsPoint expected")}let g=class g{constructor(u,h,p,T){A(this,"X");A(this,"Y");A(this,"Z");A(this,"T");this.X=x("x",u),this.Y=x("y",h),this.Z=x("z",p,!0),this.T=x("t",T),Object.freeze(this)}static CURVE(){return c}static fromAffine(u){if(u instanceof g)throw new Error("extended point not allowed");let{x:h,y:p}=u||{};return x("x",h),x("y",p),new g(h,p,r.ONE,r.mul(h,p))}static fromBytes(u,h=!1){let p=r.BYTES,{a:T,d:O}=c;u=Dt(ut(u,p,"point")),St(h,"zip215");let m=Dt(u),I=u[p-1];m[p-1]=I&-129;let R=Mt(m),D=h?a:r.ORDER;Jt("point.y",R,sn,D);let H=r.sqr(R),B=r.sub(H,r.ONE),j=r.sub(r.mulN(O,H),T),{isValid:k,value:q}=y(B,j);if(!k)throw new Error("bad point: invalid y coordinate");let P=d(q),Z=(I&128)!==0;if(!h&&r.is0(q)&&Z)throw new Error("bad point: x=0 and x_0=1");return Z!==P&&(q=r.neg(q)),g.fromAffine({x:q,y:R})}static fromHex(u,h=!1){return g.fromBytes(Vn(u),h)}get x(){return this.toAffine().x}get y(){return this.toAffine().y}precompute(u=6,h=!0){return N.setWindowSize(this,u),h||this.multiply(fn),this}assertValidity(){let u=this,{a:h,d:p}=c;if(u.is0())throw new Error("bad point: ZERO");let{X:T,Y:O,Z:m,T:I}=u,R=r.sqr(T),D=r.sqr(O),H=r.sqr(m),B=r.sqr(H),j=r.mul(R,h),k=r.mul(r.add(j,D),H),q=r.add(B,r.mul(p,r.mul(R,D)));if(!r.eql(k,q))throw new Error("bad point: equation left != right (1)");let P=r.mul(T,O),Z=r.mul(m,I);if(!r.eql(P,Z))throw new Error("bad point: equation left != right (2)")}equals(u){v(u);let{X:h,Y:p,Z:T}=this,{X:O,Y:m,Z:I}=u,R=r.mul(h,I),D=r.mul(O,T),H=r.mul(p,I),B=r.mul(m,T);return r.eql(R,D)&&r.eql(H,B)}is0(){return this.equals(g.ZERO)}negate(){return new g(r.neg(this.X),this.Y,this.Z,r.neg(this.T))}double(){let{X:u,Y:h,Z:p}=this,T=r.sqr(u),O=r.sqr(h),m=r.mul(r.sqr(p),fn),I=w(T),R=r.addN(u,h),D=r.sub(r.subN(r.sqr(R),T),O),H=r.addN(I,O),B=r.subN(H,m),j=r.subN(I,O),k=r.mul(D,B),q=r.mul(H,j),P=r.mul(D,j),Z=r.mul(B,H);return new g(k,q,Z,P)}add(u){v(u);let{d:h}=c,{X:p,Y:T,Z:O,T:m}=this,{X:I,Y:R,Z:D,T:H}=u,B=r.mul(p,I),j=r.mul(T,R),k=r.mul(r.mulN(m,h),H),q=r.mul(O,D),P=r.sub(r.subN(r.mulN(r.addN(p,T),r.addN(I,R)),B),j),Z=r.subN(q,k),tt=r.addN(q,k),rt=r.sub(j,w(B)),yt=r.mul(P,Z),lt=r.mul(tt,rt),Bt=r.mul(P,rt),ot=r.mul(Z,tt);return new g(yt,lt,ot,Bt)}subtract(u){return v(u),this.add(u.negate())}multiply(u){if(!s.isValidNot0(u))throw new RangeError("invalid scalar: expected 1 <= sc < curve.n");let{p:h,f:p}=N.mulSecret(this,u,i,L);return L([h,p])[0]}multiplyUnsafe(u){if(!s.isValid(u))throw new RangeError("invalid scalar: expected 0 <= sc < curve.n");return u===sn?g.ZERO:this.is0()||u===cn?this:N.mulUnsafe(this,u,L)}isSmallOrder(){return this.clearCofactor().is0()}isTorsionFree(){return N.mulUnsafe(this,c.n).is0()}toAffine(u){let h=this,p=u;if(p!=null&&typeof p!="bigint")throw new TypeError('"invertedZ" expected bigint, got type='+typeof p);let{X:T,Y:O,Z:m}=h,I=h.is0();p==null&&(p=I?r.create(Gr):r.inv(m));let R=r.mul(T,p),D=r.mul(O,p),H=r.mul(m,p);if(I)return{x:r.ZERO,y:r.ONE};if(!r.eql(H,r.ONE))throw new Error("invZ was invalid");return{x:R,y:D}}clearCofactor(){return i===cn?this:i===fn?this.double():i===Ss?this.double().double():i===Gr?this.double().double().double():this.multiplyUnsafe(i)}toBytes(){let{x:u,y:h}=this.toAffine(),p=r.toBytes(h);return p[p.length-1]|=d(u)?128:0,p}toHex(){return Wn(this.toBytes())}toString(){return`<Point ${this.is0()?"ZERO":this.toHex()}>`}};A(g,"BASE",new g(c.Gx,c.Gy,r.ONE,r.mul(c.Gx,c.Gy))),A(g,"ZERO",new g(r.ZERO,r.ONE,r.ONE,r.ZERO)),A(g,"Fp",r),A(g,"Fn",s);let E=g,L=l=>Pr(E,l),N=new rn(E,f);return N.bits>=6&&E.BASE.precompute(6),Object.freeze(E.prototype),Object.freeze(E),E}function Wr(t,e,n={}){if(Ne(t),typeof e!="function")throw new Error('"hash" function param is required');let o=e,r=n;Tt(r,{},{adjustScalarBytes:"function",randomBytes:"function",domain:"function",prehash:"function",zip215:"boolean",mapToCurve:"function",toMontgomery:"function",toMontgomerySecret:"function"});let{prehash:s}=r,{BASE:c,Fp:i,Fn:f}=t,a=o.outputLen,d=2*i.BYTES;if(a!==void 0&&(pe(a,"hash.outputLen"),a!==d))throw new Error(`hash.outputLen must be ${d}, got ${a}`);let y=r.randomBytes===void 0?Ee:r.randomBytes,w=r.toMontgomery,x=r.toMontgomerySecret,v=r.adjustScalarBytes===void 0?B=>B:r.adjustScalarBytes,E=r.domain===void 0?(B,j,k)=>{if(St(k,"phflag"),j.length||k)throw new Error("Contexts/pre-hash are not supported");return B}:r.domain;function L(B){return f.create(Mt(B))}function N(B){let j=m.secretKey;ut(B,m.secretKey,"secretKey");let k=ut(o(B),2*j,"hashedSecretKey"),q=v(k.slice(0,j)),P=k.slice(j,2*j),Z=L(q);return{head:q,prefix:P,scalar:Z}}function g(B){let{head:j,prefix:k,scalar:q}=N(B),P=c.multiply(q),Z=P.toBytes();return{head:j,prefix:k,scalar:q,point:P,pointBytes:Z}}function l(B){return g(B).pointBytes}function u(B=Uint8Array.of(),...j){let k=pn(...j);return L(o(E(k,ut(B,void 0,"context"),!!s)))}function h(B,j,k={}){Tt(k,{},{},"options"),B=Dt(ut(B,void 0,"message")),s&&(B=s(B));let{prefix:q,scalar:P,pointBytes:Z}=g(j),tt=u(k.context,q,B),rt=c.multiply(tt).toBytes(),yt=u(k.context,rt,Z,B),lt=f.create(tt+yt*P);if(!f.isValid(lt))throw new Error("sign failed: invalid s");let Bt=pn(rt,f.toBytes(lt));return ut(Bt,m.signature,"result")}let p={zip215:r.zip215};function T(B,j,k,q=p){Tt(q);let{context:P}=q,Z=q.zip215===void 0?!!p.zip215:q.zip215,tt=m.signature;B=ut(B,tt,"signature"),j=ut(j,void 0,"message"),k=ut(k,m.publicKey,"publicKey"),Z!==void 0&&St(Z,"zip215"),s&&(j=s(j));let rt=tt/2,yt=B.subarray(0,rt),lt=Mt(B.subarray(rt,tt)),Bt,ot,b;try{Bt=t.fromBytes(k,Z),ot=t.fromBytes(yt,Z),b=c.multiplyUnsafe(lt)}catch{return!1}if(!Z&&Bt.isSmallOrder())return!1;let M=u(P,yt,k,j);return ot.add(Bt.multiplyUnsafe(M)).subtract(b).clearCofactor().is0()}let O=i.BYTES,m={secretKey:O,publicKey:O,signature:2*O,seed:O};function I(B){return B=B===void 0?y(m.seed):B,ut(B,m.seed,"seed")}function R(B){return we(B)&&B.length===m.secretKey}function D(B,j){try{return!!t.fromBytes(B,j===void 0?p.zip215:j)}catch{return!1}}let H={getExtendedPublicKey:g,randomSecretKey:I,isValidSecretKey:R,isValidPublicKey:D,toMontgomery(B){if(w===void 0)throw new Error("Montgomery conversion is not supported for this curve");return w(t.fromBytes(B))},toMontgomerySecret(B){if(x===void 0)throw new Error("Montgomery conversion is not supported for this curve");return x(B)}};return Object.freeze(m),Object.freeze(H),Object.freeze({keygen:on(I,l),getPublicKey:l,sign:h,verify:T,utils:H,Point:t,lengths:m})}/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */var ce=BigInt(0),At=BigInt(1),an=BigInt(2);function Vr(t,e){return t+e-(e>>At<<At)}function vs(t){let e=BigInt(6)*t;return(n,o,r)=>{let s=o+r,i=((e+r-o)*n+o)%t;return{x_2:i,x_3:s-i}}}function Ls(t){return Tt(t,{P:"bigint",type:"string",adjustScalarBytes:"function",powPminus2:"function"},{randomBytes:"function",scalarMultBase:"function"}),Object.freeze({...t})}function Qr(t){let e=Ls(t),{P:n,type:o,adjustScalarBytes:r,powPminus2:s,randomBytes:c}=e,i=e.scalarMultBase,f=o==="x25519";if(!f&&o!=="x448")throw new Error("invalid type");let a=c===void 0?Ee:c,d=f?255:448,y=vs(n),w=f?32:56,x=BigInt(f?9:5),v=BigInt(f?121665:39081),E=f?an**BigInt(254):an**BigInt(447),L=f?BigInt(8)*(an**BigInt(251)-At):BigInt(4)*(an**BigInt(445)-At),N=E+L+At,g=k=>G(k,n),l=u(x);function u(k){return qe(g(k),w)}function h(k){let q=Dt(ut(k,w,"uCoordinate"));return f&&(q[31]&=127),g(Mt(q))}function p(k){return Mt(r(Dt(ut(k,w,"scalar"))))}let T=new Set(f?[ce,At,n-At,BigInt("325606250916557431795983626356110631294008115727848805560023387167927233504"),BigInt("39382357235489614581723060781553021112529911719440698176882885853963445705823")]:[ce,At,n-At]);function O(k,q){let P=h(q);if(T.has(P))throw new Error("invalid private or public key received");let Z=D(P,p(k));if(Z===ce)throw new Error("invalid private or public key received");return u(Z)}function m(k){if(i===void 0)return O(k,l);let q=p(k);Jt("scalar",q,E,N);let P=g(i(q));if(P===ce)throw new Error("invalid private or public key received");return u(P)}let I=m,R=O;function D(k,q){Jt("u",k,ce,n),Jt("scalar",q,E,N);let P=q,Z=k,tt=At,rt=ce,yt=k,lt=At,Bt=P^P>>At;for(let M=BigInt(d-1);M>=ce;M--){let S=Vr(n,Bt>>M);({x_2:tt,x_3:yt}=y(S,tt,yt)),{x_2:rt,x_3:lt}=y(S,rt,lt);let _=tt+rt,F=g(_*_),C=tt-rt,z=g(C*C),J=F-z,ft=yt+lt,at=yt-lt,st=g(at*_),ct=g(ft*C),wt=st+ct,et=st-ct;yt=g(wt*wt),lt=g(Z*g(et*et)),tt=g(F*z),rt=g(J*(F+g(v*J)))}let ot=Vr(n,P);({x_2:tt,x_3:yt}=y(ot,tt,yt)),{x_2:rt,x_3:lt}=y(ot,rt,lt);let b=s(rt);return g(tt*b)}let H={secretKey:w,publicKey:w,seed:w},B=k=>(k=k===void 0?a(w):k,ut(k,H.seed,"seed"),k),j={randomSecretKey:B};return Object.freeze(H),Object.freeze(j),Object.freeze({keygen:on(B,I),getSharedSecret:R,getPublicKey:I,scalarMult:O,scalarMultBase:m,utils:j,GuBytes:l.slice(),lengths:H})}/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */var Jr=BigInt(0),Un=BigInt(1),to=BigInt(2),Is=BigInt(3),Ns=BigInt(5),ks=BigInt(8),un=BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffed"),Ms={p:un,n:BigInt("0x1000000000000000000000000000000014def9dea2f79cd65812631a5cf5d3ed"),h:ks,a:BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffec"),d:BigInt("0x52036cee2b6ffe738cc740797779e89800700a4d4141d8ab75eb4dca135978a3"),Gx:BigInt("0x216936d3cd6e53fec0a4e231fdd6dc5c692cc7609525a7b2c9562d608f25d51a"),Gy:BigInt("0x6666666666666666666666666666666666666666666666666666666666666658")};function ro(t){let e=BigInt(10),n=BigInt(20),o=BigInt(40),r=BigInt(80),s=un,i=t*t%s*t%s,f=Ot(i,to,s)*i%s,a=Ot(f,Un,s)*t%s,d=Ot(a,Ns,s)*a%s,y=Ot(d,e,s)*d%s,w=Ot(y,n,s)*y%s,x=Ot(w,o,s)*w%s,v=Ot(x,r,s)*x%s,E=Ot(v,r,s)*x%s,L=Ot(E,e,s)*d%s;return{pow_p_5_8:Ot(L,to,s)*t%s,b2:i}}function Dn(t){return t[0]&=248,t[31]&=127,t[31]|=64,t}var eo=BigInt("19681161376707505956807079304988542015446066515923890162744021073123829784752");function Fs(t,e){let n=un,o=G(e*e*e,n),r=G(o*o*e,n),s=ro(t*r).pow_p_5_8,c=G(t*o*s,n),i=G(e*c*c,n),f=c,a=G(c*eo,n),d=i===t,y=i===G(-t,n),w=i===G(-t*eo,n);return d&&(c=f),(y||w)&&(c=a),_r(c,n)&&(c=G(-c,n)),{isValid:d||y,value:c}}var ke=Xr(Ms,{uvRatio:Fs}),no=ke.Fp;function Cs(t){let{y:e}=t;return no.toBytes(no.div(Un+e,Un-e))}function js(t){let e=ke.Fp.BYTES;return $(t,e),Dn(Fn(t.subarray(0,e))).subarray(0,e)}function Hs(t){return Wr(ke,Fn,Object.assign({adjustScalarBytes:Dn,toMontgomery:Cs,toMontgomerySecret:js,zip215:!0},t))}var oo=Hs({});var so=(()=>{let t=un,e=n=>{let{pow_p_5_8:o,b2:r}=ro(n);return G(Ot(o,Is,t)*r,t)};return Qr({P:t,type:"x25519",powPminus2:e,adjustScalarBytes:Dn,scalarMultBase:n=>{let o=G(n,ke.Fn.ORDER);if(o===Jr)return Jr;let r=ke.BASE.multiply(o);return G((r.Z+r.Y)*e(G(r.Z-r.Y,t)),t)}})})();globalThis.NOBLE_MLDSA65=jr;globalThis.NOBLE={ml_kem768:Hr,x25519:so,ed25519:oo,sha3_256:$e};})();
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
// Secret-scalar operations (X25519, Ed25519 signing, ML-KEM) run in @noble/curves / @noble/post-quantum (audited, vendored above):
// the previous hand-written BigInt versions branched on secret bits and were not constant-time.
function x25519(k, u) {
  try { return NOBLE.x25519.getSharedSecret(Uint8Array.from(k), Uint8Array.from(u)); }
  catch (_) { return new Uint8Array(32); } // low-order / invalid point → all-zero output, rejected by dh()
}
const BASE = (() => { const b = new Uint8Array(32); b[0] = 9; return b; })();
const pubFromPriv = (sk) => NOBLE.x25519.getPublicKey(Uint8Array.from(sk));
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

// ───────────────────────── ML-KEM-768 (NIST FIPS 203) — @noble/post-quantum (vendored above) ─────────────────────────
// Same API as src/mlkem768.js. Cross-checked byte-for-byte against OpenSSL ML-KEM-768 by test/app.test.js.
const MLKEM = (() => {
  const K = NOBLE.ml_kem768, EK_BYTES = 1184, DK_BYTES = 2400, CT_BYTES = 1088, SS_BYTES = 32, SEED_BYTES = 64;
  /** FIPS 203 §7.2 encapsulation-key check: length and every 12-bit coefficient < q = 3329 (noble does not re-check this). */
  function checkEncapsulationKey(ek) {
    if (!(ek instanceof Uint8Array) || ek.length !== EK_BYTES) throw new Error('ML-KEM-768: bad encapsulation key length');
    for (let i = 0; i < 1152; i += 3) {
      const c0 = ek[i] | ((ek[i + 1] & 15) << 8), c1 = (ek[i + 1] >> 4) | (ek[i + 2] << 4);
      if (c0 >= 3329 || c1 >= 3329) throw new Error('ML-KEM-768: encapsulation key is not canonical');
    }
  }
  const keygenFromSeed = (seed) => { if (seed.length !== SEED_BYTES) throw new Error('ML-KEM-768: seed must be 64 bytes'); return K.keygen(Uint8Array.from(seed)); };
  const keygen = () => K.keygen();
  const encapsulate = (ek) => { checkEncapsulationKey(ek); const r = K.encapsulate(ek); return { cipherText: r.cipherText, sharedSecret: r.sharedSecret }; };
  const decapsulate = (dk, ct) => { if (!ct || ct.length !== CT_BYTES) throw new Error('ML-KEM-768: bad ciphertext length'); return K.decapsulate(ct, dk); };
  const checkDecapsulationKey = (dk) => { if (!(dk instanceof Uint8Array) || dk.length !== DK_BYTES) throw new Error('ML-KEM-768: bad decapsulation key length'); };
  return { keygen, keygenFromSeed, encapsulate, decapsulate, checkEncapsulationKey, checkDecapsulationKey, EK_BYTES, DK_BYTES, CT_BYTES, SS_BYTES, SEED_BYTES, sha3_256: (x) => NOBLE.sha3_256(x) };
})();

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
  const publicKey = NOBLE.ed25519.getPublicKey(seed);
  const sign = (msg) => NOBLE.ed25519.sign(Uint8Array.from(msg), seed);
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
function sealEnvelope(body, skS, contact, opts = {}) { return sealEnvelopeEx(body, skS, contact, opts).packet; }
/** Same as sealEnvelope, but also returns the raw binary frame (for showing “how it looks encrypted”). */
function sealEnvelopeEx(body, skS, contact, { peerSigH = null, includePk = true } = {}) {
  const sid = sigIdOf(skS), inner = { v: 1, ...body }, json = JSON.stringify(inner);
  const sig = hybridSign(sid, envelopeSigMsg(pubFromPriv(skS), contact.route.x, json, sid.h, peerSigH));
  const seal = (withPk) => encryptPacketPQ(JSON.stringify({ ...inner, a: { h: b64u(sid.h), ...(withPk ? { p: b64u(sid.pk) } : {}), ...(peerSigH ? { k: b64u(peerSigH) } : {}), s: b64u(sig) } }), skS, contact.route);
  let r = seal(includePk);
  if (includePk && enc8.encode(r.packet).length > ENVELOPE_MAX_BYTES) r = seal(false); // long text: drop the key (recipient may have it pinned)
  if (enc8.encode(r.packet).length > ENVELOPE_MAX_BYTES) throw new Error('message too long');
  return { packet: r.packet, frame: r.frame };
}
/** Open an envelope with my sk → { body, senderPub, sender, sig } (throws if not for me / tampered).
 *  sig = null (unsigned, legacy) | { ok: true|false|null, h, pk, ackMine } — ok null = signer key unknown (pk omitted and not pinned);
 *  pkOf(hHex) → pinned public key blob (b64u) for a key id, if any. */
function openEnvelope(packet, sk, { pkOf = null } = {}) {
  const r = openAny(packet, sk); const body = JSON.parse(r.text);
  if (!body || body.v !== 1 || (body.k !== 'msg' && body.k !== 'cheque' && body.k !== 'ses' && body.k !== 'inh' && body.k !== 'inhw')) throw new Error('envelope');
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
  if (!res.ok) throw Object.assign(new Error(j.error || `relay HTTP ${res.status}`), { status: res.status }); return j;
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

/** Worth retrying: network hiccup, rate limit, relay/RPC 5xx, stale blockhash or a slow confirmation. Coded errors (EMPTY, SPONSOR_OUT) and rule refusals (24 h limit) are final. */
const isTransientErr = (e) => !(e && e.code) && ((e && (e.status >= 500 || e.status === 429)) || /Failed to fetch|NetworkError|Load failed|fetch failed|network|timeout|timed out|429|HTTP 5\d\d|relay HTTP|relay offline|blockhash|confirmation timeout|ECONN|ETIMEDOUT/i.test(String((e && e.message) || e)));
/** Reliable test tokens: (1) the fee-sponsored tap, retried with exponential backoff on transient errors (a transaction that landed
 *  despite an error is detected through the balance); (2) if sponsoring is used up or the tap stays unreachable: the user-paid tap
 *  when the fee key has SOL, or a public RPC airdrop first (usually closed on devnet, tried once) and then the user-paid tap.
 *  onAttempt({ via, n, of }) reports progress. Throws the first error (code kept: SPONSOR_OUT / EMPTY) so the UI can show the manual fallback. */
async function requestTokensResilient(kp, vault = null, { tries = 3, base = 1200, onAttempt = () => {} } = {}) {
  const have = async () => { try { return (await getBalances(vault || kp.address)).valk; } catch (_) { return null; } };
  const v0 = await have(); let first = null;
  for (let i = 0; i < tries; i++) {
    onAttempt({ via: 'sponsored', n: i + 1, of: tries });
    try { return await requestSponsored(kp, vault); }
    catch (e) {
      first ||= e;
      const v1 = await have(); if (v0 != null && v1 != null && v1 > v0) return { signature: '', amount: v1 - v0, drip: 0n, sponsored: true, landed: true };
      if (!isTransientErr(e) || i === tries - 1) break;
      await APP.sleep(base * 2 ** i);
    }
  }
  if (first && first.code !== 'SPONSOR_OUT' && !isTransientErr(first)) throw first; // EMPTY / limits: another path would hit the same wall
  try {
    let fee = 0n; try { fee = (await getBalances(kp.address)).lamports; } catch (_) {}
    if (fee < 2500000n) { onAttempt({ via: 'airdrop', n: 1, of: 1 }); const res = await APP.fetch(APP.rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'requestAirdrop', params: [kp.address, 1000000000] }) }); // one quick shot, no 429 backoff: devnet usually answers 410/429 here
      const j = res.ok ? await res.json() : {}; if (!j.result) throw new Error('airdrop unavailable'); await confirmSig(j.result, 20000); }
    for (let i = 0; i < 2; i++) {
      onAttempt({ via: 'user-paid', n: i + 1, of: 2 });
      try { return await requestFaucet(kp); } catch (e) { if (!isTransientErr(e) || i === 1) throw e; await APP.sleep(base * 2 ** i); }
    }
  } catch (_) { /* fall through: report the original reason */ }
  throw first || new Error('no test token source answered');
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

// ── Ephemeral quantum sessions (per chat, off-chain; MVP, unaudited) ──
// Handshake (inside the normal identity-signed, PQ-encrypted envelope): initiator A sends a fresh X25519 key EA and a fresh
// ML-KEM-768 encapsulation key ekA; responder B answers with a fresh X25519 key EB and an ML-KEM ciphertext ct to ekA.
// root‖chainAB‖chainBA = HKDF(ssX ‖ ssM, salt = transcript hash ‖ previous root, "valknet/eph/v1/root").
// Every message advances a symmetric hash ratchet (mk = HMAC(ck,1), ck' = HMAC(ck,2)), so old message keys are gone (forward secrecy).
// Rotation = a new handshake with ep+1 that also mixes the previous root. Runes = 6 Elder Futhark runes of the transcript hash.
const SES_INFO_ROOT = enc8.encode('valknet/eph/v1/root'), SES_INFO_MK = enc8.encode('valknet/eph/v1/msg'), SES_TR = enc8.encode('valknet/eph/v1/transcript');
const SES_RUNE_TAG = enc8.encode('valknet-session-runes-v1'), SES_RUNES = 6, SES_MAX_SKIP = 200, SES_ROTATE_EVERY = 50;
const sesHex = (h) => { if (typeof h !== 'string' || h.length % 2 || /[^0-9a-f]/.test(h)) throw new Error('session state'); return Uint8Array.from(h.match(/../g) || [], (x) => parseInt(x, 16)); };
const sesTranscript = (sid, ep, EA, ekA, EB, ct) => sha256(cat(SES_TR, enc8.encode(sid + ':' + ep + ':'), EA, sha256(ekA), EB, sha256(ct)));
function sesEpoch(role, ep, th, ssX, ssM, prevRoot) {
  const o = hkdf(cat(ssX, ssM), cat(th, prevRoot || new Uint8Array(0)), SES_INFO_ROOT, 96), ab = o.slice(32, 64), ba = o.slice(64, 96);
  return { ep, role, th: hexOf(th), root: hexOf(o.slice(0, 32)), cs: hexOf(role === 'A' ? ab : ba), cr: hexOf(role === 'A' ? ba : ab), ns: 0, nr: 0, skip: {} };
}
function sesPending(sid, ep) {
  const e = rnd(32), kem = MLKEM.keygen(), EA = pubFromPriv(e);
  return { pend: { ep, e: hexOf(e), dk: hexOf(kem.secretKey), EA: hexOf(EA), ek: hexOf(kem.publicKey) }, wire: { t: 'init', sid, ep, x: b64u(EA), ek: b64u(kem.publicKey) } };
}
/** Start a new session: returns { state, wire } — send wire to the peer. */
function sesNew(sid = hexOf(rnd(16))) { const p = sesPending(sid, 0); return { state: { sid, cur: null, prev: null, pend: p.pend, created: Date.now() }, wire: p.wire }; }
/** Rotate: a fresh hybrid handshake on top of the current root (ep + 1). */
function sesRotate(state) { if (!state || !state.cur) throw new Error('no active session'); const p = sesPending(state.sid, state.cur.ep + 1); state.pend = p.pend; return p.wire; }
/** Responder side of a handshake. Returns { state, wire } or null when the init is stale / loses a simultaneous rotation. */
function sesAccept(state, w) {
  if (!w || w.t !== 'init' || !/^[0-9a-f]{32}$/.test(w.sid || '') || !Number.isInteger(w.ep) || w.ep < 0) throw new Error('session init');
  const EA = b64uDec(w.x), ekA = b64uDec(w.ek); if (EA.length !== 32) throw new Error('session init');
  if (state && state.sid !== w.sid && state.pend && !state.cur && state.sid < w.sid) return null; // both started at once: smaller sid wins
  let st = state && state.sid === w.sid ? state : null;
  if (!st) { if (w.ep !== 0) return null; st = { sid: w.sid, cur: null, prev: null, pend: null, created: Date.now() }; }
  else if (st.cur ? w.ep !== st.cur.ep + 1 : w.ep !== 0) return null;
  if (st.pend && st.pend.ep === w.ep) { if (st.pend.EA < hexOf(EA)) return null; st.pend = null; } // simultaneous start: smaller EA initiates
  const e = rnd(32), EB = pubFromPriv(e), { cipherText: ct, sharedSecret: ssM } = MLKEM.encapsulate(ekA), ssX = dh(e, EA); e.fill(0);
  const th = sesTranscript(st.sid, w.ep, EA, ekA, EB, ct), next = sesEpoch('B', w.ep, th, ssX, ssM, st.cur ? sesHex(st.cur.root) : null);
  ssX.fill(0); ssM.fill(0); st.prev = st.cur; st.cur = next;
  return { state: st, wire: { t: 'acc', sid: st.sid, ep: w.ep, x: b64u(EB), ct: b64u(ct) } };
}
/** Initiator side: finish the handshake with the peer's 'acc'. Returns true when a new epoch became active. */
function sesFinish(state, w) {
  if (!state || !w || w.t !== 'acc' || w.sid !== state.sid || !state.pend || state.pend.ep !== w.ep) return false;
  const p = state.pend, EB = b64uDec(w.x), ct = b64uDec(w.ct); if (EB.length !== 32) throw new Error('session acc');
  const ssX = dh(sesHex(p.e), EB), ssM = MLKEM.decapsulate(sesHex(p.dk), ct);
  const th = sesTranscript(state.sid, p.ep, sesHex(p.EA), sesHex(p.ek), EB, ct);
  const next = sesEpoch('A', p.ep, th, ssX, ssM, state.cur ? sesHex(state.cur.root) : null);
  ssX.fill(0); ssM.fill(0); state.prev = state.cur; state.cur = next; state.pend = null; return true;
}
const sesStep = (ck) => ({ mk: hmac(ck, Uint8Array.of(1)), ck: hmac(ck, Uint8Array.of(2)) });
const sesAad = (sid, ep, n, th) => cat(enc8.encode('valknet/eph/v1/' + sid + ':' + ep + ':' + n), sesHex(th));
/** Encrypt one message with the next ratchet key (mutates state). */
function sesEncrypt(state, text) {
  const E = state && state.cur; if (!E) throw new Error('no active session');
  const { mk, ck } = sesStep(sesHex(E.cs)), n = E.ns; E.cs = hexOf(ck); E.ns = n + 1;
  const c = seal(kdf(mk, new Uint8Array(0), SES_INFO_MK), sesAad(state.sid, E.ep, n, E.th), enc8.encode(String(text))); mk.fill(0);
  return { t: 'm', sid: state.sid, ep: E.ep, n, c: b64u(c) };
}
/** Decrypt a session message (handles out-of-order delivery up to SES_MAX_SKIP; state changes only on success). */
function sesDecrypt(state, w) {
  if (!state || !w || w.t !== 'm' || w.sid !== state.sid) throw new Error('unknown session');
  const which = state.cur && state.cur.ep === w.ep ? 'cur' : state.prev && state.prev.ep === w.ep ? 'prev' : null;
  if (!which || !Number.isInteger(w.n) || w.n < 0) throw new Error('unknown session epoch');
  const E = structuredCloneSafe(state[which]); let mk;
  if (E.skip[w.n]) { mk = sesHex(E.skip[w.n]); delete E.skip[w.n]; }
  else {
    if (w.n < E.nr) throw new Error('replayed or expired message key');
    if (w.n - E.nr > SES_MAX_SKIP) throw new Error('too many skipped messages');
    let ck = sesHex(E.cr);
    while (E.nr < w.n) { const s = sesStep(ck); E.skip[E.nr] = hexOf(s.mk); ck = s.ck; E.nr++; }
    const s = sesStep(ck); mk = s.mk; E.cr = hexOf(s.ck); E.nr = w.n + 1;
    const ks = Object.keys(E.skip); if (ks.length > SES_MAX_SKIP) for (const k of ks.sort((a, b) => a - b).slice(0, ks.length - SES_MAX_SKIP)) delete E.skip[k];
  }
  const text = dec8.decode(open(kdf(mk, new Uint8Array(0), SES_INFO_MK), sesAad(state.sid, E.ep, w.n, E.th), b64uDec(w.c))); mk.fill(0);
  state[which] = E; return text;
}
const structuredCloneSafe = (o) => JSON.parse(JSON.stringify(o));
/** 6 Elder Futhark runes of the current transcript (public keys only): equal on both sides, change on every rotation. */
function sesRunes(state) { return state && state.cur ? encodeFuthark24(sha256(cat(SES_RUNE_TAG, sesHex(state.cur.th))), SES_RUNES) : ''; }
const sesNeedsRotate = (state) => !!(state && state.cur && !state.pend && state.cur.ns > 0 && state.cur.ns % SES_ROTATE_EVERY === 0);
/** Burn: drop every key, chain and skipped key from the object (JS strings can't be zeroised in place; references are removed). */
function sesBurn(state) { if (state && typeof state === 'object') { for (const k of Object.keys(state)) delete state[k]; state.burned = true; } return null; }


// ── Quantum Legacy (dead man's switch) ──
// The owner seals one envelope per heir (hybrid X25519 + ML-KEM-768, hybrid-signed Ed25519 + ML-DSA-65, like every chat envelope)
// plus two warning envelopes to themself, and hands only that ciphertext to the relay in a request hybrid-signed with the identity
// signing key. Heartbeats / edits / cancel are signed the same way; the relay checks them against the registered key (relay/legacy-core.mjs).
const LEGACY_PERIODS = [7, 30, 90, 180], LEGACY_MSG_MAX = 2000;
const legacySigText = (op, h, ts, bh) => 'valknet/legacy/v1|' + op + '|' + h + '|' + ts + '|' + bh;
/** Signed owner request { op, h, ts, sig, pk?, p? } (pk + payload only for 'set'). */
function legacyReq(sk, op, p = null, ts = Date.now()) {
  const sid = sigIdOf(sk), h = hexOf(sid.h), body = op === 'set' ? p : null;
  const bh = hexOf(sha256(enc8.encode(JSON.stringify(body))));
  const sig = hybridSign(sid, enc8.encode(legacySigText(op, h, ts, bh)));
  return { op, h, ts, sig: b64u(sig), ...(op === 'set' ? { pk: b64u(sid.pk), p } : {}) };
}
/** Build the signed 'set' request: heirs = parsed contacts (1–3); vault = { sk, pos } to hand over vault access, or null (message only). */
function legacyBuild(sk, heirs, { days, message = '', vault = null, from, name = '', ts = Date.now() } = {}) {
  if (!LEGACY_PERIODS.includes(days)) throw new Error('period must be 7, 30, 90 or 180 days');
  if (!Array.isArray(heirs) || heirs.length < 1 || heirs.length > 3) throw new Error('Choose 1 to 3 heirs');
  const msg = String(message || '').slice(0, LEGACY_MSG_MAX); if (!msg && !vault) throw new Error('Write a message or include vault access');
  const me = myContact(sk), f = from || me.id;
  const body = { k: 'inh', f, ts, days, name: String(name || '').slice(0, 64), msg, ...(vault ? { vault: { sk: String(vault.sk), pos: Number(vault.pos) || 1 } } : {}) };
  const heirsOut = heirs.map((c) => ({ mbox: c.mbox, data: sealEnvelope(body, sk, c) }));
  const warn = (d) => sealEnvelope({ k: 'inhw', f, ts, d, days, n: b64u(rnd(8)) }, sk, me);
  return legacyReq(sk, 'set', { days, owner: me.mbox, heirs: heirsOut, warn: { ...(days > 7 ? { d7: warn(7) } : {}), d1: warn(1) } }, ts);
}
const legacyCall = (req) => relayJson('/api/legacy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(req) });

if (typeof globalThis !== 'undefined') globalThis.VALK = {
  LEGACY_PERIODS, LEGACY_MSG_MAX, legacySigText, legacyReq, legacyBuild, legacyCall,
  sesNew, sesRotate, sesAccept, sesFinish, sesEncrypt, sesDecrypt, sesRunes, sesBurn, sesNeedsRotate, SES_RUNES, SES_MAX_SKIP, SES_ROTATE_EVERY,
  APP, ALPHABET, encodeWithChecksum, decodeWithChecksum, sha256, sha512, hkdf, pubFromPriv, dh, addrOf, secretOf, secretFrom, fingerprint, rnd, cat, eq, hexOf,
  FUTHARK24, RUNE_FP_TAG, RUNE_FP_SELF_TAG, RUNE_FP_LEN, encodeFuthark24, formatRuneFp, parseRuneFp, partyKeyBlob, runeFingerprint, selfRuneFingerprint,
  MLKEM, pqIdOf, pqAddrOf, parsePQAddr, encryptPacketPQ, openAny, encryptPacket, metaOf, metaPQOf, parseMetaPQ, stealthCreate, stealthCreatePQ, stealthDerive, stealthDerivePQ,
  b64std, buildNote, parseNote, toBase, fromBase, b58enc, b58dec, isSolAddr, edKeypair, parseSolanaSecret, isOnCurve, findPDA, ataOf, IX, compileMessage, signTx, b64std,
  rpc, getBalances, confirmSig, sendIxs, airdrop, sendSol, sendValkPublic, stealthFundIxs, stealthSend, stealthOpenNote, stealthClaim, explorerTx, explorerAddr,
  requestFaucet, requestSponsored, requestTokensResilient, isTransientErr, sponsoredFaucetIxs, FAUCET_DRIP, FAUCET_MIN_SOL, parseLink, makeLink, parseScannedText, mailboxOf, contactIdOf, parseContact, myContact, sealEnvelope, openEnvelope, verifySender, relayPost, relayFetch, dirPut, dirGet, sendEnvelope, sealEnvelopeEx,
  clampRelayExp, purgeExpiredMsgs, CHAT_TTL, RELAY_MAX_TTL_MS, edVerify, edDecode, REGISTRY_PUB, REGISTRY_URLS, normRelayUrl, relayKey, relayPool, pickRelays, relayPostAt, relayPostDirect, relayPostMulti, relayFetchMulti, packetHash, hopCall, hopKeyOf, hopEntryFor,
  SWAP_CONFIG, swapNet, swapTokenOf, swapQuote, claimBase, parseSwapRequest, swapRequestMessage, claimIxs, swapIxs, faucetValkAta, decodeLegacyMessage, verifyFeePayerMessage, feePayerPayIxs, sendValkFeeInValk, swapInfo, requestTestToken, swapToValk, signSerializedTx, accountExists,
  vaultExec, vaultRun, vaultFindPositionHint, ixToJson, ixFromJson, winterWithdrawIx, winterCloseIx, mainVaultOf, ensureMainVault, mainVaultBalances, vaultRent, migrateToVault, topUpFeeKey, vaultPay, appSend, vaultWarm, lockKeyFrom, sealJson, openJson, isLockBlob, lockWithPassword, unlockWithPassword, LOCK_ITER, vaultWithdrawExternal, VAULT_RENT, FEE_TARGET, FEE_LOW,
  WINTER_PROGRAM, VAULT_GAS_LAMPORTS, VAULT_GAS_SELF, wotsChain, WOTS_N, WOTS_SIG_LEN, wotsKey, wotsSign, wotsRecover, wotsVerify, wotsMerklize, wotsSteps, vaultOf, vaultKeyAt, vaultPda, vaultInitIx, vaultAdvanceIx, vaultTokenTransfer, vaultCloseToken, vaultAccount, vaultTokenBalance, vaultFindPosition, stealthSendVault, vaultClaim, vaultStatus,
  MLDSA, REGISTRY_PQ_HASH, sigIdOf, sigPkHash, hybridSign, hybridVerify, envelopeSigMsg, SIGPK_LEN, HSIG_LEN, b64u, b64uDec, RUNE_FP_TAG2,
  receiptKey, makeReceipt, verifyReceipt, receiptMessage, epochOf, EPOCH_MS, sendReceipts, verifyRegistry, loadRegistry, relayCheck, dirPutAll, dirGetAny, unhex, VALK_MINT, TOKEN22, DEVNET_RPC, GAS_LAMPORTS, META_PQ, PQ_MAGIC,
};
