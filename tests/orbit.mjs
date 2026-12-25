// Original vector fixtures for a fictional observatory. Write into a new directory.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const dir=process.argv[2];
mkdirSync(dir,{recursive:true});
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const p=d=>`<path fill-rule="evenodd" d="${d}"/>`;
const dot=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`;
const stroke=(w,d)=>`<path fill="none" stroke="currentColor" stroke-width="${w}" d="${d}"/>`;
const radial=(n,body)=>repeat(n,i=>`<g transform="rotate(${i*360/n} 50 50)">${body}</g>`);
const flare=(a,b)=>p(`M50 4 Q${a} ${b} 96 50 Q${a} ${100-b} 50 96 Q${100-a} ${100-b} 4 50 Q${100-a} ${b} 50 4Z M50 36 40 50 50 64 60 50Z`);
const marks=[
 ['eclipse','#2148c4',p('M75 15A43 43 0 1 0 91 62A35 35 0 1 1 75 15Z')+dot(73,36,15)],
 ['horizon','#e65229',p('M7 51A43 43 0 0 1 93 51ZM9 57H91L87 66H13ZM18 72H82L73 80H27Z')+dot(50,88,4)],
 ['parallax','#124e46',radial(3,'<ellipse cx="50" cy="50" rx="17" ry="43" stroke="currentColor" stroke-width="6" fill="none"/>')+dot(50,50,7)],
 ['beam','#20202a',p('M5 79 36 24 95 8 44 42ZM17 88 51 45 94 27 61 59ZM37 91 65 64 90 51 79 79Z')],
 ['aperture','#633aac',radial(6,p('M29 10 68 10 52 31 17 31Z'))+dot(50,50,11)],
 ['signal','#006da8',repeat(7,i=>{const a=[13,23,11,36,44,25,10][i];return `<rect x="${6+i*13}" y="${50-a}" width="10" height="${a*2}" rx="5"/>`})],
 ['zenith','#de402a',flare(54,44)],
 ['observatory','#142b5d',p('M10 62V49A40 40 0 0 1 49 9L27 62ZM38 62 59 10A40 40 0 0 1 90 49V62ZM6 69H94V86H6Z')],
 ['transit','#13765f',stroke(12,'M9 75C9 -8 91 -8 91 75Q50 105 9 75Z')+dot(50,59,16)],
 ['relay','#262632',p('M12 15H34V85H12ZM41 15H58A27 27 0 0 1 73 64L91 85H63L41 56V47H56A6 6 0 0 0 56 35H41Z')],
 ['binary','#d54a12',radial(2,p('M7 49A43 43 0 0 1 93 49Q75 15 50 39T7 49Z')+dot(41,26,6))],
 ['pulsar','#354ecf',radial(12,p('M46 7H54L58 35 50 31Z'))],
 ['mount','#1e5c54',p('M3 81 37 20 50 44 35 70 67 23 97 81H72L64 66 55 81Z')+dot(53,16,7)],
 ['field','#353448',repeat(25,i=>dot(12+i%5*19,12+Math.floor(i/5)*19,9-Math.abs(i%5-Math.floor(i/5))*2))],
 ['loop','#b42c59',stroke(12,'M50 50C-4 -32 -4 132 50 50S104 132 50 50Z')],
 ['axis','#0e657e',stroke(7,'M11 67L89 33M19 80L81 20M33 89L67 11')+dot(28,28,16)+dot(72,72,16)],
 ['vault','#1947be',repeat(4,i=>stroke(6,`M${8+i*10} 87V50A${42-i*10} ${42-i*10} 0 0 1 ${92-i*10} 50V87`))],
 ['kite','#e54b25',p('M8 36 91 7 65 91 51 53 74 24 44 48Z M46 56 36 80 24 68Z')],
 ['clock','#39277d',p('M46 6A44 44 0 1 0 94 54H46ZM54 6V46H94A44 44 0 0 0 54 6Z')+ '<circle cx="34" cy="65" r="11" fill="#ff9151"/>'],
 ['drift','#10675b',repeat(3,i=>stroke(11,`M7 ${35+i*21}C37 ${35+i*21} 40 ${-1+i*21} 62 ${18+i*21}T94 ${21+i*21}`))],
 ['satellite','#222431',radial(2,p('M7 36H30V64H7ZM37 31H63V49H37Z')+stroke(5,'M50 31V17')+dot(50,13,7))],
 ['lens','#ae2941',p('M4 50Q50 -24 96 50Q50 124 4 50ZM50 26A24 24 0 1 0 50 74A24 24 0 1 0 50 26Z')+dot(50,50,13)],
 ['layers','#1775a3',p('M5 29 50 6 95 29 50 52ZM5 49 17 43 50 60 83 43 95 49 50 72ZM5 69 17 63 50 80 83 63 95 69 50 92Z')],
 ['gravity','#5939ad',repeat(5,i=>`<ellipse fill="none" stroke="currentColor" stroke-width="5" cx="${31+i*9}" cy="50" rx="${23+i}" ry="${15+i*7}"/>`)],
 ['zenith-wide','#de402a',flare(62,40),'07a'],
 ['zenith-split','#de402a',radial(4,p('M53 4Q59 39 96 47H64L53 36Z')),'07b']
];
marks.forEach(([name,color,art,id],i)=>{
  const key=id||String(i+1).padStart(2,'0');
  writeFileSync(join(dir,key+'-'+name+'.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="${color}" color="${color}"><title>ORBIT / ${name}</title>${art}</svg>`,{flag:'wx'});
});
