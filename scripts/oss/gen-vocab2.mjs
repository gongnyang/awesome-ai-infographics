// node scripts/oss/gen-vocab2.mjs [--preview]
import { page, write } from './_shell.mjs';

// Each renderer receives the same 360 × 240 drawing space.
function canvas(data, draw) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  function mark(tag, attributes, parent = svg) {
    const node = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    parent.appendChild(node);
    return node;
  }
  function label(x, y, value, options = {}) {
    mark('text', { x, y, 'text-anchor': 'middle', ...options }).textContent = value;
  }
  function line(x1, y1, x2, y2, options = {}) {
    return mark('line', { x1, y1, x2, y2, stroke: 'var(--hair)', ...options });
  }
  function path(d, options = {}) {
    return mark('path', { d, fill: 'none', stroke: 'var(--muted)', ...options });
  }
  function box(x, y, width, height, options = {}) {
    return mark('rect', { x, y, width, height, fill: 'none', stroke: 'var(--hair)', ...options });
  }
  function arrow(x1, y1, x2, y2) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    line(x1, y1, x2, y2, {stroke:'var(--muted)'});
    for (const delta of [-0.5, 0.5]) {
      line(x2, y2, x2 - 7 * Math.cos(angle + delta), y2 - 7 * Math.sin(angle + delta), {stroke:'var(--muted)'});
    }
  }
  function render() {
    const {w, h} = Piece.size();
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
  }
  svg.setAttribute('viewBox', '0 0 360 240');
  svg.setAttribute('fill', 'var(--ink)');
  svg.setAttribute('font-family', Piece.font());
  svg.setAttribute('font-size', '13');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', data.title);
  Piece.el().replaceChildren(svg);
  draw(data, {mark, label, line, path, box, arrow});
  render();
  Piece.onResize(render);
}

function proportional(d, {mark, label, line}) {
  const maximum = Math.max(...d.rows.map(row => row[1]));
  line(8, 155, 352, 155);
  d.rows.forEach(([name, value], i) => {
    const step = 344 / d.rows.length;
    const x = 8 + step * (i + 0.5);
    const r = Math.min(55, step * 0.46) * Math.sqrt(value / maximum);
    mark('circle', {cx:x, cy:155-r, r, fill:'var(--hair)', stroke:'var(--muted)'});
    label(x, 180, name);
    label(x, 202, value + '건', {'font-weight':600});
  });
}

function highlight(d, {label, box}) {
  const cell = 278 / d.columns.length;
  label(62, 20, '접수 건수', {'text-anchor':'start'});
  d.columns.forEach((name, i) => label(68 + cell*(i+0.5), 54, name));
  const values = d.rows.flatMap(row => row.slice(1));
  const low = Math.min(...values), high = Math.max(...values);
  d.rows.forEach(([name, ...counts], row) => {
    const y = 64 + row * 38;
    label(53, y+23, name, {'text-anchor':'end'});
    counts.forEach((v, col) => {
      const tone = 5 + 65 * (v-low) / (high-low || 1);
      const x = 68 + col * cell;
      box(x, y, cell-2, 36, {fill:Piece.mix('--ink','--bg',tone), stroke:'none'});
      label(x+(cell-2)/2, y+23, v, {fill:tone > 49 ? 'var(--surface)' : 'var(--ink)'});
    });
  });
}

