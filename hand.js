"use strict";
// Orthographic triangle rasterizer. All geometry is generated locally.
function renderHand(pixels,N,grip,fit,yaw,pitch,roll){
const Z=new Float32Array(N*N).fill(-999),scale=N/650,rad=Math.PI/180
const black=[33,36,39],dark=[61,65,68],steel=[160,166,169],white=[212,216,214],orange=[247,83,20],seam=[172,49,13],rubber=[19,21,24]
function rot(x,y,z,a,b,c){
 let t=x*Math.cos(a)+z*Math.sin(a);z=z*Math.cos(a)-x*Math.sin(a);x=t
 t=y*Math.cos(b)-z*Math.sin(b);z=y*Math.sin(b)+z*Math.cos(b);y=t
 return [x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c),z]
}
function camera(x,y,z){return rot(x,y,z,yaw*rad,pitch*rad,roll*rad)}
function triangle(A,B,C,col,tex){
 let [x,y,z,u,v,l,h]=A,dx=B[0]-x,dy=B[1]-y,ex=C[0]-x,ey=C[1]-y,D=dx*ey-dy*ex
 if(Math.abs(D)<.0001)return
 let min=Math.max(0,Math.ceil(Math.min(x,B[0],C[0]))),max=Math.min(N-1,Math.max(x,B[0],C[0]))
 let bottom=Math.min(N-1,Math.max(y,B[1],C[1]))
 for(let j=Math.max(0,Math.ceil(Math.min(y,B[1],C[1])));j<=bottom;j++)for(let i=min;i<=max;i++){
 let a=((i-x)*ey-(j-y)*ex)/D,b=((j-y)*dx-(i-x)*dy)/D
 if(a<-.00001||b<-.00001||a+b>1.00001)continue
 let k=j*N+i,f=1-a-b,d=z*f+B[2]*a+C[2]*b
 if(d<=Z[k])continue
 Z[k]=d
 let L=l*f+B[5]*a+C[5]*b,H=h*f+B[6]*a+C[6]*b
 if(tex){
 let U=u*f+B[3]*a+C[3]*b,V=v*f+B[4]*a+C[4]*b
 if(tex===1){
 let r=U/4.6,s=V/4.6;r-=Math.round(r);s-=Math.round(s)
 let q=r*r+s*s
 if(q<.085){L*=.32;H*=.45}else if(q<.16)H+=s>0?42:-22
 }else if(tex===2)L*=.88+.12*Math.cos(V*2.3)
 else L*=.88+.12*Math.cos(U*2)
 }
 let grain=((i*71+j*109+i*j*13)%29-14)*.44
 for(let c=0;c<3;c++)pixels[4*k+c]=col[c]*L+H+grain
 pixels[4*k+3]=255
 }
}
let ox=0,oy=0,oz=0,angle=0
function base(x=0,y=0,a=0,z=0){ox=x;oy=y;oz=z;angle=a*rad}
function box(x,y,z,w,h,d,r,col,tex=0,tilt=0){
 let half=[w/2,h/2,d/2];r=Math.min(r,...half)
 let samples=N<500?(r>7?2:1):(r>4?4:2),axis=[]
 for(let sign of [-1,1])for(let i=0;i<=samples;i++)axis.push([sign,sign*(sign<0?1-i/samples:i/samples)])
 function point(n,b){
 let m=Math.hypot(...n);n=n.map(t=>t/m)
 let pos=rot(...n.map((t,i)=>b[i]*(half[i]-r)+t*r),0,0,tilt*rad)
 let [X,Y,D]=rot(x+pos[0],y+pos[1],z+pos[2],0,0,angle)
 let [U,V,W]=camera(X+ox,Y+oy,D+oz)
 let [a,b1,c]=camera(...rot(...n,0,0,angle+tilt*rad))
 let diffuse=.54+.49*Math.max(0,-a*.54-b1*.67+c*.51)+.09*Math.max(0,a)
 let spec=(col===steel||col===white?108:49)*Math.pow(Math.max(0,-a*.32-b1*.37+c*.872),14)+45*Math.pow(Math.max(0,a*.91-b1*.15+c*.38),8)
 return [N/2+U*scale,N/2+V*scale,W,pos[0],pos[1],diffuse,spec]
 }
 for(let k=0;k<3;k++)for(let sign of [-1,1]){
 let prev
 for(let [s,t] of axis){
 let row=[]
 for(let [g,e] of axis){
 let b=[sign,sign,sign],n=[sign,sign,sign],i=(k+1)%3,j=(k+2)%3
 b[i]=s;n[i]=t;b[j]=g;n[j]=e;row.push(point(n,b))
 }
 if(prev)for(let i=1;i<row.length;i++){
 triangle(prev[i-1],prev[i],row[i],col,tex);triangle(row[i],row[i-1],prev[i-1],col,tex)
 }
 prev=row
 }
 }
}
function bolt(x,y,z,r=4){box(x,y,z,r*2,r*2,2*r,r,steel);box(x,y,z+r*.8,r,r,r,r*.4,black)}
function wrap(x,top,z,w,len,d,r,from,to,pad=true){
 let t=Math.min(1,Math.max(0,(fit-from)/(to-from))),h=len*t
 if(h<.2)return
 let y=top+h/2
 box(x,y,z,w,h,d,r,orange,0)
 if(pad&&h>10)box(x,y,z+d/2-1,w-9,h-8,6,3,orange,1)
 if(t<1)box(x,top+h,z,w+2,5,d+2,2,seam)
}
function digit(x,y,a,w,length,delay,thumb=false){
 base(x,y,a,thumb?17:0)
 let top=-length
 box(0,-length/2+10,0,w*.78,length-12,w*.78,12,black,2)
 let ends=thumb?[0,.47,1]:[0,.30,.59,1]
 for(let i=1;i<ends.length;i++){
 let t=top+length*ends[i-1],end=top+length*ends[i],h=end-t-10,b=w*(.90+.035*i)
 box(0,end,0,w*.98,25,w*.78,11,black,2)
 for(let side of [-1,1])box(side*w*.46,end,0,6,16,17,3,steel)
 box(0,t+h/2,0,b,h,b*.86,i===1?17:10,steel)
 box(0,t+h/2,b*.4,b*.76,h-6,7,3,dark,2)
 bolt(0,t+h-9,b*.45,3)
 wrap(0,t-2,0,b+4,h+4,b*.93+4,i===1?17:10,delay+ends[i-1]*.42,delay+ends[i]*.42)
 }
}
base()
box(0,223,0,122,108,99,30,black,2)
for(let y of [231,242,254,279])box(0,y,0,144,9,108,4,steel)
box(0,267,0,153,19,117,8,dark,3)
box(0,287,0,131,11,99,5,black)
if(!grip){
 digit(-78,-48,-11,45,201,.065)
 digit(-24,-58,-2,47,230,0)
 digit(31,-50,7,44,209,.045)
 digit(81,-46,16,39,163,.115)
 base()
 box(81,-42,0,38,35,42,12,black)
 box(0,66,0,216,216,63,31,black)
 box(0,159,0,166,102,73,34,dark)
 box(0,60,11,203,190,55,27,steel)
 for(let i=-1.5;i<=1.5;i++){
 box(i*49,53,37,40,158,14,7,dark,2)
 box(i*49,55,43,16,105,9,4,steel)
 bolt(i*49,108,48)
 }
 box(0,132,39,149,50,19,9,black)
 for(let x of [-60,60])bolt(x,132,49)
 digit(-89,111,-56,52,157,.185,true)
 base()
 wrap(0,-46,4,221,200,95,45,.43,.83,false)
 wrap(0,98,2,178,113,88,40,.7,.93,false)
 if(fit>.49){
 let h=Math.min(1,(fit-.49)/.30)*110
 box(0,-27+h/2,51,177,h,12,6,seam)
 box(0,-27+h/2,56,170,Math.max(1,h-5),8,4,orange,1)
 }
 if(fit>.7)for(let i of [-1,1]){
 let h=Math.min(1,(fit-.7)/.17)*79
 box(i*49,93+h/2,48,68,h,12,6,orange,1,i*19)
 }
 if(fit>.85){
 let h=(fit-.85)/.15*44
 box(0,179+h/2,0,172,h,111,13,black,3)
 if(fit>.96){
 box(0,201,56,72,28,5,2,dark)
 for(let i=0;i<3;i++)box(-16+i*8,201,60,5,14,3,1,orange,0,24)
 box(13,201,60,15,3,2,1,white)
 }}
}else{
 box(0,145,0,229,176,105,20,black)
 box(0,153,43,205,130,28,12,steel)
 box(0,153,56,155,92,12,6,dark,2)
 box(0,64,0,318,65,108,14,steel)
 box(0,58,51,287,28,13,6,black,3)
 for(let i of [-1,1]){
 base(i*120,0)
 box(0,-30,0,67,218,83,17,dark)
 box(0,-85,0,53,249,87,15,steel)
 box(-i*24,-138,0,36,162,102,13,black,2)
 box(0,41,49,71,86,34,15,black)
 for(let y of [-155,-85,-16,40])bolt(0,y,y==40?66:45,8)
 wrap(-i*9,-227,0,89,180,111,18,0,.9)
 if(fit>.88)box(-i*9,-47,0,92,20,115,9,black,3)
 }
}
}
