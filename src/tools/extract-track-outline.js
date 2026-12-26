// Track outline extraction pipeline (async-function body; run via execute_js eval wrapper).
// Input: a line-diagram track map image (dark track ink on light background, labels allowed).
// Output: transparent SVG with just the track centreline loop traced, smoothed and simplified.
// Method: threshold dark + saturated-disc pixels -> largest connected component ->
// Zhang-Suen thinning to a skeleton -> DFS main-loop walk (straightest-first, backtracking)
// -> Chaikin smoothing -> Douglas-Peucker simplification -> SVG path.
const INPUT_IMAGE = "scratch/sample-snetterton-map.png";
const OUTPUT_SVG = "src/tracks/snetterton-circuit.svg";
const DP_TOLERANCE = 1.2;
const STROKE_WIDTH = 7;
const STROKE_COLOR = "#e8eef7";

const bytes = await fs.readFile(INPUT_IMAGE);
const bmp = await createImageBitmap(new Blob([bytes], {type: INPUT_IMAGE.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg"}));
const W=bmp.width,H=bmp.height;
const S=W/512; // scale factor so stroke/tolerance/padding match the Silverstone (512px) reference
const cv=new OffscreenCanvas(W,H); const ctx=cv.getContext("2d"); ctx.drawImage(bmp,0,0);
const img=ctx.getImageData(0,0,W,H).data; const N=W*H;
function buildMask(light){
  const m=new Uint8Array(N);
  for(let p=0;p<N;p++){ const i=p*4,r=img[i],g=img[i+1],b=img[i+2],a=img[i+3];
    if(a<128) continue; // transparent background (e.g. PNG/SVG renders) is not ink
    const lum=0.299*r+0.587*g+0.114*b;
    const teal=g>=90&&g>r+35&&b>r+20&&lum<210;
    if(light ? lum<205 : (lum<110||teal)) m[p]=1; }
  return m;
}
function largestComponent(m){
  const seenL=new Uint8Array(N); let bestL=null; const stackL=[];
  for(let s=0;s<N;s++){ if(!m[s]||seenL[s])continue; const comp=[]; stackL.length=0; stackL.push(s); seenL[s]=1;
    while(stackL.length){ const p=stackL.pop(); comp.push(p); const x=p%W,y=(p/W)|0;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){ if(!dx&&!dy)continue; const nx=x+dx,ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H)continue; const q=ny*W+nx; if(m[q]&&!seenL[q]){seenL[q]=1;stackL.push(q);} } }
    if(!bestL||comp.length>bestL.length)bestL=comp; }
  return bestL||[];
}
let mask=buildMask(false);
let best=largestComponent(mask);
if(best.length < N*0.005){ mask=buildMask(true); best=largestComponent(mask); } // grey edge-line style fallback
let skel=new Uint8Array(N); for(const p of best) skel[p]=1;
const P=(x,y)=>(x<0||y<0||x>=W||y>=H)?0:skel[y*W+x];
let changed=true,iter=0;
while(changed&&iter<200){ changed=false; iter++;
  for(let step=0;step<2;step++){ const del=[];
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){ if(!skel[y*W+x])continue;
      const p2=P(x,y-1),p3=P(x+1,y-1),p4=P(x+1,y),p5=P(x+1,y+1),p6=P(x,y+1),p7=P(x-1,y+1),p8=P(x-1,y),p9=P(x-1,y-1);
      const B=p2+p3+p4+p5+p6+p7+p8+p9; if(B<2||B>6)continue;
      let A=0; const seq=[p2,p3,p4,p5,p6,p7,p8,p9,p2]; for(let k=0;k<8;k++) if(seq[k]===0&&seq[k+1]===1)A++;
      if(A!==1)continue;
      if(step===0){ if(p2*p4*p6!==0)continue; if(p4*p6*p8!==0)continue; } else { if(p2*p4*p8!==0)continue; if(p2*p6*p8!==0)continue; }
      del.push(y*W+x); }
    if(del.length){changed=true; for(const p of del)skel[p]=0;} } }
