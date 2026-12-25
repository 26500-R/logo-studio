// ORBIT — an independent night-sky journal. Drawings are in local design units.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const dir=process.argv[2];
mkdirSync(dir,{recursive:true});
const path=d=>`<path fill-rule="evenodd" d="${d}"/>`;
const line=(w,d,cap='butt')=>`<path fill="none" stroke="currentColor" stroke-linecap="${cap}" stroke-width="${w}" d="${d}"/>`;
const disk=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`;
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const turn=(n,body)=>repeat(n,i=>`<g transform="rotate(${360*i/n} 50 50)">${body}</g>`);
const oval=(x,y,a,b,w)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="none" stroke="currentColor" stroke-width="${w}"/>`;
function direction(id,title,colors,symbol,word,width,[size,gap,stack,lift=0],icon) {
  const [primary,ink]=colors, assets={};
  const draw=(role,w,h,art)=>{
    const name=id+'-'+role+'.svg';
    assets[role]=name;
    const label={horizontal:'横版',symbol:'图形',word:'字标',stacked:'上下版',icon:'小图标'}[role];
    writeFileSync(join(dir,name),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -5 ${w+10} ${h+10}"><title>ORBIT / ${title} · ${label}</title>${art}</svg>`,{flag:'wx'});
  };
  const place=(art,c,x=0,y=0,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})" color="${c}" fill="${c}">${art}</g>`;
  draw('symbol',100,100,place(symbol,primary));
  draw('word',width,80,place(word,ink));
  draw('horizontal',size+gap+width,Math.max(size,80),
    place(symbol,primary,0,Math.max(0,(80-size)/2),size/100)+place(word,ink,size+gap,Math.max(0,(size-80)/2)+lift));
  draw('stacked',width,stack+gap+80,place(symbol,primary,(width-stack)/2,0,stack/100)+place(word,ink,0,stack+gap));
  if(icon)draw('icon',100,100,place(icon,primary));
  writeFileSync(join(dir,id+'-orbit.json'),JSON.stringify({schema:'logo-identity/1',brand:'ORBIT',title,colors,assets},null,2),{flag:'wx'});
}

// Eclipse. A displaced counter and a suspended pupil reappear in the O.
direction('01','朔望',['#3454D8','#132356'],
  path('M77 12A46 46 0 1 0 94 64A35 35 0 1 1 77 12Z')+disk(72,34,16),
  path('M40 2A38 38 0 1 0 40 78A38 38 0 1 0 40 2M47 14A23 23 0 1 0 47 60A23 23 0 1 0 47 14M87 76V4H120C157 4 161 42 138 52L157 76H132L111 45H120C136 45 136 21 120 21H107V76ZM164 4H200C224 4 229 29 214 38C235 44 230 76 205 76H164ZM184 20V32H197C207 32 207 20 197 20ZM184 46V60H201C212 60 212 46 201 46ZM235 4H255V76H235ZM262 4H328V22H305V76H285V22H262Z')+disk(54,34,8),330,[96,12,142]);
// A horizon cleaves the sunrise. Stencil letters share the horizontal seam.
direction('02','破晓',['#E34A23','#38241E'],
  path('M3 46A47 43 0 0 1 97 46ZM3 54H97L91 66H9ZM14 73H86L72 84H28ZM37 90H63L50 97Z'),
  path('M0 36V19L16 4H54L70 19V36H50V22H20V36ZM0 44H20V58H50V44H70V61L54 76H16L0 61ZM79 4H135L148 17V36H128V21H99V36H79ZM79 44H133L154 76H130L110 54H99V76H79ZM160 4H214L227 17V36H207V21H180V36H160ZM160 44H215L228 54V64L215 76H160ZM180 51V62H205V51ZM238 4H258V36H238ZM238 44H258V76H238ZM268 4H338V22H313V36H293V22H268ZM293 44H313V76H293Z'),340,[88,17,156],path('M3 45A47 43 0 0 1 97 45ZM4 57H96L83 74H17ZM28 84H72L50 96Z'));