function kagi(d, {label, line}) {
  // A column extends to its extreme until a reversal reaches the price threshold.
  const columns = [];
  let start = d.prices[0], end = start, direction = 0;
  for (const price of d.prices.slice(1)) {
    if (!direction) {
      if (Math.abs(price-start) < d.reversal) continue;
      direction = Math.sign(price-start);
    }
    if (direction*(price-end) >= 0) end = price;
    else if (direction*(end-price) >= d.reversal) {
      columns.push([start,end]);
      start = end;
      end = price;
      direction *= -1;
    }
  }
  columns.push([start,end]);
  const low = Math.floor(Math.min(...d.prices)/5)*5;
  const high = Math.ceil(Math.max(...d.prices)/5)*5;
  const y = price => 199 - 150*(price-low)/(high-low || 1);
  const x = i => 52 + i*288/Math.max(1,columns.length-1);
  label(14, 22, '가격 지수', {'text-anchor':'start'});
  for (let tick=low; tick<=high; tick+=5) {
    label(36,y(tick)+4,tick,{'text-anchor':'end'});
    line(44,y(tick),350,y(tick));
  }
  let thick = columns[0][1] > columns[0][0];
  let shoulder = Infinity, waist = -Infinity;
  const stroke = () => ({stroke:'var(--ink)', 'stroke-width':thick ? 4 : 1.4, 'stroke-linecap':'square'});
  columns.forEach(([a,b], i) => {
    if (i) line(x(i-1),y(a),x(i),y(a),stroke());
    let from = a;
    const crossing = b>a ? shoulder : waist;
    if ((b>a && !thick && b>crossing) || (b<a && thick && b<crossing)) {
      line(x(i),y(a),x(i),y(crossing),stroke());
      thick = b>a;
      from = crossing;
    }
    line(x(i),y(from),x(i),y(b),stroke());
    if (b>a) shoulder = b;
    else waist = b;
  });
  label(192,230,'반전 순서');
}

function pies(d, {path, label, line, box}) {
  const subtotal = d.details.reduce((sum,row)=>sum+row[1],0);
  const main = [...d.main,['기타',subtotal]];
  const total = main.reduce((sum,row)=>sum+row[1],0);
  // Centre the aggregate sector on the right, with leaders at its two radii.
  const halfAngle = Math.PI*subtotal/total;
  for (const sign of [-1,1]) line(85+61*Math.cos(halfAngle),103+sign*61*Math.sin(halfAngle),270,103+sign*39);
  function pie(rows, cx, radius, start, legendX, accent) {
    let angle = start;
    const sum = rows.reduce((acc,row)=>acc+row[1],0);
    // Only the main pie takes the accent; the detail pie stays on the grey steps.
    const shades = accent ? Piece.ramp(rows.length) : Piece.ramp(rows.length+1).slice(1);
    rows.forEach(([name,value],i) => {
      const end = angle + 2*Math.PI*value/sum;
      const point = a => [cx+radius*Math.cos(a),103+radius*Math.sin(a)].join(',');
      path('M'+cx+',103 L'+point(angle)+' A'+radius+','+radius+' 0 '+Number(end-angle>Math.PI)+' 1 '+point(end)+' Z',
        {fill:shades[i],stroke:'var(--bg)'});
      box(legendX,167+i*17,9,9,{fill:shades[i],stroke:'none'});
      label(legendX+15,176+i*17,name+' '+Math.round(value/total*100)+'%',{'text-anchor':'start'});
      angle = end;
    });
  }
  label(85,24,'전체 주문');
  label(270,24,'기타 세부 구성');
  pie(main,85,61,halfAngle,31,true);
  pie(d.details,270,39,-Math.PI/2,226,false);
}

