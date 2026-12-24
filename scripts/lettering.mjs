// Three independently drawn uppercase study alphabets. Cap height = 100 units.
// Columns are advance (before tracking) and closed even-odd contours.
// Keep the original curves and each glyph's identity when exporting.
const splice = {
  A:[94,'M0 100L23 0H77L94 100H59L57 85H34L31 100ZM37 62H55L48 17Z'],
  B:[83,'M0 0H70L82 12V38L69 48L83 59V87L70 100H0ZM33 21V39H49V21ZM33 59V79H50V59Z'],
  C:[82,'M0 17L17 0H82V38H48V24H34V76H48V59H82V84L66 100H0Z'],
  D:[84,'M0 0H65L84 19V83L67 100H0ZM34 24V76H50V24Z'],
  E:[74,'M0 0H74V25H33V38H66L60 61H33V75H74V100H0Z'],
  F:[72,'M0 0H72V27H34V42H69L63 68H34V100H0Z'],
  G:[85,'M0 17L17 0H85V32H51V23H34V77H52V63H43L48 42H85V100H15L0 85Z'],
  H:[86,'M0 0H34V36H52V0H86V100H52V63H34V100H0Z'],
  I:[35,'M0 0H35V100H0Z'],
  J:[73,'M39 0H73V82L55 100H0V55H26V75H39Z'],
  K:[89,'M0 0H33V39L52 0H89L62 47L86 100H48L33 60V100H0Z'],
  L:[70,'M0 0H35V72H70L63 100H0Z'],
  M:[110,'M0 0H42L55 47L68 0H110V100H80V49L67 100H43L30 49V100H0Z'],
  N:[90,'M0 0H36L59 46V0H90V100H57L31 51V100H0Z'],
  O:[86,'M0 16L16 0H86V84L70 100H0ZM34 24V76H52V24Z'],
  P:[82,'M0 0H69L82 13V52L66 68H34V100H0ZM34 23V45H49V23Z'],
  Q:[99,'M0 16L16 0H86V78L99 112H69L63 100H13L0 87ZM32 24V76H54L40 56H55V24Z'],
  R:[87,'M0 0H71L83 12V48L69 60L87 100H50L37 66H34V100H0ZM34 22V44H50V22Z'],
  S:[80,'M0 14L14 0H80V28H48V21H32V34L80 47V85L65 100H0V70H32V78H48V65L0 52Z'],
  T:[83,'M0 0H83V28H59V100H24V28H0Z'],
  U:[86,'M0 0H34V75H52V0H86V84L70 100H16L0 84Z'],
  V:[94,'M0 0H35L47 76L59 0H94L72 100H22Z'],
  W:[122,'M0 0H32L38 57L49 0H73L84 57L90 0H122L106 100H72L61 49L50 100H16Z'],
  X:[95,'M0 0H38L48 30L59 0H95L71 48L95 100H57L47 68L36 100H0L24 50Z'],
  Y:[91,'M0 0H36L46 35L56 0H91L63 64V100H28V64Z'],
  Z:[81,'M0 0H81V25L42 75H81V100H0V76L39 25H0Z']
};

