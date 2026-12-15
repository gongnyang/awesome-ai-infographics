#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { page, write } from './_shell.mjs';

// A common drawing plane keeps labels and geometry together as the panel resizes.
function render(data, draw) {
  const ink = 'var(--ink)', muted = 'var(--muted)', hair = 'var(--hair)', bg = 'var(--bg)';
  function node(tag, attributes, parent = svg) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    parent.appendChild(el);
    return el;
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  Object.entries({viewBox:'0 0 360 204', width:'100%', height:'100%', role:'img', 'aria-label':data.title}).forEach(([k,v]) => svg.setAttribute(k,v));
  svg.style.fontFamily = Piece.font();
  const shade = percent => 'color-mix(in srgb, var(--ink) ' + percent + '%, var(--bg))';
  const label = (x,y,value,anchor='middle',size=13,weight=400) => {
    node('text',{x,y,fill:ink,'text-anchor':anchor,'font-size':size,'font-weight':weight}).textContent = value;
  };
  const line = (x1,y1,x2,y2,stroke=hair) => node('line',{x1,y1,x2,y2,stroke});
  const path = (d,fill='none',stroke=ink,width=1) => node('path',{d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round'});
  const face = (points,fill,stroke=muted) => node('polygon',{points:points.join(' '),fill,stroke,'stroke-width':0.8});
  const circle = (cx,cy,r,fill,stroke='none') => node('circle',{cx,cy,r,fill,stroke});
  draw(data,{node,label,line,path,face,circle,shade,ink,muted,hair,bg});
  Piece.el().replaceChildren(svg);
}

function bars(d,{label,face,shade,line}) {
  const unit = 112 / Math.max(1,...d.rows.map(row => row[1]));
  for (const [i,[quarter,value]] of d.rows.entries()) {
    const x = 35 + 290*(i+0.5)/d.rows.length, y=158, top=y-value*unit;
    // Equal depth axes recede at 30 degrees from the horizontal.
    face([[x-19,top-11],[x,top-22],[x+19,top-11],[x,top]],shade(22));
    face([[x-19,top-11],[x,top],[x,y],[x-19,y-11]],shade(44));
    face([[x,top],[x+19,top-11],[x+19,y-11],[x,y]],shade(62));
    label(x,top-27,value);
    label(x,183,quarter);
  }
  line(25,166,335,166);
}

function harvey(d,{label,line,circle,path,ink,bg}) {
  const col = j => 95+(j+0.5)*255/d.criteria.length;
  d.criteria.forEach((name,j)=>label(col(j),24,name));
  d.rows.forEach(([name,...values],i)=>{
    const y=37+(i+0.5)*156/d.rows.length;
    line(12,37+i*156/d.rows.length,348,37+i*156/d.rows.length);
    label(16,y+4,name,'start');
    values.forEach((v,j)=>{
      const x=col(j), r=11, angle=2*Math.PI*v/100;
      const disk=circle(x,y,r,v===100?ink:bg,ink);
      const title=document.createElementNS(disk.namespaceURI,'title');
      title.textContent=name+' · '+d.criteria[j]+' '+v+'%';
      disk.appendChild(title);
      if(v>0 && v<100) path('M '+x+' '+y+' v '+(-r)+' A '+r+' '+r+' 0 '+Number(v>50)+' 1 '+(x+r*Math.sin(angle))+' '+(y-r*Math.cos(angle))+' Z',ink,'none');
    });
  });
}

function cartesian(d,{label,line,path,circle,ink},step) {
  const first=d.rows[0][0], last=d.rows.at(-1)[0];
  const x=v=>45+290*(v-first)/(last-first), y=v=>161-129*v/d.ceiling;
  label(17,15,d.unit,'start');
  for(let i=0;i<=4;i++){
    const value=d.ceiling*i/4;
    line(44,y(value),337,y(value)); label(35,y(value)+4,value,'end');
  }
  let curve='';
  d.rows.forEach(([at,value],i)=>{
    if(i===0) curve='M '+x(at)+' '+y(value);
    else curve+=step?' H '+x(at)+' V '+y(value):' L '+x(at)+' '+y(value);
    if(i%2===0 || i===d.rows.length-1) label(x(at),181,at);
  });
  path(curve,'none',ink,2.4);
  if(!step) d.rows.forEach(([a,b])=>circle(x(a),y(b),3,ink));
  label(190,201,d.axis);
}

function spiral(d,{label,path,shade,line}) {
  const point=t=>{
    const angle=t*Math.PI/6-Math.PI/2, r=13+1.8*t;
    return [146+r*Math.cos(angle),99+r*Math.sin(angle)];
  };
  for(const [month,x,y] of [[1,146,15],[4,241,103],[7,146,197],[10,52,103]]) label(x,y,month+'월');
  d.values.forEach((value,i)=>{
    const points=Array.from({length:9},(_,j)=>point(i+j/8));
    path('M '+points.join(' L '),'none',shade(18+value*1.6),6);
  });
  label(287,66,'예약 건수');
  [10,30,50].forEach((v,i)=>{
    const y=88+23*i;
    line(261,y,283,y,shade(18+v*1.6)).setAttribute('stroke-width',6);
    label(294,y+4,v+'건','start');
  });
}

function surface(d,{face,label,line,shade,muted}) {
  const proj=(i,j,z)=>[180+79*(i-j),91+46*(i+j)-2.4*z];
  const rows=d.grid.length, cols=d.grid[0].length;
  const p=(i,j)=>proj(i/(cols-1),j/(rows-1),d.grid[j][i]);
  const max=Math.max(...d.grid.flat());
  for(let j=0;j<rows-1;j++) for(let i=0;i<cols-1;i++){
    const avg=(d.grid[j][i]+d.grid[j][i+1]+d.grid[j+1][i]+d.grid[j+1][i+1])/4;
    face([p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],shade(10+48*avg/max));
  }
  for(const [a,b] of [[[1,0],[1,1]],[[0,1],[1,1]]]) line(...proj(...a,0),...proj(...b,0),muted);
  label(92,156,d.axes[0]); label(267,156,d.axes[1]);
  const [zx,zy]=proj(0,1,0);
  line(zx,zy,zx,zy-72,muted);
  [0,15,30].forEach(v=>{line(zx-4,zy-2.4*v,zx,zy-2.4*v,muted);label(zx-8,zy-2.4*v+4,v,'end');});
  label(zx,zy-83,d.unit);
}

function density(d,{node,path,label,shade,muted,bg}) {
  const outline='M 24 72 L 66 38 L 132 46 L 174 22 L 223 41 L 285 30 L 336 72 L 313 112 L 329 145 L 268 166 L 202 153 L 151 171 L 99 145 L 50 155 L 35 111 Z';
  const clip=node('clipPath',{id:'region'});
  node('path',{d:outline},clip);
  path(outline,bg,'none');
  const field=node('g',{'clip-path':'url(#region)'});
  const canvas=document.createElement('canvas');
  canvas.width=360; canvas.height=175;
  const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(360,175);
  const colors=['--bg','--ink'].map(token=>Piece.tok(token).slice(1).match(/../g).map(x=>parseInt(x,16)));
  const values=new Float32Array(360*175);
  let peak=0;
  for(let y=0;y<175;y++) for(let x=0;x<360;x++){
    const sum=d.points.reduce((s,[px,py])=>s+Math.exp(-((x-px)**2+(y-py)**2)/(2*d.bandwidth**2)),0);
    values[y*360+x]=sum; peak=Math.max(peak,sum);
  }
  values.forEach((v,i)=>{
    const t=0.84*v/(peak||1);
    for(let k=0;k<3;k++) pixels.data[4*i+k]=colors[0][k]*(1-t)+colors[1][k]*t;
    pixels.data[4*i+3]=255;
  });
  ctx.putImageData(pixels,0,0);
  node('image',{href:canvas.toDataURL(),width:360,height:175},field);
  path(outline,'none',muted);
  label(104,195,'낮음'); label(253,195,'높음');
  for(let i=0;i<6;i++) node('rect',{x:128+17*i,y:184,width:17,height:10,fill:shade(84*i/5)});
}

function useCase(d,{node,label,line,circle,path,muted,ink,bg}) {
  node('rect',{x:104,y:7,width:243,height:187,fill:'none',stroke:muted});
  label(116,29,d.system,'start',14,600);
  d.actions.forEach((action,i)=>{
    const y=60+51*i;
    line(53,94,157,y,muted);
    node('ellipse',{cx:225,cy:y,rx:68,ry:18,fill:bg,stroke:ink});
    label(225,y+5,action);
  });
  circle(42,67,9,bg,ink);
  path('M42 76 V103 M26 86 H58 M42 103 L28 123 M42 103 L56 123','none',ink,2);
  label(42,145,d.actor);
}

function swot(d,{label,line,muted}) {
  line(180,10,180,194,muted); line(10,102,350,102,muted);
  d.cells.forEach(([heading,...items],i)=>{
    const x=21+174*(i%2), y=29+93*Math.floor(i/2);
    label(x,y,heading,'start',16,600);
    items.forEach((item,j)=>label(x,y+26+j*21,item,'start'));
  });
}

function risk(d,{label,node,shade,hair}) {
  label(4,17,'발생 가능성','start',13,600);
  const left=60, top=29, width=94, height=46;
  d.levels.forEach((level,i)=>{
    label(left+width*(i+0.5),185,level);
    label(49,top+height*(2.5-i)+4,level,'end');
    d.levels.forEach((_,j)=>{
      node('rect',{x:left+width*j,y:top+height*(2-i),width,height,fill:shade(3+3*(i+1)*(j+1)),stroke:hair});
    });
  });
  for(const [name,prob,impact] of d.events) label(left+(impact-0.5)*width,top+(3.5-prob)*height+5,name);
  label(200,202,'영향도','middle',13,600);
}

const catalog = {
  'bar-3d': {
    draw:bars, title:'분기별 출고 물량', note:'단위는 상자',
    fields:{rows:[['1분기',48],['2분기',66],['3분기',54],['4분기',72]]},
    shape:'rows: [[분기, 상자 수]]', expression:['등각 투영','높이로 수량 표시'],
    detail:'같은 바닥면에 세운 입체 기둥의 높이로 분기별 출고량을 비교함',
    use:'기존 입체 막대 보고서와 같은 형식으로 소수 범주를 제시할 때',
    avoid:'작은 차이를 비교하거나 막대가 서로 가릴 때는 공통 기준선의 평면 막대를 사용',
  },
  'harvey-ball': {
    draw:harvey, title:'보관 방식별 기능 충족도', note:'빈 원부터 찬 원까지 25% 간격',
    fields:{criteria:['검색','복구','공유'],rows:[['종이 대장',25,0,25],['공용 폴더',50,25,100],['자료실',100,75,50]]},
    shape:'criteria: [기준], rows: [[방식, 기준별 충족률 0·25·50·75·100]]',
    expression:['항목과 기준의 교차표','원 부채꼴 채움'], detail:'각 보관 방식이 기준을 충족하는 정도를 다섯 단계의 원으로 나타냄',
    use:'같은 기준으로 여러 대안의 충족 단계를 훑어볼 때', avoid:'미세한 수치 차이가 중요할 때는 숫자 표를 사용',
  },
  'line-step': {
    draw:(d,g)=>cartesian(d,g,true), title:'시간대별 창구 수', note:'창구 수는 다음 변경 시각까지 유지',
    fields:{axis:'시각(시)',unit:'창구(개)',ceiling:8,rows:[[8,2],[9,4],[11,6],[13,4],[15,5],[17,2],[18,0]]},
    shape:'rows: [[변경 시각, 창구 수]], axis, unit, ceiling',expression:['수평 유지 구간','변경 시각의 수직선'],
    detail:'이전 값을 유지하는 수평선과 변경 시각에 선 수직선으로 창구 수를 연결함',
    use:'요금이나 인력처럼 특정 시점에만 값이 바뀔 때',avoid:'값이 연속적으로 변하는 측정 기록에는 일반 꺾은선을 사용',
  },
  spiral:{
    draw:spiral,title:'세 해의 월별 예약 건수',note:'안쪽부터 한 바퀴가 한 해이며 같은 방향은 같은 달',
    fields:{values:[10,15,20,25,30,40,50,40,30,20,15,10,15,15,20,30,35,45,50,45,35,25,20,15,15,20,25,30,40,45,50,45,35,30,20,15]},
    shape:'values: [월별 예약 수] 36개, 0~50건',expression:['한 바퀴에 12개월','진하기로 건수 표시'],
    detail:'월별 건수를 시간 순서대로 나선에 놓아 세 해의 계절 패턴을 비교함',
    use:'여러 주기에 걸쳐 같은 시기에 반복되는 패턴을 찾을 때',avoid:'월별 차이를 정확히 읽어야 할 때는 월별 꺾은선을 사용',
  },
  'frequency-polygon':{
    draw:(d,g)=>cartesian(d,g,false),title:'소요 시간 구간별 작업 수',note:'구간 너비 5분. 양 끝의 빈 구간에서 도수는 0',
    fields:{axis:'구간 중앙값(분)',unit:'작업(건)',ceiling:20,rows:[[5,0],[10,3],[15,8],[20,16],[25,19],[30,11],[35,6],[40,2],[45,0]]},
    shape:'rows: [[등간격 구간 중앙값, 도수]], axis, unit, ceiling',expression:['구간 중앙의 점','도수 연결선','양 끝을 0에 연결'],
    detail:'같은 폭으로 나눈 구간의 중앙값에 도수를 찍고 이웃한 점을 직선으로 연결함',
    use:'연속 자료의 구간별 빈도와 분포 모양을 읽을 때',avoid:'구간 폭이 다를 때는 도수밀도 히스토그램을 사용',
  },
  'surface-3d':{
    draw:surface,title:'온도와 시간에 따른 수율',note:'바닥 꼭짓점에서 오른쪽은 온도 증가, 왼쪽은 시간 증가',
    fields:{axes:['온도(20~60℃)','시간(0~8분)'],unit:'수율(%)',grid:Array.from({length:9},(_,j)=>Array.from({length:9},(_,i)=>Math.round(4+25*Math.exp(-((i-5)**2+(j-4)**2)/10))))},
    shape:'grid: [시간별 [온도별 수율(%)]] 9×9, axes: [온도 축, 시간 축], unit',
    expression:['등각 투영','격자 교점의 높이','인접 교점 사이의 면'],detail:'온도와 시간을 바닥의 두 축에 놓고 각 조건에서 얻는 수율을 연속 표면의 높이로 표시함',
    use:'두 연속 조건에 따른 반응 표면의 봉우리와 기울기를 살필 때',avoid:'표면 뒤쪽까지 정밀하게 비교할 때는 등고선도나 열지도를 사용',
  },
  'heat-density-map':{
    draw:density,title:'수거 요청의 공간 밀도',note:'가상 구역 안의 요청 위치를 기준으로 계산한 상대 밀도',
    fields:{bandwidth:23,points:[[65,83],[88,93],[95,84],[110,104],[108,86],[123,95],[114,109],[126,83],[132,93],[154,81],[171,73],[196,64],[208,69],[215,88],[230,102],[241,111],[250,108],[258,119],[271,113],[280,132],[287,116]]},
    shape:'points: [[구역 내 x, y]], bandwidth: 평활 반경 척도',expression:['가상 구역 경계','가우스 커널 밀도','연속 명도'],
    detail:'요청 위치마다 매끄러운 밀도 함수를 더해 가상 구역 안에서 요청이 모이는 곳을 표시함',
    use:'점이 많이 겹치는 공간 자료에서 관측이 집중되는 곳을 볼 때',avoid:'개별 위치가 중요하면 점 지도, 인구당 비율을 비교하면 단계구분도를 사용',
  },
  'use-case':{
    draw:useCase,title:'회원의 대여 서비스 이용 범위',note:'실선은 회원이 이용하는 기능과의 연결',
    fields:{system:'장비 대여 시스템',actor:'회원',actions:['장비 조회','대여 신청','예약 취소']},
    shape:'system, actor, actions: [이용 기능] 3개',expression:['시스템 경계','외부 행위자','유스케이스 타원','연관선'],
    detail:'시스템 바깥의 회원과 경계 안의 기능을 연결해 이용 범위를 표시함',
    use:'누가 시스템의 어떤 기능을 이용하는지 정의할 때',avoid:'작업 순서와 분기를 설명할 때는 활동 다이어그램을 사용',
  },
  swot:{
    draw:swot,title:'동네 공방의 운영 여건',note:'위쪽은 내부 요인, 아래쪽은 외부 요인',
    fields:{cells:[['강점','숙련 강사 보유','장비 자체 수리'],['약점','저녁 좌석 부족','재료 보관 공간 부족'],['기회','주말 수강 수요 증가','인근 학교 체험 확대'],['위협','목재 가격 상승','주변 대여료 인상']]},
    shape:'cells: [[요인 이름, 관찰 1, 관찰 2]] 강점·약점·기회·위협 순서',expression:['내부와 외부 요인','긍정과 부정 요인','네 칸 분류'],
    detail:'공방 운영의 내부 강점과 약점, 외부 기회와 위협을 네 칸에 배치함',
    use:'전략 논의에 앞서 조직 안팎의 조건을 구분할 때',avoid:'대안별 우선순위를 정할 때는 가중 평가표를 사용',
  },
  'risk-matrix':{
    draw:risk,title:'행사 운영의 위험 요인',note:'발생 가능성과 영향도가 모두 높을수록 진한 칸',
    fields:{levels:['낮음','보통','높음'],events:[['비품 분실',2,1],['접수 지연',3,2],['정전',1,3],['통로 혼잡',2,3]]},
    shape:'levels: [낮음, 보통, 높음], events: [[위험, 가능성 단계 1~3, 영향 단계 1~3]]',
    expression:['발생 가능성 축','영향도 축','등급별 회색 격자'],detail:'발생 가능성과 영향도가 만나는 칸에 위험 요인을 배치함',
    use:'같은 척도로 평가한 위험을 비교해 대응 순서를 논의할 때',avoid:'정확한 기대 손실이 필요할 때는 발생 확률과 손실액을 담은 수치 표를 사용',
  },
};

const source = new URL('../../_work/codex/v2/new-1.tsv', import.meta.url);
const entries = readFileSync(source,'utf8').trimEnd().split(/\r?\n/).slice(1);
for (const row of entries) {
  const [id,ko,en,group,aliases] = row.split('\t');
  const piece=catalog[id], slug='base-'+id;
  const data={kicker:ko,title:piece.title,note:piece.note+'. 예시 데이터',...piece.fields};
  const common=(id==='line-step'||id==='frequency-polygon') ? cartesian.toString() : '';
  const draw=common+'\nconst paint = () => ('+render.toString()+')(D, '+piece.draw.toString()+'); paint(); Piece.onResize(paint);';
  const meta={slug,type:id,aliases:[...aliases.split(';'),en],family:['swot','risk-matrix','use-case','harvey-ball'].includes(id)?'infographic':'chart',
    kind:ko,ko,en,oneLiner:piece.detail,answers:[group],expression:piece.expression,
    dataShape:'{kicker, title, note, '+piece.shape+'}',useWhen:piece.use,avoid:piece.avoid,
    motion:'none',motionRef:[],origin:{type:'original',from:'SVG 기본형 직접 작도'},license:'MIT',credits:[],track:'base',engine:'svg'};
  write(slug,page({slug,data,draw}),meta,{preview:process.argv.includes('--preview')});
}
console.log('OSS vocab1 '+entries.length);
