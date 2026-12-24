// Geometry in SVG coordinates. Angles increase clockwise on the page.
import {createRequire} from 'node:module';
export const PHI = (1 + Math.sqrt(5)) / 2;
const EPS = 1e-9;
const need = (ok, message) => { if (!ok) throw Error(message); };
function num(x, lo = -100000, hi = 100000) {
  need(Number.isFinite(x) && x >= lo && x <= hi, 'Expected a number in [' + lo + ', ' + hi + ']');
  return x;
}
function integer(x, lo, hi) {
  need(Number.isInteger(x), 'Expected integer');
  return num(x, lo, hi);
}
function point(p) {
  need(Array.isArray(p) && p.length === 2, 'Use [x,y] coordinates');
  return [num(p[0]), num(p[1])];
}
function vertices(input, closed = false) {
  need(Array.isArray(input) && input.length <= 1024, 'Use up to 1024 points');
  const ps = input.map(point);
  if (closed && ps.length && distance(ps[0], ps.at(-1)) <= EPS) ps.pop();
  need(ps.length >= (closed ? 3 : 2), 'Too few points');
  return ps;
}
const distance = ([x,y],[a,b]) => Math.hypot(x-a, y-b);
const add = ([x,y],[u,v],s=1) => [x+u*s, y+v*s];
const sub = (a,b) => add(a,b,-1);
const dot = ([x,y],[u,v]) => x*u + y*v;
const perp = ([x,y]) => [-y,x];
const format = digits => {
  integer(digits,0,6);
  return n => String(Number(n.toFixed(digits)));
};

/** Return zero, one or two points. Coincident circles have no unique solution. */
export function circleCircle(a, r, b, s) {
  point(a); point(b); num(r,EPS); num(s,EPS);
  const d = distance(a,b);
  if (d < EPS && Math.abs(r-s) < EPS) throw Error('Coincident circles');
  if (d < EPS || d > r+s+EPS || d < Math.abs(r-s)-EPS) return [];
  const unit = sub(b,a).map(x=>x/d);
  const t = ((r-s)*(r+s)/d + d)/2;
  const mid = add(a,unit,t);
  if (Math.abs(d-(r+s)) <= EPS || Math.abs(d-Math.abs(r-s)) <= EPS) return [mid];
  const h = Math.sqrt(Math.max(0, (r-t)*(r+t)));
  return [add(mid,perp(unit),h), add(mid,perp(unit),-h)];
}

/** Ordered in the direction from a to b, optionally restricted to the segment. */
export function lineCircle(a, b, center, r, {segment=false}={}) {
  point(a); point(b); point(center); num(r,EPS);
  const length = distance(a,b);
  need(length > EPS, 'Line needs two distinct points');
  const u = sub(b,a).map(x=>x/length);
  const t = dot(sub(center,a),u);
  const h = Math.abs(dot(sub(center,a),perp(u)));
  if (h > r+EPS) return [];
  const d = Math.sqrt(Math.max(0,(r-h)*(r+h)));
  return (Math.abs(r-h) <= EPS ? [t] : [t-d,t+d])
    .filter(v => !segment || (v >= -EPS && v <= length+EPS))
    .map(v => add(a,u,v));
}

/** Iterative Ramer–Douglas–Peucker on an open polyline. */
export function simplify(input, tolerance=0.1) {
  const ps = vertices(input);
  num(tolerance,0);
  if (!tolerance) return ps;
  const last = ps.length-1, keep = new Set([0,last]), stack = [[0,last]];
  while (stack.length) {
    const [i,j] = stack.pop(), v = sub(ps[j],ps[i]), l2 = dot(v,v);
    let max = tolerance, split;
    for (let k=i+1;k<j;k++) {
      const t = l2 ? Math.max(0,Math.min(1,dot(sub(ps[k],ps[i]),v)/l2)) : 0;
      const d = distance(ps[k],add(ps[i],v,t));
      if (d > max) { max = d; split = k; }
    }
    if (split !== undefined) { keep.add(split); stack.push([i,split],[split,j]); }
  }
  return ps.filter((p,i)=>keep.has(i));
}