function rain(d, {label,line,mark,path,box}) {
  const x = v => 58 + (v-d.domain[0])*288/(d.domain[1]-d.domain[0]);
  const samples = d.groups.map(([name,values]) => {
    const sorted = [...values].sort((a,b)=>a-b);
    const density = d3.range(101).map(i=>{
      const v = d.domain[0] + i*(d.domain[1]-d.domain[0])/100;
      return [x(v),d3.mean(sorted,n=>Math.exp(-0.5*((v-n)/d.bandwidth)**2))];
    });
    return {name, sorted, density};
  });
  const peak = d3.max(samples,s=>d3.max(s.density,p=>p[1]));
  samples.forEach(({name,sorted,density},i)=>{
    const y = 58+i*85;
    path(d3.area().x(p=>p[0]).y0(y).y1(p=>y-36*p[1]/peak)(density),{fill:'var(--hair)'});
    label(44,y+7,name,{'text-anchor':'end'});
    const [q1,median,q3] = [0.25,0.5,0.75].map(p=>d3.quantileSorted(sorted,p));
    const inner = sorted.filter(n=>n>=q1-1.5*(q3-q1) && n<=q3+1.5*(q3-q1));
    const ends = [x(inner[0]),x(inner.at(-1))];
    line(ends[0],y+9,ends[1],y+9,{stroke:'var(--muted)'});
    ends.forEach(v=>line(v,y+5,v,y+13,{stroke:'var(--muted)'}));
    box(x(q1),y+4,x(q3)-x(q1),10,{fill:'var(--bg)',stroke:'var(--muted)'});
    line(x(median),y+4,x(median),y+14,{stroke:'var(--ink)','stroke-width':2});
    const stacks = new Map();
    sorted.forEach(v=>{
      const level = stacks.get(v) || 0;
      mark('circle',{cx:x(v),cy:y+22+level*5,r:2,fill:'var(--muted)'});
      stacks.set(v,level+1);
    });
  });
  line(58,194,346,194);
  d3.ticks(...d.domain,5).forEach(v=>label(x(v),211,v));
  label(200,234,'대기 시간(분)');
}

function bundled(d, {path,label,mark}) {
  const root = d3.cluster().size([2*Math.PI,84])(d3.hierarchy(d.tree));
  const leaves = new Map(root.leaves().map(n=>[n.data.name,n]));
  const radial = d3.lineRadial().curve(d3.curveBundle.beta(0.88)).angle(n=>n.x).radius(n=>n.y);
  d.links.forEach(([a,b])=>path(radial(leaves.get(a).path(leaves.get(b))),{
    transform:'translate(180 120)',stroke:'var(--muted)','stroke-opacity':0.6,'stroke-width':1.4
  }));
  root.children.forEach(group=>{
    const angles = group.leaves().map(n=>n.x);
    const arc = d3.arc().innerRadius(87).outerRadius(89).startAngle(Math.min(...angles)-0.11).endAngle(Math.max(...angles)+0.11);
    path(arc(),{transform:'translate(180 120)',fill:'var(--muted)',stroke:'none'});
  });
  leaves.forEach(n=>{
    const sx=Math.sin(n.x), sy=-Math.cos(n.x);
    mark('circle',{cx:180+84*sx,cy:120+84*sy,r:2.5,fill:'var(--ink)'});
    label(180+96*sx,124+96*sy,n.data.name,{'text-anchor':sx>0.1?'start':sx< -0.1?'end':'middle'});
  });
}

function flow(d, {path, label, mark}) {
  d.regions.forEach(shape=>path(shape,{fill:'var(--hair)',stroke:'var(--bg)','stroke-width':2}));
  d.routes.forEach(([from,to,count,bend])=>{
    const [ax,ay] = d.places[from], [bx,by] = d.places[to];
    const cx=(ax+bx)/2, cy=(ay+by)/2+bend;
    const angle=Math.atan2(by-cy,bx-cx);
    const tipX=bx-5*Math.cos(angle), tipY=by-5*Math.sin(angle);
    const width=count/d.unitsPerWidth;
    const length=6+width, wing=2+width*0.65;
    const tailX=tipX-length*Math.cos(angle), tailY=tipY-length*Math.sin(angle);
    path('M'+ax+' '+ay+' Q'+cx+' '+cy+' '+tailX+' '+tailY, {stroke:'var(--muted)','stroke-width':width});
    path('M'+tipX+' '+tipY+' L'+(tailX-wing*Math.sin(angle))+' '+(tailY+wing*Math.cos(angle))+' L'+(tailX+wing*Math.sin(angle))+' '+(tailY-wing*Math.cos(angle))+' Z',{fill:'var(--muted)',stroke:'none'});
  });
  Object.entries(d.places).forEach(([name,[x,y,offset]])=>{
    mark('circle',{cx:x,cy:y,r:3,fill:'var(--ink)'});
    label(x,y+offset,name,{'paint-order':'stroke',stroke:'var(--bg)','stroke-width':3});
  });
  [20,60].forEach((n,i)=>{
    const left=82+i*104;
    path('M'+left+' 222h24',{'stroke-width':n/d.unitsPerWidth});
    label(left+30,226,n+'건',{'text-anchor':'start'});
  });
}

