(function(){
let A='70,120,225',L='150,185,240';const TAU=Math.PI*2;
const rg=(c,a)=>`rgba(${c},${a})`;
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k)).join();
const line=(c,x1,y1,x2,y2)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()};
function base(c,w,h,k){const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.hypot(w,h)*.62);g.addColorStop(0,'#eff3f9');g.addColorStop(1,k?'#b9cae0':'#d2dbe8');c.fillStyle=g;c.fillRect(0,0,w,h)}

const lrInit=s=>(w,h)=>{const cv=document.createElement('canvas');cv.width=Math.ceil(w/s);cv.height=Math.ceil(h/s);const cx=cv.getContext('2d');return{cv,cx,im:cx.createImageData(cv.width,cv.height)}};
const lrDraw=(c,P,w,h,f)=>{const W=P.cv.width,H=P.cv.height,d=P.im.data;P.asp=W/H;for(let y=0,o=0;y<H;y++)for(let x=0;x<W;x++,o+=4){f(x/H,y/H,d,o);d[o+3]=255}P.cx.putImageData(P.im,0,0);c.drawImage(P.cv,0,0,w,h)};
const col=(d,o,v,a,b)=>{d[o]=a[0]+(b[0]-a[0])*v;d[o+1]=a[1]+(b[1]-a[1])*v;d[o+2]=a[2]+(b[2]-a[2])*v};
const BG=[
['Нейросеть',(c,w,h,t,dt,P)=>{base(c,w,h);for(const p of P){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<0||p.x>w)p.vx*=-1;if(p.y<0||p.y>h)p.vy*=-1}
 c.lineWidth=1;for(let i=0;i<P.length;i++){const a=P[i];for(let j=i+1;j<P.length;j++){const b=P[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<120){c.strokeStyle=rg(A,(1-d/120)*.5);line(c,a.x,a.y,b.x,b.y)}}c.fillStyle=rg(A,.8);c.beginPath();c.arc(a.x,a.y,2.2,0,TAU);c.fill()}},
 (w,h)=>Array.from({length:Math.min(160,Math.round(w*h/9000))},()=>({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*40,vy:(Math.random()-.5)*40}))],
['Тоннель',(c,w,h,t)=>{base(c,w,h,1);const cx=w/2,cy=h/2,m=Math.hypot(w,h);c.lineWidth=2;
 for(let k=0;k<14;k++){const p=(t*.18+k/14)%1,s=Math.pow(p,2.2)*m*.9+4;c.save();c.translate(cx,cy);c.rotate(t*.15+p*.8);c.strokeStyle=rg(A,Math.sin(p*Math.PI)*.6);c.beginPath();c.roundRect(-s/2,-s/2,s,s,s*.14);c.stroke();c.restore()}}],
['Шёлк',(c,w,h,t)=>{base(c,w,h);const n=16;
 for(let k=0;k<n;k++){const y0=h*(k/(n-1))*1.05-h*.02,am=h*(.035+.008*(k%4)),f=x=>y0+Math.sin(x*.006+t*.45+k*.7)*am+Math.sin(x*.014-t*.3+k*1.3)*am*.55;
 const g=c.createLinearGradient(0,y0-am,0,y0+h*.18);g.addColorStop(0,rg(k%2?L:A,.2));g.addColorStop(1,rg(L,0));c.fillStyle=g;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+8;x+=8)c.lineTo(x,f(x));c.lineTo(w+8,h);c.fill();
 c.strokeStyle='rgba(255,255,255,.65)';c.lineWidth=1.2;c.beginPath();for(let x=0;x<=w+8;x+=8)x?c.lineTo(x,f(x)):c.moveTo(x,f(x));c.stroke()}}],
['Капли',(c,w,h,t,dt,P)=>{base(c,w,h);if(Math.random()<dt*.9)P.d.push({x:Math.random()*w,y:Math.random()*h,t:0});P.d=P.d.filter(q=>(q.t+=dt)<4);const s=24;
 for(let y=s/2;y<h+s;y+=s)for(let x=s/2;x<w+s;x+=s){let ox=0,oy=0,l=0;for(const q of P.d){const dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy)+.01,ph=d-q.t*140,e=Math.exp(-ph*ph/700)*Math.exp(-q.t*.7);ox+=dx/d*e*9;oy+=dy/d*e*9;l+=e}
 l=Math.min(1,l);c.fillStyle=rg(A,.18+.6*l);c.beginPath();c.arc(x+ox,y+oy,1.2+2.4*l,0,TAU);c.fill()}},
 (w,h)=>({d:[{x:w*.5,y:h*.45,t:0}]})],