// Continuous orbital monoline, lowercase bowl and ascenders.
direction('03','双星',['#007C68','#133A38'],
  turn(2,line(10,'M11 55C-4 16 42 -4 63 26L82 55','round')+disk(17,76,10)),
  oval(36,49,26,24,12)+line(12,'M80 72V48Q80 24 104 24M121 8V49A25 24 0 1 0 133 29M190 26V72M220 8V52Q220 73 242 72M208 27H242','round')+disk(190,9,7),252,[87,10,132,-3]);
// Comet: forward cut racing ligatures.
direction('04','掠过',['#CC3428','#252434'],
  path('M2 64 34 13 98 4 40 31ZM8 83 46 37 97 23 55 55ZM29 96 60 61 91 45 76 80Z'),
  path('M2 76 18 20 39 4H103L87 60 66 76ZM31 57H62L72 23H41ZM93 76 114 4H185L175 40 157 49 172 76H143L129 42 154 32 157 22H133L117 76ZM180 76 201 4H273L264 34 250 40 260 46 251 76ZM218 23 215 33H241L244 23ZM211 47 208 58H234L237 47ZM261 76 282 4H306L285 76ZM310 23 316 4H389L383 23H359L344 76H320L335 23Z'),390,[101,9,166]);
// Four-point metallic nib and flared inscription.
const nib=path('M50 2Q56 43 98 50Q56 57 50 98Q44 57 2 50Q44 43 50 2ZM50 34 40 50 50 66 60 50Z');
direction('05','星芒',['#AB5A20','#392113'],nib,
  oval(39,40,33,36,5)+path('M39 3Q-1 40 39 77Q-20 50 12 14ZM39 3Q79 40 39 77Q98 50 66 14ZM80 5H116C156 5 157 40 125 43L157 76H138L108 41C137 41 137 9 109 9H103V69L114 76H80L89 69V11ZM162 5H199C229 5 232 31 208 37C243 42 231 76 201 76H162L172 69V12ZM186 9V36H194C215 36 215 9 194 9ZM186 40V72H196C220 72 220 40 196 40ZM235 5H269L259 12V69L269 76H235L245 69V12ZM274 5H342L345 28 330 10H315V69L325 76H291L301 69V10H286L271 28Z'),347,[100,13,128]);
// Pulses in a condensed variable-height alphabet.
direction('06','脉冲',['#0078AA','#102F4B'],
  repeat(7,i=>{const h=[14,28,16,39,46,26,11][i];return line(10,'M'+(11+13*i)+' '+(50-h)+'v'+(2*h),'round')}),
  line(13,'M8 24V56A14 14 0 0 0 36 56V24A14 14 0 0 0 8 24ZM59 71V10H74C93 10 93 41 74 41L89 71M110 10V71H126C146 71 146 40 126 40H124C144 40 144 10 126 10ZM162 10V71M185 10H219M202 10V71','round'),228,[86,14,110]);
// Optical shutters and open, squared counters.
function shutter(id,angle,gap){
  direction(id,'光阑',['#6842BC','#312550'],
    turn(6,path('M28 8H'+angle+'L66 39 51 31Z')),
    line(12,'M47 9H21L7 23V57L21 71H53L67 57V23L55 11M90 77V10H135L146 21V33L135 44H111L146 76M166 3V71H210L222 59V51L210 39H184M182 10H210L220 20V29L214 35M245 4V76M265 10H330M298 24V76'),334,[94,gap,144],
    turn(6,path('M32 7H'+(angle-3)+'L65 37 54 32Z')));
}
shutter('07',73,16);
shutter('07a',68,24);
// Half-dome, split slit and alternating hairline arcs.
direction('08','天窗',['#334DB8','#192445'],
  path('M6 66V50A44 44 0 0 1 53 6L29 66ZM41 66 64 8A44 44 0 0 1 94 50V66ZM3 74H97V90H3Z'),
  oval(39,40,35,35,6)+line(6,'M90 76V40A34 34 0 0 1 124 6M138 1V45A31 30 0 1 0 149 22M221 20V76M249 1V49Q249 74 277 74M236 21H278')+path('M6 40Q6 19 30 7Q10 30 15 62ZM73 40Q73 61 48 73Q66 52 63 17ZM88 76V37L98 23 93 76ZM136 2H147L140 43ZM218 76 224 21V76ZM247 2H257L249 50Z')+disk(221,7,6),282,[92,15,112]);