// Domed terminals, asymmetrical counters and irregularities echoing surface tension.
const foam = {
  A:[99,'M1 78C4 60 17 25 26 11C39 -8 69 -5 76 10C88 38 96 64 98 79C102 104 64 109 61 89Q58 82 50 83Q41 82 38 89C32 107 -4 103 1 78ZM51 30C49 30 40 52 43 56Q48 60 56 56Q60 54 51 30Z'],
  B:[93,'M5 17C10 -5 75 -6 85 14Q96 36 76 44C106 53 97 97 64 99C27 103 3 104 2 86Q-2 56 5 17ZM40 22Q37 32 38 39C55 39 59 21 40 22ZM37 59L36 79C57 79 60 56 37 59Z'],
  C:[89,'M86 30C83 46 56 49 53 34C49 15 36 25 36 53C36 79 52 83 55 63C57 47 93 50 88 75C81 109 -2 116 1 50C4 -18 94 -11 86 30Z'],
  D:[93,'M5 15C8 -4 47 -2 64 3C106 16 105 97 53 100C20 103 0 101 1 79Q1 32 5 15ZM40 26Q36 46 37 75C64 75 62 24 40 26Z'],
  E:[82,'M6 12Q9 0 30 0L64 0C89 0 85 29 68 29L46 28Q36 28 38 38L60 37C76 36 76 60 59 60L37 61Q33 72 43 72L67 70C89 69 85 99 64 100L18 100C-5 99 -1 80 2 60Z'],
  F:[82,'M4 17C5 1 19 -1 63 0C91 1 85 33 68 33L44 31Q39 32 39 42L61 41C83 39 78 69 60 68L38 67L36 86C35 105 -1 109 0 82Z'],
  G:[94,'M87 26C83 41 62 42 54 30C42 14 32 39 36 64C39 82 58 82 59 66Q42 66 45 53C46 42 63 42 77 43C99 44 92 57 92 81Q92 105 70 98L64 93C36 112 -1 93 1 48C4 -18 95 -10 87 26Z'],
  H:[96,'M4 16C6 -6 42 -7 40 14L38 36L57 35L59 14C62 -6 96 -4 95 16L91 84C90 108 53 104 55 84L56 65L36 66L35 85C32 108 -1 104 0 82Z'],
  I:[42,'M5 16C8 -7 43 -5 41 18L37 83C35 105 -1 108 1 83Z'],
  J:[79,'M42 15C44 -4 81 -8 79 16L74 69C69 114 -7 111 1 66C4 48 29 48 29 63Q29 78 37 70Q39 65 42 15Z'],
  K:[96,'M4 16C6 -6 42 -6 39 15L37 37L60 8C73 -9 102 3 92 23Q87 33 71 47L90 73C105 95 71 112 57 92L36 61L35 84C34 105 -1 108 0 82Z'],
  L:[78,'M4 18C5 -7 43 -5 41 18L37 69L62 67C84 65 82 100 57 100L21 100Q-2 100 1 79Z'],
  M:[122,'M0 81L6 18C8 -5 43 -6 50 11L63 45L78 12C88 -8 121 -1 121 16L117 85C116 106 84 105 85 86L87 56L74 85C69 97 48 99 43 85L33 56L31 88C29 105 -2 106 0 81Z'],
  N:[96,'M1 81L4 17C5 -4 33 -5 42 9L63 46L64 14C65 -5 96 -6 95 16L91 84C89 106 65 104 55 90L33 55L31 88C30 105 -1 106 1 81Z'],
  O:[97,'M1 51C4 -19 105 -18 96 52C89 118 -5 119 1 51ZM38 48C34 83 52 91 58 57C64 14 43 13 38 48Z'],
  P:[90,'M5 15C8 -6 60 -3 76 7C103 25 90 78 37 72L36 83C34 106 -1 107 0 83ZM41 25Q39 34 38 48C59 49 62 24 41 25Z'],
  Q:[98,'M1 50C4 -18 101 -18 96 47Q95 65 86 75C85 83 102 85 97 101C93 115 69 114 61 99C31 107 -1 89 1 50ZM36 46C34 84 57 88 60 53C63 15 40 12 36 46Z'],
  R:[94,'M4 16C7 -4 55 -5 76 6C95 16 96 46 75 57L90 77C103 96 71 111 56 92L36 66L35 86C32 105 -1 106 0 83ZM39 24L38 46C56 48 62 21 39 24Z'],
  S:[90,'M85 18C90 33 64 41 54 29C48 20 36 22 39 30C43 38 91 38 89 68C87 110 4 110 1 81C-1 63 27 59 35 71C43 83 56 77 52 70C47 62 -2 65 4 30C10 -9 79 -8 85 18Z'],
  T:[91,'M21 0L77 0C98 0 95 36 72 33L63 32L59 85C57 106 21 107 23 83L26 32L14 33C-6 35 -4 0 21 0Z'],
  U:[95,'M5 15C7 -5 44 -6 42 15L38 62C36 80 54 80 55 64L59 14C61 -6 96 -5 94 17L90 63C86 115 -5 114 1 61Z'],
  V:[99,'M1 23C-4 -4 35 -9 39 13L47 59L61 13C68 -8 106 -4 97 20L71 86C63 106 24 105 18 85Z'],
  W:[127,'M1 21C-3 -3 32 -7 34 13L38 54L50 14C55 -1 80 -2 82 14L88 54L96 13C101 -6 132 -3 126 20L107 84C100 106 76 104 71 88L61 54L51 84C45 105 15 106 11 83Z'],
  X:[101,'M8 28C-5 6 27 -10 44 9L54 23L68 7C83 -9 111 7 98 26L76 50L94 75C107 96 74 111 59 93L48 77L32 94C17 110 -10 92 5 71L27 48Z'],
  Y:[95,'M3 27C-9 5 24 -10 36 10L49 34L63 9C75 -9 106 4 92 28L65 66L63 84C60 107 25 105 26 83L27 65Z'],
  Z:[89,'M19 0H69C90 0 95 20 81 33L48 70L72 69C94 67 92 100 70 100H16C-1 100 -6 81 8 66L41 31L18 32C-6 34 -1 0 19 0Z']
};