['Горизонт',(c,w,h,t)=>{base(c,w,h);const hy=h*.42,cx=w/2,g=c.createRadialGradient(cx,hy,0,cx,hy,Math.min(w,h)*.5);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,hy+2);
 c.fillStyle=rg('190,208,236',.4);c.fillRect(0,hy,w,h-hy);c.lineWidth=1.2;
 for(let i=-14;i<=14;i++){c.strokeStyle=rg(A,.3*(1-Math.abs(i)/16));line(c,cx+i*w*.02,hy,cx+i*w*.22,h)}
 for(let k=0;k<12;k++){const p=(t*.25+k/12)%1;c.strokeStyle=rg(A,.12+.4*p);line(c,0,hy+(h-hy)*Math.pow(p,2.4),w,hy+(h-hy)*Math.pow(p,2.4))}
 c.strokeStyle=rg(A,.55);line(c,0,hy,w,hy)}],
['Соты',(c,w,h,t)=>{base(c,w,h,1);const r=26,hw=r*Math.sqrt(3),cx=w/2,cy=h/2,m=Math.hypot(cx,cy);c.lineWidth=1.2;
 for(let j=-1;j<h/(r*1.5)+1;j++)for(let i=-1;i<w/hw+1;i++){const x=i*hw+(j&1?hw/2:0),y=j*r*1.5,d=Math.hypot(x-cx,y-cy),v=.5+.5*Math.sin(d*.03-t*1.8);c.beginPath();for(let k=0;k<6;k++){const a=Math.PI/6+k*Math.PI/3;c.lineTo(x+Math.cos(a)*(r-2),y+Math.sin(a)*(r-2))}c.closePath();c.fillStyle=rg(A,.05+.5*v*v*(1-d/m*.5));c.fill();c.strokeStyle='rgba(255,255,255,.6)';c.stroke()}}],
['Топография',(c,w,h,t)=>{base(c,w,h);const s=Math.max(6,Math.round(Math.min(w,h)/60)),nx=Math.ceil(w/s)+1,ny=Math.ceil(h/s)+1,N=14,a=Math.min(w,h),F=new Float32Array(nx*ny),ip=(p,q,L)=>(L-p)/(q-p);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=i*s/a,y=j*s/a;F[j*nx+i]=(.5+.25*(Math.sin(x*5+Math.sin(y*4+t*.3)*1.5+t*.2)+Math.sin(y*6-x*2.5-t*.25)+Math.sin(Math.hypot(x-1,y-.5)*7-t*.3)*.7))*N}
 c.lineCap='round';
 for(let L=1;L<N;L++){c.beginPath();
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const k=j*nx+i,v0=F[k],v1=F[k+1],v2=F[k+nx+1],v3=F[k+nx];if(L<Math.min(v0,v1,v2,v3)||L>=Math.max(v0,v1,v2,v3))continue;
   const x=i*s,y=j*s,q=[];if((v0<L)!==(v1<L))q.push(x+s*ip(v0,v1,L),y);if((v1<L)!==(v2<L))q.push(x+s,y+s*ip(v1,v2,L));if((v3<L)!==(v2<L))q.push(x+s*ip(v3,v2,L),y+s);if((v0<L)!==(v3<L))q.push(x,y+s*ip(v0,v3,L));
   for(let m=0;m+3<q.length;m+=4){c.moveTo(q[m],q[m+1]);c.lineTo(q[m+2],q[m+3])}}
  c.lineWidth=L%4?1.2:2;c.strokeStyle=rg(A,L%4?.3:.55);c.stroke()}}],