/** Interpolating Catmull–Rom spline with a shared tangent at each anchor. */
export function smoothBezier(input, {closed=false,tension=1,precision=3}={}) {
  need(typeof closed === 'boolean', 'closed must be boolean');
  const ps = vertices(input,closed), n = ps.length;
  const p = i => ps[closed ? (i+n)%n : Math.max(0,Math.min(n-1,i))];
  const f = format(precision), xy = q => q.map(f).join(' ');
  const k = num(tension,0,1)/6;
  let d = 'M'+xy(p(0));
  for (let i=0;i<(closed ? n : n-1);i++) {
    need(distance(p(i),p(i+1)) > EPS,'Repeated curve anchor');
    const c1 = add(p(i),sub(p(i+1),p(i-1)),k);
    const c2 = add(p(i+1),sub(p(i),p(i+2)),k);
    d += 'C'+[c1,c2,p(i+1)].map(xy).join(' ');
  }
  return d + (closed ? 'Z' : '');
}

/** Circular tangent fillets or straight chamfers. Fit all cuts by one shared scale. */
export function cornerPath(input, {radius=0,chamfer=0,precision=3}={}) {
  num(radius,0); num(chamfer,0);
  need(!(radius && chamfer), 'Choose radius or chamfer');
  const ps = vertices(input,true), n = ps.length;
  const f = format(precision), xy = p=>p.map(f).join(' ');
  const corners = ps.map((p,i)=>{
    const a = ps[(i+n-1)%n], b = ps[(i+1)%n];
    const da = distance(a,p), db = distance(b,p);
    need(da > EPS && db > EPS, 'Repeated polygon vertex');
    const u = sub(a,p).map(x=>x/da), v = sub(b,p).map(x=>x/db);
    const cos = dot(u,v), cross = dot(perp(u),v);
    need(!((radius || chamfer) && Math.abs(cross) < EPS && cos > 0), 'Cannot round a reversal');
    const cut = Math.abs(cross) < EPS ? 0 : (chamfer || radius*(1+cos)/Math.abs(cross));
    return {p,u,v,cut,sweep:cross < 0 ? 1 : 0,edge:db};
  });
  const scale = Math.min(1,...corners.map((c,i)=>c.edge/(c.cut+corners[(i+1)%n].cut || EPS)));
  const r = f(radius*scale);
  return corners.map(({p,u,v,cut,sweep},i)=>{
    const move = i ? 'L' : 'M';
    if (!cut) return move+xy(p);
    const arc = radius ? 'A'+r+' '+r+' 0 0 '+sweep+' ' : 'L';
    return move+xy(add(p,u,cut*scale))+arc+xy(add(p,v,cut*scale));
  }).join('')+'Z';
}

// Parse complete path argument tuples, including tightly packed SVG arc flags.
export function roundPath(d, precision=3) {
  need(typeof d === 'string' && d.length<=32000 && /^\s*[Mm]/.test(d),'Expected SVG path starting with M');
  const f = format(precision);
  const arity = {M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,A:7,Z:0};
  const number = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?/y;
  const ws = () => { while (i<d.length && /\s/.test(d[i])) i++; };
  let i=0, cmd='', out='', count=0;
  ws();
  while (i<d.length) {
    const explicit = /[MmLlHhVvCcSsQqTtAaZz]/.test(d[i]);
    if (explicit) cmd = d[i++];
    need(cmd && ++count <= 2048, 'Expected command or path too long');
    const op = cmd.toUpperCase(), args = [];
    for (let j=0;j<arity[op];j++) {
      ws();
      if ((j || !explicit) && d[i]===',') { i++; ws(); }
      if (op==='A' && (j===3 || j===4)) {
        need(d[i]==='0' || d[i]==='1','Arc flags must be 0 or 1');
        args.push(d[i++]);
      } else {
        number.lastIndex = i;
        const token = number.exec(d);
        need(token,'Invalid SVG path at '+i);
        args.push(f(num(Number(token[0]),op==='A' && j<2 ? 0 : -100000)));
        i = number.lastIndex;
      }
    }
    out += cmd+args.join(' ');
    if (op==='M') cmd = cmd==='M' ? 'L' : 'l';
    if (op==='Z') cmd = '';
    ws();
  }
  return out;
}