// Broad shoulders, concave stems and hairline joins. Deliberately poster-scale.
const pinch = {
  A:[100,'M0 100Q26 70 33 0H68Q73 64 100 100H49Q61 88 56 70H29Q26 92 45 100ZM31 65H55L43 18Z'],
  B:[89,'M0 0H51C95 0 99 38 60 46C105 46 96 100 53 100H0Q29 50 0 0ZM28 3Q37 22 37 44C65 45 66 3 28 3ZM37 48Q37 74 28 97C72 98 69 46 37 48Z'],
  C:[91,'M89 0L84 45Q76 6 50 4C20 5 25 92 52 95Q75 96 86 56L90 100Q76 96 52 100C-16 108 -17 -8 55 0Q78 4 89 0Z'],
  D:[94,'M0 0H42C111 0 112 100 42 100H0Q28 50 0 0ZM27 4Q51 50 27 96C77 95 77 5 27 4Z'],
  E:[86,'M0 0H83L86 43Q65 5 25 4Q34 21 35 46Q56 40 63 22V77Q52 58 35 52Q34 76 25 96Q65 95 86 57L83 100H0Q25 50 0 0Z'],
  F:[87,'M0 0H84L87 42Q63 3 25 4Q34 21 35 47Q57 43 65 20V84Q57 60 35 53Q34 82 54 100H0Q25 50 0 0Z'],
  G:[97,'M91 0V41Q73 3 51 4C21 5 25 98 52 96Q78 95 50 49H97Q81 65 92 101L72 93C-9 125 -35 -15 61 1Q83 4 91 0Z'],
  H:[98,'M0 0H45Q32 16 34 47H64Q66 16 53 0H98Q76 50 98 100H53Q66 80 64 52H34Q32 80 45 100H0Q22 50 0 0Z'],
  I:[54,'M0 0H54Q23 46 54 100H0Q31 46 0 0Z'],
  J:[84,'M31 0H84Q71 18 71 64C71 113 4 104 0 91L9 45C16 135 66 98 31 0Z'],
  K:[98,'M0 0H46Q34 19 34 50Q70 15 51 0H97Q68 17 55 36Q65 70 98 100H48Q58 85 38 52L34 57Q34 86 45 100H0Q25 50 0 0Z'],
  L:[85,'M0 0H54Q28 25 32 95Q70 87 84 41L82 100H0Q27 50 0 0Z'],
  M:[128,'M0 0H46L67 57L83 0H128Q103 50 128 100H73Q94 78 87 8L59 103H55L19 10Q20 87 45 100H0Q29 54 0 0Z'],
  N:[98,'M0 0H52Q26 5 76 60Q74 17 55 0H98Q73 32 82 100H76L21 37Q22 82 48 100H0Q23 79 16 31Z'],
  O:[97,'M0 50C0 -18 97 -18 97 50C97 118 0 118 0 50ZM48 3C22 4 29 96 49 97C74 96 69 4 48 3Z'],
  P:[86,'M0 0H47C106 0 93 61 36 61Q39 84 58 100H0Q25 50 0 0ZM27 4Q36 24 36 57C65 57 68 5 27 4Z'],
  Q:[99,'M72 94C92 113 97 98 99 89L98 118C77 121 66 109 57 100C-3 110 -21 18 30 3C102 -20 114 72 72 94ZM49 4C23 5 28 96 49 96Q52 96 54 92L40 76Q54 77 62 85C71 59 66 4 49 4Z'],
  R:[100,'M0 0H48C98 0 98 44 51 51C86 47 76 79 100 100H51C59 78 47 52 35 54Q37 84 47 100H0Q26 49 0 0ZM26 4Q35 23 35 49C64 49 61 4 26 4Z'],
  S:[89,'M82 0V42C67 1 33 -8 29 15C25 32 87 35 88 67C89 103 51 102 20 98L1 100L5 53C15 91 45 107 56 89C67 69 1 64 2 29C3 0 33 -5 66 3Z'],
  T:[91,'M0 0H91L86 60Q74 9 51 4Q49 72 83 100H8Q42 72 40 4Q17 9 5 60Z'],
  U:[97,'M0 0H49C27 28 26 96 51 94C82 89 77 19 55 0H97C75 23 99 100 48 100C-4 100 21 27 0 0Z'],
  V:[99,'M0 0H53Q40 18 58 85Q86 20 59 0H99Q75 29 58 100H38Q26 37 0 0Z'],
  W:[135,'M0 0H44Q31 15 46 74L59 22L68 0H71L95 76Q114 19 92 0H135Q113 22 94 100H77L60 41L45 100H25Q20 36 0 0Z'],
  X:[104,'M0 0H53Q46 19 59 39Q77 12 57 0H102Q76 17 62 45Q82 84 104 100H47Q56 87 40 59Q22 86 41 100H0Q21 84 37 54Q21 19 0 0Z'],
  Y:[101,'M0 0H56Q43 10 57 52Q80 15 61 0H101Q70 32 60 59Q62 83 82 100H18Q38 83 38 62Q19 21 0 0Z'],
  Z:[89,'M3 0H89L32 96Q71 96 89 52L86 100H0L57 4Q19 3 2 49Z']
};