['Сетка-волна',(c,w,h,t)=>{base(c,w,h);const s=34,F=(x,y)=>[x+Math.sin(y*.012+t*.8)*14+Math.sin(x*.01-t*.5)*8,y+Math.cos(x*.011+t*.7)*14+Math.sin(y*.013+t*.4)*8];c.lineWidth=1.1;
 for(let y=-s;y<h+s;y+=s){c.strokeStyle=rg(A,.16+.24*Math.pow(Math.sin(y*.02+t),2));c.beginPath();for(let x=-s;x<=w+s;x+=12){const q=F(x,y);x>-s?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}c.stroke()}
 for(let x=-s;x<w+s;x+=s){c.strokeStyle=rg(A,.16+.24*Math.pow(Math.sin(x*.02-t),2));c.beginPath();for(let y=-s;y<=h+s;y+=12){const q=F(x,y);y>-s?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}c.stroke()}}],
['Мрамор',(c,w,h,t,dt,P)=>lrDraw(c,P,w,h,(x,y,d,o)=>{const wx=x+.12*Math.sin(y*5+t*.3)+.08*Math.sin(y*11-t*.2),wy=y+.12*Math.sin(x*4-t*.25)+.07*Math.cos(x*9+t*.3),v=Math.sin((wx*3.2+wy*2.4)*6+Math.sin(wy*7+wx*3+t*.2)*1.6),k=Math.exp(-v*v*14),q=.5+.5*Math.sin(wx*4+wy*3+t*.15);col(d,o,k*.65+.1*q,[238,242,250],[100,145,232])}),lrInit(3)],
['Стеклянные рёбра',(c,w,h,t,dt,P)=>{const g0=P.cx;base(g0,w,h,1);
 for(let k=0;k<4;k++){const x=w*(.5+.38*Math.sin(t*.3+k*1.9)),y=h*(.5+.38*Math.cos(t*.26+k*2.4)),g=g0.createRadialGradient(x,y,0,x,y,Math.max(w,h)*.42);g.addColorStop(0,k%2?'rgba(70,130,235,.9)':'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(150,190,245,0)');g0.fillStyle=g;g0.fillRect(0,0,w,h)}
 const n=Math.round(w/30),s=w/n;
 for(let i=0;i<n;i++){const x=i*s,src=w/2+(x+s/2-w/2)*.6-s*.35;c.drawImage(P.cv,Math.max(0,Math.min(w-s*.7,src)),0,s*.7,h,x,0,s,h)}
 for(let i=0;i<n;i++){const x=i*s,l=.5+.5*Math.sin(i*.25-t*.9),g=c.createLinearGradient(x,0,x+s,0);g.addColorStop(0,rg('255,255,255',.05+.3*l));g.addColorStop(.35,rg(L,.1+.15*l));g.addColorStop(.75,rg(A,.06));g.addColorStop(1,rg('30,60,130',.16));c.fillStyle=g;c.fillRect(x,0,s,h);c.fillStyle=rg('255,255,255',.5*l);c.fillRect(x+s*.05,0,1.2,h)}
 const sx=((t*.1)%1.6-.3)*w,g2=c.createLinearGradient(sx-w*.25,0,sx+w*.25,0);g2.addColorStop(0,'rgba(255,255,255,0)');g2.addColorStop(.5,'rgba(255,255,255,.25)');g2.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g2;c.fillRect(0,0,w,h)},
 (w,h)=>{const cv=document.createElement('canvas');cv.width=Math.ceil(w);cv.height=Math.ceil(h);return{cv,cx:cv.getContext('2d')}}],
['Волны из угла',(c,w,h,t)=>{base(c,w,h);const R=Math.hypot(w,h),n=22,g=R/n,o=(t*14)%(g*2);
 for(let k=-2;k<n+2;k++){const r=k*g+o;if(r<=0)continue;c.fillStyle=rg(A,k%2?0:.07);c.beginPath();c.arc(0,0,r,0,TAU);c.arc(0,0,Math.max(0,r-g),0,TAU,true);c.fill();c.strokeStyle=rg(A,.28);c.lineWidth=1.2;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}}],