const neigh=p=>{ const x=p%W,y=(p/W)|0,out=[]; for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){ if(!dx&&!dy)continue; const nx=x+dx,ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H)continue; const q=ny*W+nx; if(skel[q])out.push(q);} return out; };
let start=-1;
outer: for(let x=0;x<W;x++) for(let y=0;y<H;y++){ if(skel[y*W+x]){start=y*W+x;break outer;} }
const path=[start]; const visited=new Set([start]);
const frames=[{cands:null,idx:0}];
function orderedCands(cur,prev){
  const cs=neigh(cur).filter(q=>q!==prev&&!visited.has(q));
  if(cs.length<=1) return cs;
  const fromP=path[Math.max(0,path.length-6)];
  const vx=(cur%W)-(fromP%W), vy=((cur/W)|0)-((fromP/W)|0);
  return cs.map(q=>{ const dx=(q%W)-(cur%W),dy=((q/W)|0)-((cur/W)|0);
    const dot=(dx*vx+dy*vy)/((Math.hypot(dx,dy)*Math.hypot(vx,vy))||1); return {q,s:1-dot}; })
    .sort((a,b)=>a.s-b.s).map(o=>o.q);
}
let closed=false, expansions=0;
frames[0].cands=orderedCands(start,-1);
while(frames.length && expansions<400000){
  const fr=frames[frames.length-1];
  const cur=path[path.length-1];
  if(path.length>400 && neigh(cur).includes(start)){ closed=true; break; }
  if(fr.idx < (fr.cands?fr.cands.length:0)){
    const nxt=fr.cands[fr.idx++]; expansions++;
    if(visited.has(nxt)) continue;
    path.push(nxt); visited.add(nxt);
    const prev=path.length>1?path[path.length-2]:-1;
    frames.push({cands:orderedCands(nxt,prev),idx:0});
  } else {
    frames.pop(); const done=path.pop(); visited.delete(done);
  }
}
let pts=path.map(p=>[p%W,(p/W)|0]);
function chaikin(poly){ const out=[]; for(let i=0;i<poly.length;i++){ const a=poly[i],b=poly[(i+1)%poly.length];
  out.push([0.75*a[0]+0.25*b[0],0.75*a[1]+0.25*b[1]]); out.push([0.25*a[0]+0.75*b[0],0.25*a[1]+0.75*b[1]]); } return out; }
function dpOpen(points,tol){ const keep=new Uint8Array(points.length); keep[0]=keep[points.length-1]=1; const st=[[0,points.length-1]];
  while(st.length){ const [a,b]=st.pop(); const [x1,y1]=points[a],[x2,y2]=points[b]; const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1e-9; let maxd=0,maxi=-1;
    for(let i=a+1;i<b;i++){ const d=Math.abs((points[i][0]-x1)*dy-(points[i][1]-y1)*dx)/len; if(d>maxd){maxd=d;maxi=i;} }
    if(maxd>tol&&maxi>0){keep[maxi]=1;st.push([a,maxi],[maxi,b]);} }
  return points.filter((_,i)=>keep[i]); }
if(!closed) return {W,H,closed,expansions,loopPts:pts.length,error:"main loop not found"};
const smooth=chaikin(chaikin(pts));
let far=0,fd=-1; for(let i=0;i<smooth.length;i++){ const d=(smooth[i][0]-smooth[0][0])**2+(smooth[i][1]-smooth[0][1])**2; if(d>fd){fd=d;far=i;} }
const s1=dpOpen(smooth.slice(0,far+1),DP_TOLERANCE*S);
const s2=dpOpen(smooth.slice(far).concat([smooth[0]]),DP_TOLERANCE*S);
const simple=s1.concat(s2.slice(1,-1));
let minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;
for(const [x,y] of smooth){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
const pad=14*S;
const vb=`${(minX-pad).toFixed(1)} ${(minY-pad).toFixed(1)} ${(maxX-minX+2*pad).toFixed(1)} ${(maxY-minY+2*pad).toFixed(1)}`;
const d=simple.map((p,i)=>`${i===0?"M":"L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")+" Z";
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="none"><path d="${d}" stroke="${STROKE_COLOR}" stroke-width="${(STROKE_WIDTH*S).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
await fs.writeTextFile(OUTPUT_SVG, svg);
return {W,H,closed,expansions,loopPts:pts.length,simplePts:simple.length,bbox:[minX,minY,maxX,maxY].map(v=>Math.round(v)),svgBytes:svg.length,output:OUTPUT_SVG};