function requirement(d,{box,label,line,arrow}) {
  function card(x,y,w,tag,name,id) {
    box(x,y,w,56,{stroke:'var(--muted)'});
    label(x+w/2,y+15,'«'+tag+'»', {fill:'var(--muted)'});
    line(x,y+21,x+w,y+21);
    label(x+w/2,y+43,id+'  '+name);
  }
  card(91,8,178,'요구사항',d.requirement.name,d.requirement.id);
  d.elements.forEach(([tag,name,relation],i)=>{
    const cx=90+i*180;
    card(cx-75,170,150,tag,name,'');
    const target=140+i*80;
    const edge=target+(i===0?-1:1)*24;
    const dash={stroke:'var(--muted)','stroke-dasharray':'4 3'};
    line(cx,170,cx,104,dash);
    line(cx,104,edge,104,dash);
    line(edge,104,target,67,dash);
    const angle=Math.atan2(67-104,target-edge);
    for(const delta of [-0.48,0.48]) line(target,67,target-8*Math.cos(angle+delta),67-8*Math.sin(angle+delta),{stroke:'var(--muted)'});
    label(cx+(i===0?28:-28),142,'«'+relation+'»');
  });
}

function forces(d,{box,label,arrow}) {
  const cells=[[180,35],[58,120],[302,120],[180,205],[180,120]];
  arrow(180,60,180,94);
  arrow(108,120,129,120);
  arrow(252,120,231,120);
  arrow(180,180,180,146);
  cells.forEach(([x,y],i)=>{
    box(x-48,y-23,96,46,{stroke:'var(--muted)'});
    label(x,y-2,d.rows[i][0],{'font-weight':600});
    label(x,y+15,d.rows[i][1],{fill:'var(--muted)'});
  });
}

function agenda(d,{label,line}) {
  line(15,23,345,23);
  const step=188/d.items.length;
  d.items.forEach(([name,time],i)=>{
    const y=23+step*(i+0.5)+5;
    label(18,y,String(i+1).padStart(2,'0'),{'text-anchor':'start',fill:'var(--muted)'});
    label(63,y,name,{'text-anchor':'start','font-size':17,'font-weight':550});
    label(342,y,time+'분',{'text-anchor':'end',fill:'var(--muted)'});
    line(15,23+step*(i+1),345,23+step*(i+1));
  });
}