['Изометрия',(c,w,h,t)=>{base(c,w,h);const s=34,H=s*2.2,m=Math.ceil(w/(2*s))+2,mx=Math.ceil(2*(h+H)/s)+2;c.lineWidth=1;c.strokeStyle='rgba(255,255,255,.6)';
 for(let sm=-4;sm<=mx;sm++)for(let df=-m;df<=m;df++){if((sm+df)&1)continue;const i=(sm+df)/2,j=(sm-df)/2,e=.5+.5*Math.sin(i*.45+t*.9)*Math.sin(j*.38-t*.7),x=df*s+w/2,y=sm*s*.5-e*s*1.1;
 const f=(pts,col)=>{c.fillStyle=`rgb(${col})`;c.beginPath();pts.forEach((q,k)=>k?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fill();c.stroke()};
 f([[x-s,y],[x,y+s/2],[x,y+s/2+H],[x-s,y+H]],mix([200,216,242],[140,176,236],e));f([[x,y+s/2],[x+s,y],[x+s,y+H],[x,y+s/2+H]],mix([170,193,234],[104,146,226],e));f([[x,y-s/2],[x+s,y],[x,y+s/2],[x-s,y]],mix([245,249,255],[190,212,248],e))}}],
['Капсулы',(c,w,h,t,dt,P)=>{base(c,w,h);const R=Math.hypot(w,h);c.save();c.translate(w/2,h/2);c.rotate(-Math.PI/4);
 for(const Ln of P)for(const q of Ln.it){let x=(((q.b+t*Ln.sp)%Ln.per)+Ln.per)%Ln.per;x-=Ln.per*Math.ceil((R/2+q.l)/Ln.per);
  for(;x<R/2;x+=Ln.per){if(x+q.l<-R/2)continue;const y=Ln.y-Ln.th/2,g=c.createLinearGradient(0,y,0,y+Ln.th);g.addColorStop(0,rg(q.k?L:'255,255,255',.65));g.addColorStop(1,rg(A,.24));c.fillStyle=g;c.beginPath();c.roundRect(x,y,q.l,Ln.th,Ln.th/2);c.fill();c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1;c.stroke()}}c.restore()},
 (w,h)=>{const R=Math.hypot(w,h),Lh=58,n=Math.ceil(R/Lh)+1;return Array.from({length:n},(_,j)=>{const it=Array.from({length:6},()=>({l:90+Math.random()*160,k:Math.random()<.5})),g=44+Math.random()*60;let b=0;it.forEach(q=>{q.b=b;b+=q.l+g});return{y:(j-n/2)*Lh,th:Lh*(.5+Math.random()*.32),sp:(Math.random()<.5?-1:1)*(10+Math.random()*26),it,per:b}})}],
['Плюсы',(c,w,h,t)=>{base(c,w,h);const s=30;c.lineWidth=1.3;
 for(let y=s/2;y<h;y+=s)for(let x=s/2;x<w;x+=s){const k=ss(.35,1,.5+.5*Math.sin(x*.021+y*.013-t*1.4)*Math.sin(y*.02-x*.008+t*.9)),r=5*(.6+.9*k);c.strokeStyle=rg(A,.12+.7*k);line(c,x-r,y,x+r,y);line(c,x,y-r,x,y+r)}}],
['Интерференция',(c,w,h,t,dt,P)=>lrDraw(c,P,w,h,(x,y,d,o)=>{const a=Math.hypot(x-.1*P.asp-.05*Math.sin(t*.3),y-.15),b=Math.hypot(x-.9*P.asp+.05*Math.cos(t*.25),y-.9),v=.5+.25*(Math.sin(a*60-t*2)+Math.sin(b*60-t*1.7));col(d,o,ss(.2,.95,v)*.8,[238,242,250],[112,152,234])}),lrInit(3)],
['Облака',(c,w,h,t,dt,P)=>lrDraw(c,P,w,h,(x,y,d,o)=>{let v=0,a=.5,fx=x*2.2+t*.05,fy=y*2.2;for(let k=0;k<4;k++){v+=a*(Math.sin(fx*1.7+Math.sin(fy*1.3+t*.2*(k+1)))+Math.sin(fy*1.9-fx*.8+t*.15));fx*=1.9;fy*=1.9;a*=.5}col(d,o,ss(.25,.9,.5+.28*v),[246,248,252],[150,188,240])}),lrInit(4)],
['Нити',(c,w,h,t)=>{base(c,w,h);const n=Math.round(w/9);c.lineWidth=1.2;
 for(let i=0;i<n;i++){const x0=(i+.5)*w/n,ph=i*.18,g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,rg(A,0));g.addColorStop(.35,rg(A,.3+.25*Math.sin(i*.4+t)));g.addColorStop(1,rg(A,.05));c.strokeStyle=g;c.beginPath();for(let y=0;y<=h;y+=10){const k=y/h,x=x0+Math.sin(y*.012+t*.9+ph)*(10+26*k)+Math.sin(y*.03-t*.5+ph*2)*5*k;y?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}],
['Труше',(c,w,h,t)=>{base(c,w,h);const s=44,nx=Math.ceil(w/s)+1,ny=Math.ceil(h/s)+1;c.lineWidth=2.4;c.lineCap='round';
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const ph=Math.sin(i*.35+j*.28-t*.7),a=(Math.sin(i*12.9898+j*78.233)>0?Math.PI/2:0)+Math.PI/2*ss(-.3,.3,ph);c.strokeStyle=rg(A,.25+.4*(.5+.5*ph));c.save();c.translate(i*s+s/2,j*s+s/2);c.rotate(a);c.beginPath();c.moveTo(0,-s/2);c.arc(-s/2,-s/2,s/2,0,Math.PI/2);c.moveTo(0,s/2);c.arc(s/2,s/2,s/2,Math.PI,Math.PI*1.5);c.stroke();c.restore()}}],
['Чешуя',(c,w,h,t)=>{base(c,w,h);const r=26,nx=Math.ceil(w/(r*2))+2,ny=Math.ceil(h/(r*.5))+3;c.lineWidth=1.2;
 for(let j=0;j<ny;j++)for(let i=-1;i<nx;i++){const x=i*r*2+(j&1?r:0),y=j*r*.5,v=.5+.5*Math.sin(x*.012+y*.01-t*.9)*Math.sin(y*.014+t*.4);c.fillStyle=`rgb(${mix([228,236,248],[146,186,240],v)})`;c.strokeStyle=rg(A,.3+.25*v);c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.stroke()}}],
['Грани',(c,w,h,t,dt,P)=>{base(c,w,h,1);const{nx,ny,V,r}=P,q=v=>[v.x+Math.sin(t*.5+v.i*1.3+v.j)*7,v.y+Math.cos(t*.45+v.j*1.1+v.i)*7];c.lineWidth=1;c.strokeStyle='rgba(255,255,255,.4)';
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=q(V[j][i]),b=q(V[j][i+1]),d=q(V[j+1][i+1]),e=q(V[j+1][i]);
  [[a,b,e,0],[b,d,e,1]].forEach(([p1,p2,p3,k])=>{const cx=(p1[0]+p2[0]+p3[0])/3,cy=(p1[1]+p2[1]+p3[1])/3,v=Math.min(1,Math.max(0,.5+.5*Math.sin(cx*.011+cy*.008-t*.6)+r[(j*nx+i)*2+k]-.25));c.fillStyle=`rgb(${mix([218,229,247],[118,158,236],v*.9)})`;c.beginPath();c.moveTo(p1[0],p1[1]);c.lineTo(p2[0],p2[1]);c.lineTo(p3[0],p3[1]);c.closePath();c.fill();c.stroke()})}},
 (w,h)=>{const s=60,nx=Math.ceil(w/s)+2,ny=Math.ceil(h/s)+2;return{nx,ny,V:Array.from({length:ny},(_,j)=>Array.from({length:nx},(_,i)=>({x:(i-.5)*s+(Math.random()-.5)*s*.45,y:(j-.5)*s+(Math.random()-.5)*s*.45,i,j}))),r:Array.from({length:ny*nx*2},()=>Math.random()*.5)}}],