const faces = {
  splice:{glyphs:splice,slant:9,spacing:4,space:28,kern:{AT:-13,AV:-13,AW:-7,AY:-13,FA:-5,LT:-16,LV:-13,LW:-6,LY:-12,TA:-14,TJ:-11,VA:-12,VJ:-6,WA:-6,YA:-13,YJ:-9}},
  foam:{glyphs:foam,slant:4,spacing:2,space:34,kern:{AT:-13,AV:-10,AW:-7,AY:-14,FA:-6,LT:-16,LV:-14,LW:-8,LY:-11,TA:-13,TJ:-13,VA:-11,VJ:-8,WA:-8,YA:-13,YJ:-10}},
  pinch:{glyphs:pinch,slant:0,spacing:2,space:26,kern:{CT:-2,DA:-4,DO:-1,EC:-2,FA:-4,FO:-1,LE:-1,LT:-6,LV:-5,OA:-3,OO:-1,OT:-3,OV:-4,OY:-3,PA:-7,PO:-3,RA:-2,TA:-8,TO:-3,VA:-7,VO:-3,WA:-6,YA:-7}}
};
function demand(ok,reason){if(!ok)throw Error('letter: '+reason)}
function num(value,lo,hi,label){
  demand(Number.isFinite(value)&&value>=lo&&value<=hi,label+' must be in ['+lo+', '+hi+']');
  return value;
}
function record(o,label,keys){
  demand(o!==null&&typeof o==='object'&&!Array.isArray(o),label+' must be an object');
  if(keys)for(const k of Object.keys(o))demand(keys.includes(k),'unknown '+label+' property '+k);
  return o;
}
function face(key){
  demand(typeof key==='string'&&Object.hasOwn(faces,key),'style must be splice, foam or pinch');return faces[key];
}
function ink(s){
  demand(typeof s==='string'&&/^#[a-fA-F0-9]{6}$/.test(s),'expected #RRGGBB');
  return s;
}
function escape(s){
  demand(typeof s==='string'&&s.length<=500&&!/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(s),'invalid title or desc');
  return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}
const round=x=>Number(x.toFixed(5));
const rad=x=>x*Math.PI/180;

// Walk the same absolute commands we export. Tight extents include any
// in-curve extrema after per-letter rotation, slant and scaling.
function measure(path,matrix,bounds) {
  const requirePath=ok=>demand(ok,'use closed absolute paths. Each segment needs M, L, H, V, Q, C or Z');
  requirePath(typeof path==='string'&&path.length<=8192);
  const re=/[MLHVQCZ]|-?(?:\d+(?:\.\d+)?|\.\d+)/gy;
  let index=0,pt,area=false;
  const transform=([x,y])=>[matrix[0]*x+matrix[2]*y+matrix[4],matrix[1]*x+matrix[3]*y+matrix[5]];
  function consume(){
    while(index<path.length && ' \n\r\t'.includes(path[index]))index++;
    re.lastIndex=index;
    const m=re.exec(path);
    requirePath(!!m);index=re.lastIndex;return m[0];
  }
  function coordinate(){return num(Number(consume()),-500,500,'coordinate')}
  function pair(){return [coordinate(),coordinate()]}
  function extend(axis,t){bounds[axis]=Math.min(bounds[axis],t);bounds[axis+2]=Math.max(bounds[axis+2],t)}
  function point(q){q.forEach((n,i)=>extend(i,n))}
  while(index<path.length) {
    const cmd=consume();
    if(cmd==='M'){
      requirePath(!pt);pt=pair();point(transform(pt));area=false;continue;
    }
    requirePath(!!pt);
    if(cmd==='Z'){requirePath(area);pt=null;continue}
    requirePath('LHVQC'.includes(cmd));
    let next;
    if(cmd==='C'||cmd==='Q'){
      const start=transform(pt),control=transform(pair()),other=cmd==='C'?transform(pair()):null;
      next=pair();const end=transform(next);
      for(const axis of [0,1]){
        const a=start[axis],b=control[axis],c=other?.[axis],d=end[axis];
        if(cmd==='Q'){
          const t=(a-b)/(a-2*b+d);
          if(t>0&&t<1)extend(axis,(1-t)**2*a+2*t*(1-t)*b+t*t*d);
        }else{
          const A=-a+3*b-3*c+d,B=2*(a-2*b+c),C=b-a,h=Math.sqrt(B*B-4*A*C);
          for(const t of Math.abs(A)<1e-10?[-C/B]:[(-B+h)/(2*A),(-B-h)/(2*A)]){
            if(t>0&&t<1)extend(axis,(1-t)**3*a+3*t*(1-t)**2*b+3*t*t*(1-t)*c+t**3*d);
          }
        }
      }
    }else next=cmd==='H'?[coordinate(),pt[1]]:cmd==='V'?[pt[0],coordinate()]:pair();
    pt=next;point(transform(pt));area=true;
  }
  requirePath(pt===null);
}

export function letter(spec){
  record(spec,'design',['word','style','color','title','desc','slant','stretch','tracking','padding','kern','overrides']);
  const {word,style='splice',color='#161319',title=word,desc='',overrides={},kern={},padding=8,stretch=1}=spec;
  demand(typeof word==='string'&&word.length<=48&&/^[A-Z]+(?: [A-Z]+)*$/.test(word),'use 1–48 uppercase A–Z characters with single spaces. Keep other spellings in a custom drawing.');
  const base=face(style);
  const {tracking=base.spacing,slant=base.slant}=spec;
  ink(color);num(stretch,.3,3,'stretch');num(slant,-35,35,'slant');
  num(padding,0,200,'padding');num(tracking,-30,100,'tracking');
  for(const [pair,k]of Object.entries(record(kern,'kern'))){
    demand(/^[A-Z]{2}$/.test(pair)&&word.includes(pair),'absent kern pair '+pair);
    num(k,-50,100,'kern');
  }
  for(const k of Object.keys(record(overrides,'overrides'))){
    demand(/^(0|[1-9]\d?)$/.test(k)&&word[k]&&word[k]!==' ','invalid override position '+k);
  }
  let x=0;
  const bounds=[Infinity,Infinity,-Infinity,-Infinity],parts=[];
  const shear=-Math.tan(rad(slant));
  for(const [i,ch]of [...word].entries()){
    if(ch===' '){x+=base.space*stretch;continue}
    const o=record(Object.hasOwn(overrides,i)?overrides[i]:{},'override',['style','scaleX','scaleY','dx','dy','rotate','path','width','color']);
    const f=face(o.style??style);
    const [width,shape]=f.glyphs[ch];
    const w=num(o.width??width,8,400,'width');
    const sx=stretch*num(o.scaleX??1,.2,4,'scaleX'),sy=num(o.scaleY??1,.2,4,'scaleY');
    const angle=rad(num(o.rotate??0,-180,180,'rotate'));
    const sin=Math.sin(angle),cos=Math.cos(angle);
    const a=cos*sx,b=sin*sx,c=-sin*sy,d=cos*sy;
    const X=x+num(o.dx??0,-250,250,'dx')+(w*sx-a*w)/2-c*50;
    const Y=num(o.dy??0,-250,250,'dy')+50-b*w/2-d*50;
    const matrix=[a+shear*b,b,c+shear*d,d,X+shear*(Y-50),Y].map(round);
    const path=typeof o.path==='string'?o.path.trim():(o.path===undefined?shape:o.path);
    measure(path,matrix,bounds);
    parts.push('  <path id="letter-'+i+'-'+ch+'" data-label="'+ch+' '+(i+1)+'" fill="'+ink(o.color??color)+'" transform="matrix('+matrix.join(' ')+')" d="'+path+'"/>');
    const pair=word.slice(i,i+2);
    x+=w*sx+(tracking+(kern[pair]??base.kern[pair]??0))*stretch;
  }
  const [l,t,r,b]=bounds;
  demand(r>l&&b>t,'empty outline');
  const view=[l-padding,t-padding,r-l+2*padding,b-t+2*padding].map(round).join(' ');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" fill-rule="evenodd">\n  <title>'+escape(title)+'</title>\n  <desc>'+escape(desc)+'</desc>\n'+parts.join('\n')+'\n</svg>\n';
}