const pieces = [
  {
    id:'proportional-symbol', kind:'비례 면적', en:'Proportional area chart', aliases:['면적 비교','비례 원'],
    answer:'비교', draw:proportional, expression:['값에 비례하는 원 넓이','공통 밑선'],
    oneLiner:'채널별 문의 건수를 원 넓이로 비교한다.', shape:'rows: [채널, 양수 건수][]',
    use:'양이 몇 배 차이 나는지 대략 비교할 때', avoid:'작은 차이를 읽을 때는 공통 축의 막대 차트 사용',
    data:{kicker:'상담 접수',title:'채널별 문의 건수',note:'원의 넓이가 문의 건수에 비례함. 예시 데이터',
      rows:[['방문',16],['전화',36],['채팅',64],['게시판',100]]}
  },
  {
    id:'highlight-table', kind:'강조 표', en:'Highlight table', aliases:['조건부 서식 표','색칠 표'],
    answer:'비교', draw:highlight, expression:['값에 따른 셀 명도','셀 안의 수치'],
    oneLiner:'접수 건수를 셀에 적고 같은 척도로 명도를 매긴다.', shape:'columns: 요일[], rows: [창구, 요일별 건수...][]',
    use:'행과 열에서 값이 몰리는 곳과 정확한 수치를 함께 읽을 때', avoid:'한 항목의 연속된 변화를 볼 때는 선 차트 사용',
    data:{kicker:'상담 창구',title:'창구와 요일별 접수 건수',note:'진한 칸일수록 접수 건수가 많음. 예시 데이터',
      columns:['월','화','수','목','금'],rows:[['배송',18,26,31,22,14],['결제',12,17,23,19,16],['교환',8,11,14,24,29],['반품',9,13,16,21,25]]}
  },
  {
    id:'kagi',kind:'카기',en:'Kagi chart',aliases:['카기 차트'], answer:'추이',draw:kagi,
    expression:['반전 폭 기준 열 이동','직전 고점과 저점 돌파에 따른 선 굵기'],
    oneLiner:'가격이 정한 폭만큼 반전할 때 열을 옮기고 이전 고점과 저점 돌파를 선 굵기로 보인다.',
    shape:'prices: 관측 순서의 가격 지수[], reversal: 양의 반전 폭',
    use:'작은 가격 등락을 접고 주요 반전과 고점 돌파를 볼 때', avoid:'변동 사이의 실제 경과 시간이 중요하면 날짜 축 선 차트 사용',
    data:{kicker:'원료 가격',title:'가격 지수의 반전',note:'반전 폭 3점. 직전 고점 돌파 뒤 굵은 선, 저점 이탈 뒤 가는 선. 예시 데이터',
      prices:[100,98,95,96,101,103,101,98,96,94,95,100,104,106,103,101,104,108,110,108,104,100,98,101,105],reversal:3}
  },
  {
    id:'pie-of-pie',kind:'원형 대 원형',en:'Pie of pie',aliases:['원형 대 원형(엑셀)','원형 대 가로 막대형(엑셀)','보조 원형'],
    answer:'구성',draw:pies,expression:['기타 조각의 보조 원형','분해 범위 연결선'],
    oneLiner:'전체 주문에서 기타로 묶은 항목을 옆 원에 풀어 보인다.',shape:'main, details: [항목, 양수 건수][]',
    use:'전체 구성을 유지하면서 작은 항목 묶음의 내역을 보여 줄 때',avoid:'비슷한 비율을 정밀하게 비교할 때는 정렬한 가로 막대 사용',
    data:{kicker:'주문 구성',title:'전체 주문과 기타 품목',note:'두 원의 백분율 분모는 전체 주문 건수. 예시 데이터',
      main:[['문구',42],['수납',25],['조명',15]],details:[['포장',9],['부품',6],['소모품',3]]}
  },
  {
    id:'raincloud',kind:'레인클라우드',en:'Raincloud plot',aliases:['비구름 그림'],answer:'분포',draw:rain,d3:true,
    expression:['반쪽 커널 밀도','사분위 상자와 중앙값','개별 관측점'],
    oneLiner:'같은 대기 시간 표본의 밀도와 사분위 범위, 개별 관측값을 한 축에 겹쳐 읽는다.',
    shape:'groups: [창구, 대기 시간[]] 두 행, domain: [최솟값, 최댓값], bandwidth: 밀도 대역폭',
    use:'집단 간 분포 모양과 개별 관측값을 함께 볼 때',avoid:'표본이 몇 개뿐이면 밀도 추정 대신 점도표 사용',
    data:{kicker:'상담 창구',title:'두 창구의 대기 시간 분포',note:'점 하나는 방문 한 건. 상자는 가운데 50%의 대기 시간. 예시 데이터',
      groups:[['동관',[5,6,7,8,8,9,9,10,10,10,11,11,12,13,14,16,18,22]],['서관',[7,9,10,12,13,14,14,15,16,16,17,17,18,18,19,20,22,24]]],domain:[0,30],bandwidth:1.7}
  },
  {
    id:'edge-bundling',kind:'엣지 번들링',en:'Edge bundling',aliases:['묶음 연결도'],answer:'연결',draw:bundled,d3:true,
    expression:['계층 경로를 따르는 곡선 묶음','원 둘레의 말단 항목'],
    oneLiner:'문서 간 참조선을 업무 분류의 공통 가지를 따라 묶어 그린다.',shape:'tree: {name, children} 계층, links: [출발 잎 이름, 도착 잎 이름][]',
    use:'계층으로 분류된 항목 사이에서 연결이 모이는 방향을 볼 때',avoid:'개별 연결의 유무를 빠짐없이 찾아야 할 때는 인접 행렬 사용',
    data:{kicker:'문서 참조',title:'업무 분류별 문서 연결',note:'바깥 호는 같은 업무 분류, 안쪽 곡선은 문서 간 참조. 예시 데이터',
      tree:{name:'업무',children:Object.entries({기획:['조사','설계','검토'],생산:['조립','가공','검사'],유통:['입고','포장','배송'],지원:['접수','응대','정산']}).map(([name,items])=>({name,children:items.map(name=>({name}))}))},
      links:[['조사','접수'],['조사','응대'],['설계','조립'],['설계','가공'],['검토','검사'],['조립','입고'],['가공','입고'],['검사','포장'],['입고','정산'],['배송','응대'],['포장','접수'],['검토','정산']]}
  },
  {
    id:'flow-map',kind:'흐름 지도',en:'Flow map',aliases:['이동 지도','연결 지도','OD 지도'],answer:'공간',draw:flow,
    expression:['가상 구역','화살표 방향','물량에 비례한 선 굵기'],
    oneLiner:'가상 구역의 거점 간 운송 방향을 화살표로, 운송 건수를 선 굵기로 나타낸다.',
    shape:'regions: SVG 경로[], places: {거점: [x,y,라벨 세로 간격]}, routes: [출발,도착,건수,세로 굴곡][], unitsPerWidth: 굵기 단위당 건수',
    use:'출발지와 도착지 사이의 물량을 위치와 함께 볼 때',avoid:'노선이 과도하게 겹치면 출발지와 도착지를 교차한 행렬 사용',
    data:{kicker:'거점 운송',title:'거점 사이의 운송 방향과 물량',note:'가상 구역의 거점별 운송 건수. 예시 데이터',unitsPerWidth:10,
      regions:['M18 98L48 49L93 36L128 48L146 93L104 133L40 142Z','M93 36L153 18L211 32L234 64L219 106L146 93L128 48Z','M234 64L277 48L322 64L345 109L310 139L255 146L219 106Z','M40 142L104 133L146 93L219 106L212 157L162 186L88 184L54 165Z','M219 106L255 146L310 139L287 177L249 191L201 179L162 186L212 157Z'],
      places:{서고:[63,106,20],북고:[174,57,-10],동고:[290,103,-10],남고:[180,163,20]},
      routes:[['서고','북고',20,-22],['서고','남고',60,21],['북고','동고',40,-5],['남고','동고',30,12]]}
  },
  {
    id:'requirement',kind:'요구사항 다이어그램',en:'Requirement diagram',aliases:['요구 추적도'],answer:'과정·구조',draw:requirement,
    expression:['식별자와 요구 문장','충족 및 검증 의존 관계'],oneLiner:'요구사항에 이를 충족하는 구성 요소와 검증하는 시험을 연결한다.',
    shape:'requirement: {id,name}, elements: [유형, 이름, 관계] 두 행',use:'요구를 구현하는 요소와 합격 여부를 판정하는 시험을 추적할 때',
    avoid:'시간 순서에 따른 실행 절차를 설명할 때는 흐름도 사용',
    data:{kicker:'보관 설비',title:'온도 유지 요구의 구현과 검증',note:'점선 화살표는 각 요소가 근거로 삼는 요구사항을 가리킴. 예시 데이터',
      requirement:{id:'R01',name:'보관 온도 5도 이하'},elements:[['구성 요소','냉각 장치','충족'],['시험 사례','온도 유지 시험','검증']]}
  },
  {
    id:'five-forces',kind:'5 Forces',en:'Porter five forces',aliases:['5 포스','산업 구조 분석'],answer:'개념 비교',draw:forces,
    expression:['중앙의 기존 경쟁','주변의 네 경쟁 요인'],oneLiner:'기존 업체 간 경쟁을 중심에 두고 진입자와 대체재의 위협, 공급자와 구매자의 교섭력을 배치한다.',
    shape:'rows: [요인, 사례] 다섯 행(진입, 공급, 구매, 대체, 기존 경쟁)',use:'한 산업의 수익성에 영향을 주는 경쟁 요인을 살필 때',
    avoid:'개별 기업의 내부 역량과 외부 환경을 나눌 때는 SWOT 분석 사용',
    data:{kicker:'공유 창고 산업',title:'공유 창고의 다섯 경쟁 요인',note:'각 요인 아래에는 해당 압력의 원인을 표시함. 예시 데이터',
      rows:[['진입자 위협','낮은 진입 비용'],['공급자 교섭력','부지 부족'],['구매자 교섭력','쉬운 업체 변경'],['대체재 위협','자가 보관'],['기존 업체 경쟁','요금 경쟁']]}
  },
  {
    id:'agenda',kind:'목차 장',en:'Agenda',aliases:['안건','목차'],answer:'과정·구조',draw:agenda,
    expression:['순번을 붙인 안건 목록','안건별 배정 시간'],oneLiner:'운영 회의의 안건을 논의 순서대로 놓고 각 안건의 시간을 표시한다.',
    shape:'items: [안건, 배정 시간(분)][]',use:'발표나 회의 시작에 안건과 논의 순서를 공유할 때',
    avoid:'여러 세션의 시작 시각과 동시 진행을 보일 때는 일정표 사용',
    data:{kicker:'월간 운영 회의',title:'운영 회의 안건과 배정 시간',note:'네 안건의 총 배정 시간은 40분. 예시 데이터',
      items:[['지난달 운영 결과',8],['문의 유형과 원인',12],['개선안 검토',15],['담당자와 일정',5]]}
  }
];

for (const piece of pieces) {
  const slug = 'base-' + piece.id;
  const html = page({
    slug, data:piece.data, libs:piece.d3 ? ['d3.min.js'] : [],
    draw:'(' + canvas.toString() + ')(D, ' + piece.draw.toString() + ');'
  });
  const meta = {
    slug, type:piece.id, family:['과정·구조','개념 비교'].includes(piece.answer) ? 'infographic' : 'chart',
    kind:piece.kind, ko:piece.kind, en:piece.en, aliases:[...piece.aliases,piece.en],
    oneLiner:piece.oneLiner, answers:[piece.answer], expression:piece.expression,
    dataShape:'kicker, title, note, ' + piece.shape, useWhen:piece.use, avoid:piece.avoid,
    motion:'none', motionRef:[], origin:{type:'original',from:piece.d3 ? 'D3 기본 예제 꼴' : 'SVG 직접 작성'},
    license:'MIT', credits:piece.d3 ? [{title:'D3 7.9.2',url:'https://github.com/d3/d3',license:'ISC'}] : [],
    track:'base',engine:piece.d3 ? 'd3' : 'svg'
  };
  write(slug, html, meta, {preview:process.argv.includes('--preview')});
}
console.log('OSS vocab2 ' + pieces.length);