['Поверхность',(c,w,h,t)=>{base(c,w,h);const rows=34,cols=46,P=(i,r)=>{const z=Math.pow(r/rows,1.5),a=h*.09*(.4+z)*Math.sin(i*.42+t*.9+r*.28)*Math.cos(r*.33-t*.55+i*.1);return[w/2+(i/cols-.5)*w*(1.1+2.4*z),-h*.15+h*1.35*z-a]};c.lineWidth=1.1;
 for(let r=0;r<=rows;r++){c.strokeStyle=rg(A,.1+.4*(r/rows));c.beginPath();for(let i=0;i<=cols;i++){const p=P(i,r);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.stroke()}
 c.strokeStyle=rg(A,.22);c.beginPath();for(let i=0;i<=cols;i++){for(let r=0;r<=rows;r++){const p=P(i,r);r?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}}c.stroke()}],
['Сканер',(c,w,h,t)=>{base(c,w,h);const s=40,tot=w+h,p=((t*.12)%1.6-.3)*tot,n=Math.ceil(w/s),m=Math.ceil(h/s),al=(x,y)=>.1+.75*Math.exp(-Math.pow((x+y-p)/(.16*tot),2));c.lineWidth=1;
 for(let i=0;i<=n;i++){const x=i*s,g=c.createLinearGradient(x,0,x,h);for(let k=0;k<=6;k++)g.addColorStop(k/6,rg(A,al(x,h*k/6)));c.strokeStyle=g;line(c,x,0,x,h)}
 for(let j=0;j<=m;j++){const y=j*s,g=c.createLinearGradient(0,y,w,y);for(let k=0;k<=6;k++)g.addColorStop(k/6,rg(A,al(w*k/6,y)));c.strokeStyle=g;line(c,0,y,w,y)}
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const a=al(i*s,j*s);if(a>.25){c.fillStyle=rg(A,a);c.beginPath();c.arc(i*s,j*s,1+2.4*a,0,TAU);c.fill()}}}],
['Линза',(c,w,h,t)=>{base(c,w,h);const s=24,lx=w*(.5+.35*Math.sin(t*.35)),ly=h*(.5+.35*Math.cos(t*.28)),R=Math.min(w,h)*.5,F=(x,y)=>{const dx=x-lx,dy=y-ly,k=1+.6*Math.exp(-(dx*dx+dy*dy)/(R*R*.35));return[lx+dx*k,ly+dy*k,k]};c.lineWidth=1;c.strokeStyle=rg(A,.28);
 for(let y=-s;y<h+s*2;y+=s){c.beginPath();for(let x=-s;x<=w+s*2;x+=10){const q=F(x,y);x>-s?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}c.stroke()}
 for(let x=-s;x<w+s*2;x+=s){c.beginPath();for(let y=-s;y<=h+s*2;y+=10){const q=F(x,y);y>-s?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}c.stroke()}
 for(let y=-s;y<h+s*2;y+=s)for(let x=-s;x<w+s*2;x+=s){const q=F(x,y);c.fillStyle=rg(A,.25+.5*(q[2]-1)/.6);c.beginPath();c.arc(q[0],q[1],1+2.2*(q[2]-1)/.6,0,TAU);c.fill()}}],