let canvas;
function pathEngine() {
  if (canvas) return canvas;
  const previous = process.env.DISABLE_SYSTEM_FONTS_LOAD;
  try {
    process.env.DISABLE_SYSTEM_FONTS_LOAD = '1';
    canvas = createRequire(process.execPath)('@napi-rs/canvas');
    return canvas;
  } catch (e) {
    throw Error('Boolean paths require the bundled Codex Node runtime. '+e.message);
  } finally {
    if (previous === undefined) delete process.env.DISABLE_SYSTEM_FONTS_LOAD;
    else process.env.DISABLE_SYSTEM_FONTS_LOAD = previous;
  }
}

const operations = {union:'Union',difference:'Difference',intersection:'Intersect'};
/** Use fill-rule="evenodd" on the result. An empty result is returned as an empty string. */
export function pathBoolean(d1,d2,op,precision=3) {
  need(typeof op==='string' && Object.hasOwn(operations,op),'Invalid boolean operation');
  const ds = [d1,d2].map(d=>roundPath(d,6));
  need(ds.every(d=>(d.match(/[a-z]/gi)||[]).length<=512), 'Simplify before a boolean operation');
  const {Path2D,PathOp} = pathEngine();
  const [a,b] = ds.map(d=>new Path2D(d));
  // Preserve even-odd contours: native asWinding() can fill concentric arc holes.
  const d = a.op(b,PathOp[operations[op]]).toSVGString();
  return d ? roundPath(d,precision) : '';
}

function keys(obj, allowed) {
  need(obj && typeof obj==='object' && !Array.isArray(obj) &&
    [null,Object.prototype].includes(Object.getPrototypeOf(obj)), 'Expected a JSON object');
  for (const key of Object.keys(obj)) need(allowed.includes(key), 'Unknown field: '+key);
}

/** Return SVG transform strings, including the original instance. */
export function repeatTransforms(repeat, origin=[0,0], precision=3) {
  if (repeat===undefined) return [''];
  const f = format(precision);
  if (repeat?.type==='mirror') {
    keys(repeat,['type','axis','at']);
    need(['x','y'].includes(repeat.axis),'Use mirror axis x or y');
    const x = repeat.axis==='x', at = num(repeat.at ?? point(origin)[x ? 0 : 1]);
    return ['',x ? 'matrix(-1 0 0 1 '+f(2*at)+' 0)' : 'matrix(1 0 0 -1 0 '+f(2*at)+')'];
  }
  const count = integer(repeat?.count,1,128);
  if (repeat.type==='linear') {
    keys(repeat,['type','count','step']);
    const [x,y] = point(repeat.step);
    return Array.from({length:count},(_,i)=>i ? 'translate('+f(i*x)+' '+f(i*y)+')' : '');
  }
  need(repeat.type==='rotate','Use linear, mirror or rotate');
  keys(repeat,['type','count','center','start','angle']);
  const center = point(repeat.center ?? origin).map(f).join(' ');
  const start = num(repeat.start ?? 0), angle = num(repeat.angle ?? 360/count);
  return Array.from({length:count},(_,i)=>'rotate('+f(start+i*angle)+' '+center+')');
}

/** Grid lines as endpoint pairs. Golden divisions are 1/φ and 1−1/φ. */
export function gridLines(width,height,grid={}) {
  num(width,1); num(height,1);
  keys(grid,['columns','rows','golden','rings','spokes']);
  const cols = integer(grid.columns ?? 12,1,128), rows = integer(grid.rows ?? cols,1,128);
  const golden = grid.golden ?? true;
  need(typeof golden==='boolean','grid.golden must be a boolean');
  const rings = grid.rings ?? [], count = integer(grid.spokes ?? 0,0,128);
  need(Array.isArray(rings) && rings.length<=32,'Use at most 32 guide rings');
  const center = [width/2,height/2], radius = Math.min(width,height)/2;
  const vertical = t=>[[t*width,0],[t*width,height]];
  const horizontal = t=>[[0,t*height],[width,t*height]];
  return {
    modules:[...Array.from({length:cols-1},(_,i)=>vertical((i+1)/cols)),
      ...Array.from({length:rows-1},(_,i)=>horizontal((i+1)/rows))],
    golden:golden ? [1-1/PHI,1/PHI].flatMap(t=>[vertical(t),horizontal(t)]) : [],
    axes:[vertical(.5),horizontal(.5)],
    rings:rings.map(r=>num(r,.001,8192)),
    spokes:Array.from({length:count},(_,i)=>{
      const t = 2*Math.PI*i/count;
      return [center,add(center,[Math.sin(t),-Math.cos(t)],radius)];
    })
  };
}