// Printing a planetary map on a folded strip. Modular facets.
direction('09','折面',['#18785E','#18392F'],
  path('M3 30 50 4 97 30 50 55ZM3 40 45 64V95L3 70ZM55 64 97 40V70L55 95Z'),
  path('M1 21 36 1 71 21V59L36 79 1 59ZM20 31V49L36 59 52 49V31L36 21ZM82 76V4H121L149 21V40L132 50 154 76H129L104 43 129 30 115 21H102V76ZM163 4H207L227 17V31L214 39 230 49V64L209 76H163ZM182 19V33L205 27 200 19ZM182 48V61H201L210 55 199 48ZM242 4H262V76H242ZM273 4H344V12L319 26V76H298V26L273 12Z'),346,[90,19,148]);
// A wave cut through a planetary disk. A low, liquid italic.
direction('10','潮汐',['#CE4626','#53261F'],
  turn(2,path('M4 48A46 46 0 0 1 96 48Q75 12 49 38T4 48Z')),
  path('M3 51C11 8 80 10 69 48C58 91 -6 86 3 51ZM23 53C19 72 42 69 49 45C56 22 30 25 23 53ZM69 75 85 23H104L101 34Q112 18 132 22L124 40Q99 36 93 65L90 75ZM123 75 145 4H165L156 31C184 6 210 28 190 59Q177 79 144 73ZM150 50C138 74 168 67 173 47C177 31 156 37 150 50ZM195 75 211 23H231L215 75ZM250 9H271L266 23H285L281 36H262L256 55Q251 67 274 60L270 73Q226 85 235 54L241 36H233L237 23H246Z')+disk(224,10,9),288,[76,13,118,-3]);
// Narrow vertical portals in the symbol echo a double-track sign.
direction('11','回声',['#86296D','#3E203F'],
  repeat(4,i=>line(7,`M${6+i*11} 90V50A${44-i*11} ${44-i*11} 0 0 1 ${94-i*11} 50V90`)),
  oval(36,40,32,36,5)+oval(36,40,22,26,5)+line(5,'M83 77V5H119Q144 5 144 26Q144 42 131 46L150 77M93 77V15H119Q134 15 134 26Q134 38 115 38L139 77M161 5H202Q235 5 218 38Q243 74 202 75H161ZM171 15V33H199Q220 24 199 15ZM171 44V65H202Q225 54 202 44ZM244 4V76M254 4V76M270 5H335M270 15H298V76M335 15H308V76'),338,[103,20,143],repeat(3,i=>line(9,`M${6+17*i} 90V50A${44-17*i} ${44-17*i} 0 0 1 ${94-17*i} 50V90`)));
// A radio telescope receiving a falling point. Heavy wedges with punched counters.
direction('12','接收',['#2557B3','#13233B'],
  path('M4 18 82 76A49 49 0 0 1 4 18Z')+path('M31 65 49 72 36 95H10Z')+disk(75,22,17),
  path('M0 40A40 38 0 1 1 80 40A40 38 0 1 1 0 40ZM29 40A11 11 0 1 0 51 40A11 11 0 1 0 29 40ZM86 76V4H126C162 4 164 38 146 48L165 76H131L113 48V76ZM113 20V37L130 28ZM170 4H216C240 4 242 32 227 38C249 43 243 76 217 76H170ZM197 18V33L212 26ZM197 46V62L214 54ZM248 4H276V76H248ZM282 4H360V30H335V76H307V30H282Z'),362,[97,15,156]);