['Квадраты',(c,w,h,t)=>{base(c,w,h);const s=36,nx=Math.ceil(w/s)+1,ny=Math.ceil(h/s)+1;c.lineWidth=1.3;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const ph=Math.sin(i*.3+j*.22-t*.8),v=.5+.5*ph,z=.62+.3*v;c.save();c.translate(i*s+s/2,j*s+s/2);c.rotate(ph*Math.PI/4);c.strokeStyle=rg(A,.18+.4*v);c.fillStyle=rg(L,.08+.18*v);c.beginPath();c.roundRect(-s*z/2,-s*z/2,s*z,s*z,s*.1);c.fill();c.stroke();c.restore()}}],
['Штрихи',(c,w,h,t)=>{base(c,w,h);const s=26;c.lineCap='round';c.lineWidth=2.4;
 for(let y=s/2;y<h+s;y+=s)for(let x=s/2;x<w+s;x+=s){const a=Math.sin(x*.008+t*.4)*2+Math.cos(y*.01-t*.3)*2+Math.sin((x+y)*.006+t*.2),v=.5+.5*Math.sin(a*1.3+t*.5),l=7+7*v;c.strokeStyle=rg(A,.2+.5*v);line(c,x-Math.cos(a)*l,y-Math.sin(a)*l,x+Math.cos(a)*l,y+Math.sin(a)*l)}}]
];
const names=BG.map(x=>x[0]);
function setPalette(colors){if(!Array.isArray(colors)||!colors.length)return;const rgb=hex=>{const h=String(hex).replace('#','');return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)].join(',')};A=rgb(colors[0]);L=rgb(colors[1]||colors[0]);}
function init(index,w,h){const entry=BG[index];return entry&&entry[2]?entry[2](w,h):null;}
function draw(index,ctx,w,h,time,dt,state){const entry=BG[index];if(!entry)return;entry[1](ctx,w,h,time,dt,state);}
window.ClipViMotionBackgrounds={names,setPalette,init,draw,count:BG.length};
})();