/** Estimate ink centroid from one alpha byte per pixel, then suggest a translation. */
export function opticalOffset(alpha,w,h,{width=w,height=h,strength=1}={}) {
  integer(w,1,8192); integer(h,1,8192);
  num(width,1); num(height,1); num(strength,0,1);
  need(alpha instanceof Uint8Array && alpha.length===w*h,'Expected an 8-bit alpha plane');
  let sum=0,x=0,y=0;
  for (let i=0;i<alpha.length;i++) {
    const a = alpha[i];
    sum += a;
    x += (i%w + .5)*a;
    y += (Math.floor(i/w)+.5)*a;
  }
  need(sum,'Empty alpha plane');
  const center = [width*x/sum/w,height*y/sum/h];
  return {center,offset:sub([width/2,height/2],center).map(v=>strength*v)};
}

const shapeFields = {
  circle:['center','r'], rect:['at','width','height','radius','chamfer'],
  polygon:['points','radius','chamfer'], polyline:['points','tolerance'],
  curve:['points','closed','tension'], path:['d'],
  union:['parts'], difference:['parts'], intersection:['parts']
};
const layerFields = ['id','fill','stroke','strokeWidth','opacity','offset','repeat'];
function geometry(shape,precision,layer=true) {
  const type = shape?.type;
  need(typeof type==='string' && Object.hasOwn(shapeFields,type),'Invalid shape type');
  keys(shape,['type',...shapeFields[type],...(layer ? layerFields : [])]);
  const f = format(precision);
  const poly = ps=>'M'+ps.map(p=>p.map(f).join(' ')).join('L');
  if (type==='path') return {d:roundPath(shape.d,precision)};
  if (type==='circle') {
    const [x,y] = point(shape.center), r = num(shape.r,.001);
    const arc = 'A'+f(r)+' '+f(r)+' 0 1 0 ';
    const d = 'M'+f(x-r)+' '+f(y)+arc+f(x+r)+' '+f(y)+arc+f(x-r)+' '+f(y)+'Z';
    return {d,guide:d+'M'+f(x-r)+' '+f(y)+'h'+f(2*r)+'M'+f(x)+' '+f(y-r)+'v'+f(2*r)};
  }
  if (type==='polyline') {
    const ps = simplify(shape.points,shape.tolerance ?? 0);
    return {d:poly(ps),guide:poly(shape.points)};
  }
  if (type==='curve') {
    const d = smoothBezier(shape.points,{closed:shape.closed,tension:shape.tension,precision});
    return {d,guide:poly(shape.points)+(shape.closed ? 'Z' : '')};
  }
  if (type==='polygon' || type==='rect') {
    let ps = shape.points;
    if (type==='rect') {
      const [x,y] = point(shape.at), w = num(shape.width,.001), h = num(shape.height,.001);
      ps = [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    }
    const d = cornerPath(ps,{radius:shape.radius,chamfer:shape.chamfer,precision});
    return {d,guide:poly(ps)+'Z'};
  }
  need(layer && Array.isArray(shape.parts) && shape.parts.length===2,
    'Boolean shapes take exactly two primitive parts');
  const [a,b] = shape.parts.map(part=>geometry(part,6,false).d);
  const d = pathBoolean(a,b,type,precision);
  need(d,'Boolean result is empty');
  return {d,guide:a+b};
}

function label(text) {
  need(typeof text==='string' && text.length<=1024 && text.isWellFormed() &&
    !/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/.test(text),'Invalid title or description');
  return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}
function paint(value) {
  need(typeof value==='string' && /^(?:none|currentColor|#[\da-fA-F]{3}|#[\da-fA-F]{6})$/.test(value),
    'Use #RGB, #RRGGBB, currentColor or none');
  return value;
}
const transform = value=>value ? ' transform="'+value+'"' : '';
const path = (d,t='')=>'<path'+transform(t)+' d="'+d+'"/>';
function overlay(w,h,grid,construction) {
  const lines = gridLines(w,h,grid);
  const f = format(4);
  // Shorten guide line ends without shifting the actual axes or grid pitch.
  const edge = Math.min(w,h)*.012;
  const cap = (v,max)=>v===0 ? edge : v===max ? max-edge : v;
  const layer = (lineSet,color,weight) => {
    if (!lineSet.length) return '';
    const d = lineSet.map(line=>'M'+line.map(([x,y])=>[cap(x,w),cap(y,h)].map(f).join(' ')).join('L')).join('');
    return '    <path stroke="'+color+'" stroke-width="'+f(Math.min(w,h)*weight)+'" d="'+d+'"/>';
  };
  return ['  <g id="_guides" fill="none" opacity=".65">',
    layer(lines.modules,'#8AAAB7',.001),layer(lines.golden,'#DC8822',.0024),
    layer(lines.axes,'#4584D9',.002),layer(lines.spokes,'#4584D9',.0018),
    ...lines.rings.map(r=>'    <circle cx="'+w/2+'" cy="'+h/2+'" r="'+r+
      '" stroke="#DC8822" stroke-width="'+f(Math.min(w,h)*.002)+'"/>'),
    '    <g stroke="#00B6AA" stroke-width="'+f(Math.min(w,h)*.0025)+'">',
    ...construction,'    </g>','  </g>'].filter(Boolean).join('\n');
}

/** Render a closed JSON vocabulary to standalone static SVG. No markup interpolation. */
export function drawDesign(spec, {guides=false}={}) {
  keys(spec,['title','desc','width','height','color','precision','offset','grid','layers']);
  const w = num(spec.width ?? 96,1,8192), h = num(spec.height ?? 96,1,8192);
  const precision = integer(spec.precision ?? 3,1,6), f = format(precision);
  const title = label(spec.title), desc = label(spec.desc ?? '');
  need(title.trim(),'Supply a title');
  const color = paint(spec.color ?? '#182329');
  need(color.startsWith('#'),'Use a hex root color');
  const [dx,dy] = point(spec.offset ?? [0,0]);
  need(Array.isArray(spec.layers) && spec.layers.length>=1 && spec.layers.length<=64, 'Use 1–64 layers');
  if (spec.grid !== undefined && !guides) gridLines(w,h,spec.grid);
  const ids = new Set(), construction = [];
  const lines = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" color="'+color+'">',
    '  <title>'+title+'</title>'];
  if (desc) lines.push('  <desc>'+desc+'</desc>');
  let size = 0;
  for (const [index,shape] of spec.layers.entries()) {
    try {
      const id = shape?.id;
      need(typeof id==='string' && /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(id) && !ids.has(id),
        'Use a unique layer id starting with an ASCII letter');
      ids.add(id);
      const {d,guide} = geometry(shape,precision);
      const reps = repeatTransforms(shape.repeat,[w/2,h/2],precision);
      const [x,y] = add(point(shape.offset ?? [0,0]),[dx,dy]);
      const shift = x || y ? 'translate('+f(x)+' '+f(y)+')' : '';
      const paintFill = paint(shape.fill ?? 'currentColor'), stroke = paint(shape.stroke ?? 'none');
      const attrs = ['id="'+id+'"','fill="'+paintFill+'"'];
      if (Object.hasOwn(operations,shape.type)) attrs.push('fill-rule="evenodd"');
      if (stroke!=='none' || shape.strokeWidth!==undefined) {
        need(stroke!=='none','strokeWidth requires a stroke');
        attrs.push('stroke="'+stroke+'"','stroke-width="'+num(shape.strokeWidth ?? 1,.001,8192)+'"',
          'stroke-linecap="round"','stroke-linejoin="round"');
      }
      need(paintFill!=='none' || stroke!=='none','No paint on layer');
      if (shape.opacity!==undefined) attrs.push('opacity="'+num(shape.opacity,0,1)+'"');
      const guideD = guide || d;
      size += reps.length * (d.length + 128 + (guides ? guideD.length+128 : 0));
      need(size <= 3000000,'Reduce the point or repeat count');
      lines.push('  <g '+attrs.join(' ')+transform(shift)+'>');
      for (const t of reps) {
        lines.push('    '+path(d,t));
        if (guides) construction.push('      '+path(guideD,[shift,t].filter(Boolean).join(' ')));
      }
      lines.push('  </g>');
    } catch (error) { throw Error('layers['+index+']: '+error.message); }
  }
  if (guides) lines.push(overlay(w,h,spec.grid,construction));
  return lines.join('\n')+'\n</svg>\n';
}
