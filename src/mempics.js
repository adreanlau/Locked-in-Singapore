// Pictures for the "What changed?" memory puzzle on safes and cabinets (src/memory.js plays them).
// A picture is a background plus things, in drawing order: [name, x, y, reach, first look, other look, other look…].
// The middle (x, y) and the reach (a radius, or [half width, half height]) must sit on the part that changes: that is where a tap counts.
// The board is 360 x 320. An empty look ('') means the thing is gone.
export const PICS=[];
const I='#6e3b55',O=`stroke="${I}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`,N=`fill="none" ${O}`;
const p=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x||O}/>`,c=(x,y,r,f,s=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${s?O:''}/>`,e=(x,y,a,b,f,s=1)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${s?O:''}/>`,r=(x,y,w,h,q,f,s=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${s?O:''}/>`,l=(d,w=2.4,k=I)=>`<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,g=(x,y,s,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`,t=(x,y,s,z,f='#fff')=>`<text x="${x}" y="${y}" font-family="Fredoka,sans-serif" font-weight="600" font-size="${z}" text-anchor="middle" fill="${f}">${s}</text>`;
const star=(R,f)=>p('M'+[...Array(10)].map((_,i)=>{const a=i*Math.PI/5-Math.PI/2,q=i%2?R*.5:R;return (Math.cos(a)*q).toFixed(1)+' '+(Math.sin(a)*q).toFixed(1)}).join('L')+'Z',f);
const heart=(f)=>p('M0 9C-15-1-9-12 0-5C9-12 15-1 0 9Z',f);
const fish=(f)=>p('M-13 0Q-3-11 8 0L16-7V7L8 0Q-3 11-13 0Z',f)+c(-6,-2,1.6,I,0);
const paw=(f)=>e(0,4,6,5,f,0)+c(-7,-3,2.6,f,0)+c(-2.6,-7,2.7,f,0)+c(2.6,-7,2.7,f,0)+c(7,-3,2.6,f,0);
// a kitty head, 0,0 = middle
const head=(fur,wink,ear='#ffa9c6')=>p('M-38-6L-36-44L-12-30Q0-33 12-30L36-44L38-6Q42 30 0 31Q-42 30-38-6Z',fur)+`<path d="M-31-19L-30-35L-18-28ZM31-19L30-35L18-28Z" fill="${ear}"/>`+(wink?l('M-23 2Q-16-6-9 2',3.2):e(-16,1,6,7.5,'#4a2c40',0)+c(-14,-2,2.3,'#fff',0))+e(16,1,6,7.5,'#4a2c40',0)+c(18,-2,2.3,'#fff',0)+e(-26,13,6,3.6,'#ff9fbd',0)+e(26,13,6,3.6,'#ff9fbd',0)+`<path d="M-3.500 9H3.500L0 13Z" fill="#e0567f"/>`+l('M-7 15Q-3 20 0 15Q3 20 7 15',2);
// every picture: a background, then things in drawing order: [name, x, y, radius, looks...]; looks[0] is the first picture, the others are ways to change it
const lantern=f=>l('M0-34V-16')+r(-8,-18,16,6,2,'#ffd45e')+e(0,2,21,17,f)+l('M-9-13Q-16 2-9 17M9-13Q16 2 9 17',1.8)+r(-8,16,16,6,2,'#ffd45e')+l('M0 22V32',3,'#ffb02e');
const clock=(a,b)=>c(0,0,19,'#fff')+c(0,0,19,'none')+[0,1,2,3].map(i=>c(Math.sin(i*1.571)*14,-Math.cos(i*1.571)*14,1.5,I,0)).join('')+l(`M0 0L${a}M0 0L${b}`,3)+c(0,0,2.4,'#ff5c96',0);
const pot=f=>p('M-22-6Q-24 20-14 22H14Q24 20 22-6Z',f)+p('M-23-6Q0-24 23-6Z',f)+c(0,-19,4,'#ffd45e')+p('M-21 0Q-36-2-35-14L-29-15Q-28-8-20-8Z',f)+l('M22-3Q38-3 34 8Q30 16 20 13',4.4)+g(0,8,heart('#fff'),.7);
const bowl=(egg)=>p('M-28-4H28Q26 20 10 22H-10Q-26 20-28-4Z','#7cc6f2')+e(0,-4,28,8,'#ffdf9a')+l('M-20-4Q-13-9-7-4T6-4M-12-1Q-4-6 3-1',2,'#e8a94a')+(egg?e(11,-6,9,5.5,'#fff')+c(11,-6,3.2,'#ffb02e',0):e(-2,-6,3,2,'#62bd74',0)+e(13,-3,3,2,'#62bd74',0))+l('M-19 7Q-12 13-5 7T9 7T21 6',2,'#fff');
const kueh=n=>e(0,10,33,7,'#fff')+[-19,0,19].slice(0,n).map((x,i)=>p(`M${x-9} 7V-6Q${x}-13 ${x+9}-6V7Z`,['#ff9cc4','#9be0a8','#ffe07a'][i])+l(`M${x-9} 1H${x+9}`,2,'#fff')).join('');
const cup=(f,st)=>(st?l('M-6-18Q-12-25-6-31M5-18Q-1-25 5-31',2.6,'#fff'):'')+l('M14-6Q26-6 23 4Q20 10 12 8',4)+p('M-15-12H15L11 16H-11Z',f)+e(0,-12,15,4.6,'#8a5636');
const plant=(f,k)=>l('M0 4V-24',4,'#4fae63')+p('M0-4Q-20-4-19-18Q-3-19 0-4ZM0-9Q18-10 18-23Q3-24 0-9Z','#74cc84')+g(0,-34,k?star(15,f):[0,1,2,3,4].map(i=>c(Math.sin(i*1.257)*8,-Math.cos(i*1.257)*8,6.500,f)).join('')+c(0,0,5,'#ffe07a'))+p('M-15 3H15L11 27H-11Z','#ff9a6b')+r(-17,1,34,7,3,'#ffb48c');
PICS.push({id:'hawker',name:'the hawker stall',bg:()=>r(0,0,360,320,0,'#ffe9c9',0)+[...Array(5)].map((_,j)=>[...Array(9)].map((_,i)=>r(i*44-(j%2)*22+1,64+j*30,42,28,4,j%2?'#fff3dd':'#ffefd3',0)).join('')).join('')+r(-4,204,368,120,0,'#ff9fc0')+[...Array(8)].map((_,i)=>r(i*46+5,226,38,88,8,i%2?'#ffb4ce':'#ffc7da',0)).join('')+r(-6,192,372,20,6,'#d99a62')+l('M10 199H120M180 199H330',2,'#eab98a'),
 things:[
 ['the awning',180,20,[178,24],...[['#ff7bab','#fff'],['#58b8e8','#fff']].map(q=>[...Array(9)].map((_,i)=>p(`M${i*40-180} -30H${i*40-140}V14Q${i*40-160} 32 ${i*40-180} 14Z`,q[i%2])).join(''))],
 ['the lantern',42,88,27,lantern('#ff6b5e'),lantern('#58c48a'),lantern('#b18cf5')],
 ['the clock',94,86,23,clock('0 -12','9 0'),clock('0 -12','-9 0'),clock('0 -12','0 9')],
 ['the menu',318,102,30,...[fish('#ff9a5c'),g(0,2,p('M-8-2H8L0 16Z','#e8b06a')+c(0,-8,10,'#ffc0d8')),g(0,2,cup('#fff',0),.8)].map(q=>r(-25,-32,50,64,6,'#5d8a72')+r(-20,-27,40,54,3,'#4b7560',0)+g(0,-6,q,.95)+l('M-13 15H13M-13 21H6',2.4,'#fff'))],
 ['the sign',262,82,28,...['KOPI','TEH','MILO'].slice(0,2).map(q=>l('M-18-30V-14M18-30V-14')+r(-29,-15,58,30,9,'#fff')+r(-25,-11,50,22,6,'#ff5c96',0)+t(0,7,q,19))],
 ['the lizard',146,76,17,l('M-6 2Q-14 9-11 16Q-8 21-3 18',4.4,'#62bd74')+e(0,-2,7,10,'#7bd48c')+c(3,-13,6.5,'#7bd48c')+c(5,-15,1.6,I,0)+l('M-7-5L-14-8M7-1L14 2M-7 4L-14 5',2.6,'#62bd74'),''],
 ['the chef\'s apron',180,177,22,...[heart('#ff5c96'),fish('#58b8e8'),star(11,'#ffc23a')].map(q=>p('M-34 22Q-38-20-18-28H18Q38-20 34 22Z','#ffd9a0')+p('M-22 22V-12Q0-4 22-12V22Z','#fff')+g(0,5,q,.9))],
 ['the chef\'s face',180,130,30,head('#ffd9a0',0),head('#ffd9a0',1)],
 ['the chef\'s hat',180,84,20,p('M-19 14V0Q-32-3-26-14Q-18-24-8-18Q0-28 10-18Q24-23 26-10Q28 0 19 1V14Z','#fff')+l('M-19 7H19',2),g(0,8,p('M-3 0L-24-13V13ZM3 0L24-13V13Z','#ff5c96')+c(0,0,6,'#ff9cc4'))],
 ['the teapot',60,176,30,pot('#7cc6f2'),pot('#9be0a8'),`<g transform="scale(-1 1)">${pot('#7cc6f2')}</g>`],
 ['the noodles',122,186,26,bowl(1),bowl(0)],
 ['the kueh',250,189,30,kueh(3),kueh(2)],
 ['the flower',326,154,32,...[plant('#ff8fb8'),plant('#ffc23a',1),plant('#a88cf5')].map(q=>g(0,24,q))],
 ['the coffee',290,186,24,...[cup('#fff',1),cup('#fff',0),cup('#ff9a6b',1)].map(q=>g(0,7,q))],
 ['the paw on the counter',180,262,26,c(0,0,23,'#fff')+g(0,0,paw('#ff5c96'),1.5),c(0,0,23,'#fff')+g(0,1,fish('#ffb02e'),1.1),c(0,0,23,'#fff')+g(0,0,paw('#58b8e8'),1.5)],
 ['the stool',62,286,28,l('M-13 0L-18 34M13 0L18 34',5,'#8c5a34')+e(0,-3,25,9,'#ffd45e'),l('M-13 0L-18 34M13 0L18 34',5,'#8c5a34')+e(0,-3,25,9,'#7cc6f2')],
 ['the cat bowl',300,292,24,p('M-22-8H22L27 12H-27Z','#b18cf5')+e(0,-8,22,6,'#c98a5a')+g(0,3,fish('#fff'),.6),p('M-22-8H22L27 12H-27Z','#b18cf5')+e(0,-8,22,6,'#6e4a8c')+g(0,3,fish('#fff'),.6),'']]});
const palm=n=>p('M-6 92Q4 30-5-22L5-24Q18 34 10 92Z','#c98a5a')+l('M-2 60L11 57M1 30L12 27M0 4L9 1',2)+['M0-24Q-34-48-56-16Q-28-28 0-24Z','M0-24Q-22-66-50-56Q-20-46 0-24Z','M0-24Q14-66 44-58Q16-46 0-24Z','M0-24Q36-46 56-12Q28-28 0-24Z','M0-24Q-2 4-22 14Q-16-10 0-24Z'].map(d=>p(d,'#6cc97e')).join('')+[[-7,-16],[8,-15],[0,-9]].slice(0,n).map(q=>c(q[0],q[1],6.5,'#8a5636')).join('');
const umb=(a,b)=>l('M0-30L8 62',5,'#fff')+p('M-52-6Q-46-52-2-54Q42-54 54-12Q42-20 28-10Q14-18 1-8Q-12-16-26-6Q-38-14-52-6Z',a)+p('M-26-6Q-24-44-2-54Q2-30 1-8Q-12-16-26-6ZM28-10Q22-44-2-54Q24-54 40-34Q52-22 54-12Q42-20 28-10Z',b);
const castle=(f,x)=>p('M-34 26V-2H-24V6H-14V-20H-7V-13H0V-20H7V-13H14V6H24V-2H34V26Z','#f3c987')+p('M-7 26V14Q0 5 7 14V26Z','#a8713f')+l('M3-20V-46',2.6)+(x?p('M3-46Q12-52 22-45Q12-38 3-34Z',f):p('M3-46L22-39L3-32Z',f));
const crab=()=>l('M-16 6L-25 13M-13 10L-20 18M16 6L25 13M13 10L20 18',3)+e(0,2,18,12,'#ff7a5c')+p('M-17-6Q-31-10-27-22L-21-15L-16-22Q-10-14-17-6ZM17-6Q31-10 27-22L21-15L16-22Q10-14 17-6Z','#ff7a5c')+c(-6,-8,4.500,'#fff')+c(6,-8,4.500,'#fff')+c(-5,-8,1.8,I,0)+c(7,-8,1.8,I,0)+l('M-5 5Q0 9 5 5',2);
const ship=(a,b)=>p('M-42 0H42L34 17H-34Z','#5b6fb0')+r(-30,-13,18,13,2,a)+r(-12,-13,18,13,2,b)+(r(-21,-26,18,13,2,'#ffd45e'))+r(16,-24,16,24,3,'#fff')+c(24,-15,3,'#7cc6f2',0);
const kite=(f)=>p('M0-24L18 0L0 26L-18 0Z',f)+l('M0-24V26M-18 0H18',1.8)+l('M0 26Q12 40 0 50T4 74',2)+p('M-7 40L1 44L-7 49ZM10 38L1 44L11 49Z','#ffd45e');
const ball=(q)=>c(0,0,19,'#fff')+`<path d="M0-19Q-20-4-13 13Q-4 4 0-19ZM0-19Q22-6 14 13Q5 4 0-19Z" fill="${q}"/>`+`<path d="M-13 13Q0 6 14 13Q0 25-13 13Z" fill="#ffd45e"/>`+c(0,0,19,'none');
const cloud=()=>p('M-34 12Q-44-2-28-7Q-24-24-6-18Q8-30 20-14Q38-16 36 2Q36 12 26 12Z','#fff');
const sun=g2=>[...Array(10)].map((_,i)=>l(`M${Math.sin(i*.628)*27} ${-Math.cos(i*.628)*27}L${Math.sin(i*.628)*34} ${-Math.cos(i*.628)*34}`,4,'#ffb02e')).join('')+c(0,0,22,'#ffd45e')+(g2?p('M-17-5H-2L-4 5H-14ZM17-5H2L4 5H14Z',I)+l('M-3-4H3'):c(-7,-3,2.6,I,0)+c(7,-3,2.6,I,0))+l('M-6 7Q0 13 6 7',2.4);
const ice=(f,n)=>p('M-9 0H9L0 30Z','#e8b06a')+c(0,-7,12,f)+(n?c(0,-23,9,'#fff6c9'):'')+c(0,n?-33:-20,3.4,'#ff4d6d');
PICS.push({id:'beach',name:'the beach',bg:()=>r(0,0,360,320,0,'#aee4fb',0)+r(0,60,360,70,0,'#c9effc',0)+r(0,122,360,62,0,'#4fbfe3',0)+l('M10 138Q20 133 30 138T50 138M150 150Q160 145 170 150T190 150M250 136Q260 131 270 136T290 136',2.6,'#c9f1fb')+`<path d="M0 176Q50 164 100 176T200 176T300 176T360 172V320H0Z" fill="#fff"/><path d="M0 184Q50 172 100 184T200 184T300 184T360 180V320H0Z" fill="#ffe2a6"/>`+[[30,230],[120,300],[205,214],[340,216],[250,305],[88,206],[330,306]].map(q=>e(q[0],q[1],4,2,'#f0c67c',0)).join(''),
 things:[
 ['the sun',46,46,32,sun(0),sun(1)],
 ['the cloud',128,42,30,cloud(),''],
 ['the kite',214,52,28,kite('#ff7bab'),kite('#8f7bf0'),`<g transform="rotate(50)">${kite('#ff7bab')}</g>`],
 ['the ship',96,122,34,ship('#ff7a5c','#9be0a8'),ship('#9be0a8','#ff7a5c'),ship('#b18cf5','#b18cf5')],
 ['the seagull',154,92,18,l('M-15-4Q-7-14 0-2Q7-14 15-4',4,'#fff')+l('M-15-4Q-7-14 0-2Q7-14 15-4',1.6),''],
 ['the coconuts',318,76,30,...[palm(3),palm(1),palm(0)].map(q=>g(0,12,q))],
 ['the umbrella',84,176,48,...[umb('#ff7bab','#fff'),umb('#58c48a','#fff'),umb('#ff7bab','#ffd45e')].map(q=>g(0,30,q))],
 ['the swim ring',198,238,40,...[['#ffd45e',1],['#ff9cc4',0],['#7cc6f2',0]].map(q=>g(0,-60,'')+e(0,2,43,17,q[0])+l('M-30-6L-24 14M0 18V9M30-6L24 14',5,'#fff')+(q[1]?g(37,-13,c(0,0,9,'#ffd45e')+p('M7-2L17 1L7 5Z','#ff9a5c')+c(2,-2,1.6,I,0)):''))],
 ['the kitty\'s face',198,194,30,head('#cfd6e6',0),head('#cfd6e6',1)],
 ['the kitty\'s hat',198,160,18,p('M-34 9Q0-3 34 9Q0 19-34 9Z','#ffe07a')+p('M-18 6Q-17-18 0-18Q17-18 18 6Q0 0-18 6Z','#ffe07a')+l('M-17 3Q0-3 17 3',4,'#ff5c96'),g(16,4,[0,1,2,3,4].map(i=>c(Math.sin(i*1.257)*8,-Math.cos(i*1.257)*8,6.500,'#ff7bab')).join('')+c(0,0,4.500,'#ffe07a'))],
 ['the flag on the sandcastle',290,206,34,...[castle('#ff5c96'),castle('#58b8e8'),castle('#ff5c96',1)].map(q=>g(-8,26,q))],
 ['the crab',62,292,24,crab(),star(20,'#ff9a5c')+c(-4,-1,1.8,I,0)+c(4,-1,1.8,I,0)+l('M-3 4Q0 7 3 4',1.8),''],
 ['the beach ball',138,276,23,ball('#ff5c96'),ball('#58b8e8')],
 ['the ice cream',226,284,24,ice('#ffb4d2',1),ice('#ffb4d2',0),ice('#a5e3b4',1)],
 ['the bucket',314,284,24,...['#7cc6f2','#ff9a6b'].map(f=>l('M-17-12Q0-36 17-12',3)+p('M-19-12H19L13 18H-13Z',f)+e(0,-12,19,5,'#f3c987')+g(0,4,star(7,'#fff'))),'']]});

/* ---------- shared bits for the pictures below ---------- */
const rot=(a,s)=>`<g transform="rotate(${a})">${s}</g>`,flip=s=>`<g transform="scale(-1 1)">${s}</g>`,rep=(n,f)=>[...Array(n)].map((_,i)=>f(i)).join('');
const bloom=(f,m='#ffe07a',k=1)=>g(0,0,rep(5,i=>c(Math.sin(i*1.257)*8,-Math.cos(i*1.257)*8,6.5,f))+c(0,0,5,m),k);
const body=(f)=>p('M-19 24Q-31 58-25 70H25Q31 58 19 24Z',f);
const bush=(f='#7fd08f')=>p('M-34 14Q-44-2-28-8Q-24-26-4-20Q14-30 22-12Q42-8 34 14Z',f);
const tree=(f,fr)=>r(-5,8,10,30,3,'#b87f4d')+c(0,-10,26,f)+(fr?[[-10,-16],[9,-20],[2,0],[-13,2],[14,-3]].map(q=>c(q[0],q[1],4,fr)).join(''):'');
const moon=k=>k?c(0,0,20,'#fff2b8')+c(-6,-5,3.5,'#f2d98a',0)+c(6,6,4.5,'#f2d98a',0):p('M6-20A20 20 0 1 0 18 10A17 17 0 0 1 6-20Z','#fff2b8');
const cloudS=(k=1)=>g(0,0,cloud(),k);
const duck=(f='#ffd45e')=>p('M-20 2Q-8 6 0 0Q-4-16 10-18Q24-17 21-3Q24 14 2 15Q-18 15-20 2Z',f)+p('M21-10L31-7L21-4Z','#ff9a5c')+c(13,-10,2,I,0)+l('M-6 5Q2 11 8 4',2);
const balloon=(f,sh)=>l('M0 18Q6 30-1 44',1.8)+(sh?g(0,2,heart(f),2):e(0,0,15,18,f)+p('M-3 18H3L0 14Z',f)+l('M-7-7Q-5-11-1-12',2.4,'#fff'));
const bag=(f,b)=>l('M-8-22V-32H8V-22',3.4)+r(-20,-22,40,44,7,f)+(b?g(0,0,b):l('M-9-22V22M9-22V22',2.4,'#fff'))+c(-12,25,3.4,I,0)+c(12,25,3.4,I,0);
const book=(w,h,f)=>r(0,-h,w,h,2,f)+l(`M3 ${-h+7}H${w-3}`,2,'#fff');
const potp=(f,top)=>top+p('M-14 6H14L10 26H-10Z',f)+r(-16,3,32,7,3,f);
const lampP=on=>l('M0-10V46',5,'#8f7bc0')+(on?c(0,-20,24,'#fff2a855',0):'')+p('M-10-10L-13-30H13L10-10Z',on?'#fff2a8':'#a9a4c4')+p('M-16-30Q0-44 16-30Z','#8f7bc0');
const bear=(f,bow)=>c(-13,-20,7,f)+c(13,-20,7,f)+e(0,15,18,17,f)+e(-18,10,7,9,f)+e(18,10,7,9,f)+c(0,-9,18,f)+e(0,-4,8,6,'#fff',0)+c(-7,-11,2.4,I,0)+c(7,-11,2.4,I,0)+e(0,-6,3,2.2,I,0)+l('M-3-1Q0 2 3-1',1.8)+(bow?g(0,8,p('M-2 0L-13-6V6ZM2 0L13-6V6Z',bow)+c(0,0,3,bow)):'');
const gift=(a,b)=>r(-20,-12,40,32,4,a)+r(-5,-12,10,32,0,b)+r(-23,-18,46,10,3,a)+r(-5,-18,10,10,0,b)+p('M0-18Q-18-32-14-20ZM0-18Q18-32 14-20Z',b);
const face=(mood)=>c(-6,-2,2.2,I,0)+c(6,-2,2.2,I,0)+(mood?l('M-6 6Q0 1 6 6',2.2):l('M-6 4Q0 10 6 4',2.2));
const sign=(f,s)=>r(-26,-17,52,34,7,f)+s;
const arrow=(a,f='#fff')=>rot(a,p('M-12-4H2V-11L14 0L2 11V4H-12Z',f));

/* ---------- Gardens by the Bay ---------- */
const stree=(lit,k=1)=>g(0,0,p('M-9 96Q-4 30-10-4L-34-30Q-14-26-6-12L-14-40Q0-24 0-12Q0-24 14-40L6-12Q14-26 34-30L10-4Q4 30 9 96Z','#b06fb8')+l('M-38-32Q0-52 38-32',5,lit)+l('M-27-21Q0-36 27-21',3.4,lit)+[-36,-18,0,18,36].map(x=>c(x,-34-9*Math.cos(x/24),4,lit)).join('')+l('M-5 20Q0 24 5 20M-6 44Q0 48 6 44M-6 68Q0 72 7 68',2.4,'#7fd08f'),k);
const dome=f=>p('M-52 26Q-50-28 0-32Q50-28 52 26Z',f)+l('M-30 26Q-26-18 0-32Q26-18 30 26M0-32V26M-49 8H49M-40-10H40',1.8,'#fff')+p('M-52 26Q-50-28 0-32Q50-28 52 26Z','none');
const butter=f=>p('M0 0Q-18-20-20-4Q-18 6 0 2ZM0 0Q18-20 20-4Q18 6 0 2ZM0 2Q-14 8-10 15Q-3 16 0 4ZM0 2Q14 8 10 15Q3 16 0 4Z',f)+l('M0-6V10',3.2)+l('M0-6L-5-13M0-6L5-13',1.8);
const can=f=>p('M-14-10H14L12 16H-12Z',f)+l('M14-6Q28-8 24 6Q20 12 13 8',3.6)+p('M-13 4L-32-10L-36-4L-13 14Z',f);
const snail=f=>p('M-20 12Q-24-6-17-10Q-10-10-12 4H16Q24 8 20 13H-18Z','#ffe2b0')+l('M-19-9L-24-17M-15-9L-13-17',2)+c(4,0,13,f)+l('M4 0Q10-2 8 4Q2 9-2 2Q-2-8 7-8',2);
PICS.push({id:'gardens',name:'the gardens',bg:()=>r(0,0,360,320,0,'#ffc9de',0)+r(0,90,360,110,0,'#ffe0d2',0)+`<path d="M0 188Q90 168 180 186T360 180V320H0Z" fill="#a9e0a4"/><path d="M120 320Q150 240 176 188H200Q222 250 262 320Z" fill="#ffeccb"/>`,
 things:[
 ['the moon',30,34,25,moon(1),moon(0),star(20,'#fff2b8')],
 ['the cloud',194,36,34,cloudS(),''],
 ['the glass dome',182,152,[56,34],dome('#a8dcf5'),dome('#c9b8ff'),dome('#a8f0d0')],
 ['the left Supertree',100,80,38,...['#ffe04d','#6ee0ff'].map(q=>g(0,24,stree(q,1.2)))],
 ['the right Supertree',300,64,38,...['#ff8fd0','#a5ff9b'].map(q=>g(0,24,stree(q,1.2)))],
 ['the butterfly',244,72,21,butter('#ff9a5c'),butter('#6ab8ff'),''],
 ['the hedge',42,208,30,bush(),bush()+[[-18,-2],[0,-8],[18,-2],[4,6],[-8,6]].map(q=>c(q[0],q[1],4,'#ff6b8f')).join(''),p('M-28 14V-14Q0-30 28-14V14Z','#7fd08f')],
 ['the kitty\'s face',176,206,28,...[0,1].map(q=>g(0,0,g(0,0,body('#ff9cc4'),.8)+head('#fff',q),.92))],
 ['the kitty\'s hat',176,166,20,g(0,4,p('M-28 8Q0-4 28 8Q0 18-28 8Z','#8fd6a0')+p('M-15 5Q-14-14 0-14Q14-14 15 5Q0 0-15 5Z','#8fd6a0')+bloom('#ff7bab','#ffe07a',.7)),'',g(0,3,bloom('#ffb02e','#fff',1.2))],
 ['the watering can',232,240,26,can('#6ab8ff'),can('#ffc23a'),flip(can('#6ab8ff'))],
 ['the tulips',312,206,28,...['#ff5c96','#ffc23a','#a88cf5'].map(q=>[-18,0,18].map((x,i)=>g(x,i%2?-4:4,l('M0 22V-4',3.4,'#4fae63')+p('M-8-16L-4-10L0-18L4-10L8-16Q11 0 0 1Q-11 0-8-16Z',q))).join(''))],
 ['the pond',62,274,34,e(0,4,48,22,'#8fd8f5')+duck(),e(0,4,48,22,'#8fd8f5')+flip(duck()),e(0,4,48,22,'#8fd8f5')+e(0,4,17,8,'#62bd74')+g(0,-3,bloom('#ffb4d2'))],
 ['the picnic basket',300,276,30,...['#ff7bab','#58b8e8'].map(q=>l('M-20-6Q0-40 20-6',4,'#a8713f')+p('M-26-4H26L21 22H-21Z','#e0a868')+l('M-22 6H22M-20 14H20',1.8,'#a8713f')+p('M-26-4Q-10-14 0-4Q12-14 26-4L18 6L8-1L0 8L-9-1L-18 6Z',q))],
 ['the snail',176,300,22,snail('#ff9cc4'),snail('#8fd8f5'),'']]});

/* ---------- Changi Airport ---------- */
const plane=(f,x)=>p('M-52 0Q-50-13-30-13H34Q46-14 50-28H60L56 2Q50 13 30 13H-34Q-52 12-52 0Z','#fff')+p('M50-28H60L58-8H40Q48-14 50-28Z',f)+p('M-4 4L22 30H32L18 4Z',f)+rep(5,i=>c(-26+i*13,-3,3.4,'#8fd8f5'))+l('M-46-5H-38',3,'#6ab8ff')+(x||'');
const ctower=f=>p('M-9 70L-6-10H6L9 70Z','#fff')+p('M-24-26H24L16-8H-16Z',f)+r(-20,-38,40,12,4,'#c9b8ff')+l('M0-38V-54',2.6)+c(0,-56,4,'#ff5c5c');
const board=(rows)=>r(-44,-26,88,52,7,'#4a4168')+rows.map((q,i)=>r(-36,-18+i*13,26,8,2,'#ffe07a',0)+r(-4,-18+i*13,20,8,2,'#fff',0)+c(28,-14+i*13,4.5,q,0)).join('');
const troll=()=>l('M-28-28L-22 14H24',4)+c(-16,22,5,'#fff')+c(20,22,5,'#fff');
const neck=f=>p('M-24-6Q-28 14 0 15Q28 14 24-6Q18-12 14-4Q10 4 0 4Q-10 4-14-4Q-18-12-24-6Z',f);
PICS.push({id:'airport',name:'the airport',bg:()=>r(0,0,360,320,0,'#f1e6ff',0)+r(-4,196,368,130,0,'#ffe0c4')+rep(7,i=>l(`M${i*70-60} 320L${i*48+20} 197`,2,'#f7caa0'))+r(10,50,250,134,14,'#bfe9ff')+`<path d="M12 152H258V172Q258 183 246 183H24Q12 183 12 172Z" fill="#b8e2a8"/><path d="M12 162H258V172H12Z" fill="#8c88a8"/>`+l('M93 50V184M176 50V184',4,'#fff')+r(10,50,250,134,14,'none')+r(0,0,360,20,0,'#ff9fc4')+l('M0 20H360'),
 things:[
 ['the plane',98,142,[54,26],plane('#ff7bab'),plane('#ffb02e'),flip(plane('#ff7bab'))],
 ['the cloud in the window',52,82,30,cloudS(.8),'',g(0,0,sun(0),.6)],
 ['the plane in the sky',142,76,23,rot(-18,g(0,0,plane('#8f7bf0'),.44)),g(0,0,balloon('#ff7a5c'),.8),''],
 ['the control tower',222,100,28,...['#8fd8f5','#ffc23a'].map(q=>g(0,14,ctower(q)))],
 ['the flight board',310,66,[46,28],...[['#5fd38a','#5fd38a','#ff6b6b'],['#ff6b6b','#ff6b6b','#ff6b6b']].map(board),r(-44,-26,88,52,7,'#4a4168')+g(-4,0,plane('#ff7bab'),.6)],
 ['the lamp',180,26,20,...['#ffe07a','#8ff0c8'].map(q=>l('M0-26V-10',3)+p('M-18 6Q-16-10 0-12Q16-10 18 6Z',q)+c(0,7,4,'#fff'))],
 ['the clock',310,126,23,clock('0 -12','9 0'),clock('0 -12','0 11'),clock('0 -12','-9 0')],
 ['the kitty\'s face',176,206,30,g(0,0,body('#8fd8f5'),.9)+head('#d6c2b0',0),g(0,0,body('#8fd8f5'),.9)+head('#d6c2b0',1)],
 ['the kitty\'s cap',176,166,18,p('M-22 8Q-20-14 0-14Q20-14 22 8Z','#ff5c96')+p('M10 8Q34 2 40 11Q24 14 8 9Z','#ff5c96'),p('M-22 8Q-20-14 0-14Q20-14 22 8Z','#4a78d6')+p('M10 8Q34 2 40 11Q24 14 8 9Z','#4a78d6'),''],
 ['the neck pillow',176,250,24,g(0,-6,neck('#ffd45e')),g(0,-6,neck('#9be0a8')),g(0,0,p('M-2 0L-18-10V10ZM2 0L18-10V10Z','#ff5c96')+c(0,0,5,'#ff5c96'))],
 ['the suitcase',110,266,32,bag('#ff7bab'),bag('#58c48a'),bag('#ff7bab',g(0,0,star(12,'#ffe07a')))],
 ['the trolley',46,252,36,troll()+r(-20,-10,40,22,4,'#b18cf5')+r(-15,-28,30,18,4,'#ffd45e'),troll()+r(-20,-10,40,22,4,'#b18cf5'),troll()+r(-20,-10,40,22,4,'#ff9a6b')+r(-15,-28,30,18,4,'#ffd45e')],
 ['the plant',326,206,30,potp('#ff9a6b',p('M0 6Q-30-4-24-28Q-4-22 0 6ZM0 6Q30-4 24-28Q4-22 0 6ZM0 6Q-14-22 0-38Q14-22 0 6Z','#74cc84')),potp('#ff9a6b',l('M0 6V-22',4,'#4fae63')+g(0,-22,bloom('#b18cf5','#ffe07a',1.4))),potp('#58b8e8',p('M0 6Q-30-4-24-28Q-4-22 0 6ZM0 6Q30-4 24-28Q4-22 0 6ZM0 6Q-14-22 0-38Q14-22 0 6Z','#74cc84'))],
 ['the passport',246,284,24,...['#e0455f','#4a78d6'].map(q=>rot(-12,r(-17,-22,34,44,4,q)+c(0,-5,8,'#ffe07a')+l('M-8 11H8',2.4,'#ffe07a'))),''],
 ['the coffee',310,280,24,g(0,8,cup('#fff',1)),g(0,8,cup('#ff9a6b',1)),g(0,2,p('M-13-16H13L10 20H-10Z','#ffc0d8')+l('M3-16L8-32',3.4,'#ff5c96')+e(0,-16,14,4.5,'#fff'))]]});

/* ---------- Punggol Waterway ---------- */
const hdb=(f,n)=>r(-26,-44,52,92,3,'#fff')+r(-26,-44,52,14,3,f)+rep(4,j=>rep(3,i=>r(-20+i*15,-24+j*17,10,10,1.5,(i+j)%n?'#a8dcf5':'#ffe07a')));
const bridge=f=>l('M-64 24Q0-34 64 24',9,'#6e3b55')+l('M-64 24Q0-34 64 24',5,f)+l('M-40 6V26M-20-3V26M0-6V26M20-3V26M40 6V26',3,f)+l('M-66 26H66',6,'#6e3b55')+l('M-65 26H65',2.6,'#ffe9c9');
const heron=()=>l('M-3 14V34M4 14V34',2.4,'#ff9a5c')+p('M-20 8Q-12-8 4-4Q12-6 8-18Q8-32 18-30Q26-28 20-20Q18 6 6 14Q-10 18-20 8Z','#fff')+p('M22-28L38-24L22-22Z','#ffb02e')+c(17,-25,1.8,I,0);
const lily=f=>e(0,6,22,9,'#74cc84')+p('M0 6L16-1L22 8Z','#8fd8f5',' stroke="none"')+(f?p('M0 4Q-20-2-16-12Q-6-10 0 4ZM0 4Q20-2 16-12Q6-10 0 4ZM0 4Q-10-12 0-20Q10-12 0 4Z',f):'');
PICS.push({id:'waterway',name:'the waterway',bg:()=>r(0,0,360,320,0,'#bdeaff',0)+r(0,70,360,60,0,'#dff6ff',0)+`<path d="M0 112Q80 96 180 110T360 104V150H0Z" fill="#a9e0a4"/>`+r(0,140,360,130,0,'#7fd3ee',0)+l('M20 166Q30 161 40 166T60 166M286 162Q296 157 306 162T326 162M14 226Q24 221 34 226M300 238Q310 233 320 238T340 238M118 250Q128 245 138 250',2.6,'#d3f4ff')+`<path d="M0 266Q90 252 180 264T360 258V320H0Z" fill="#ffe0b8"/><path d="M0 284Q90 270 180 282T360 276V320H0Z" fill="#b8e6a4"/>`,
 things:[
 ['the first block of flats',34,70,[30,46],hdb('#ff9cc4',3),hdb('#8fd6a0',3)],
 ['the second block of flats',96,78,[28,40],...['#ffc23a','#8f9bf0'].map(q=>g(0,-2,hdb(q,2),.86))],
 ['the cloud',168,34,34,cloudS(),''],
 ['the balloon',244,58,28,...[['#ff7bab','#fff'],['#ffc23a','#ff7a5c']].map(q=>c(0,-8,22,q[0])+p('M-8-29Q-14-8-6 14H6Q14-8 8-29Z',q[1])+c(0,-8,22,'none')+l('M-10 12L-6 24M10 12L6 24',2)+r(-8,23,16,11,3,'#d99a62')),''],
 ['the sun',322,42,32,sun(0),sun(1)],
 ['the bridge',262,132,[64,28],bridge('#ff7a6b'),bridge('#58b8e8'),bridge('#ffd45e')],
 ['the tree',154,104,30,g(0,0,tree('#7fd08f'),.9),g(0,0,tree('#7fd08f','#ff6b6b'),.9),g(0,0,tree('#ffb4d2'),.9)],
 ['the heron',38,176,28,heron(),flip(heron()),''],
 ['the kitty\'s face',176,176,30,...[0,1].map(q=>head('#ffd9a0',q))],
 ['the kayak',176,220,[66,16],...['#ff5c96','#ffd45e','#58c48a'].map(q=>p('M-66-10Q0 0 66-10Q56 16 0 16Q-56 16-66-10Z',q)+l('M-44 3Q0 10 44 3',2.6,'#fff'))],
 ['the paddle',252,190,24,...['#ffc23a','#8f7bf0'].map(q=>rot(35,l('M0-34V34',4.4,'#b87f4d')+e(0,-28,9,14,q)+e(0,28,9,14,q)))],
 ['the lotus',312,206,24,lily('#ffb4d2'),lily('#fff6c9'),lily()],
 ['the fish',62,240,20,fish('#ff9a5c'),flip(fish('#ff9a5c')),fish('#b18cf5')],
 ['the life ring',318,280,25,...['#ff5c5c','#4a90e2'].map(q=>c(0,0,21,'#fff')+[0,90,180,270].map(a=>rot(a,`<path d="M-7-20.500A21 21 0 0 1 7-20.500L4-9A9 9 0 0 0-4-9Z" fill="${q}"/>`)).join('')+c(0,0,21,'none')+c(0,0,9,'#b8e6a4'))],
 ['the picnic mat',172,294,[46,16],...['#ff9cc4','#8fd8f5'].map(q=>p('M-40-13H40L50 15H-50Z',q)+l('M-14-13L-18 15M14-13L18 15M-45 1H45',3,'#fff')),p('M-40-13H40L50 15H-50Z','#ff9cc4')+l('M-14-13L-18 15M14-13L18 15M-45 1H45',3,'#fff')+g(0,-2,p('M-18 8A18 18 0 0 1 18 8Z','#ff5c5c')+l('M-18 8H18',4,'#58c48a'))],
 ['the duck',72,290,22,duck(),duck('#fff'),flip(duck())]]});

/* ---------- playground under the flats ---------- */
const wash=(a)=>a.map((f,i)=>g(-26+i*26,0,p('M-9-8L-5-12Q0-8 5-12L9-8L13-1L8 2V14H-8V2L-13-1Z',f))).join('')+l('M-46-13H46',2.4);
const bike=f=>c(-22,14,14,'none')+c(22,14,14,'none')+l('M-22 14L-10-8H12L22 14M-10-8L2 14H-22M2 14L12-8L8-20H18',4.4,I)+l('M-22 14L-10-8H12L22 14M-10-8L2 14H-22M2 14L12-8L8-20H18',2.2,f)+p('M-18-14H-4L-8-8H-14Z','#6e3b55');
const cage=f=>l('M0-34V-24',2.6)+p('M-18 22V-6Q-16-24 0-24Q16-24 18-6V22Z','#fff6e0')+(f?g(-1,6,p('M-10 4Q-8-10 3-9Q11-7 8 2Q4 12-10 4Z',f)+c(4,-4,1.6,I,0)+p('M8-4L14-2L8 0Z','#ff9a5c')):'')+l('M-9-20V22M0-24V22M9-20V22',1.6)+r(-20,20,40,6,2,'#c98a5a');
const slide=(f,e2)=>r(-34,-40,30,70,5,e2)+c(-19,-16,9,'#fff')+p('M-4-40L-19-58L-34-40Z',f)+p('M-4-24Q18-18 24 12Q28 24 44 22V34Q18 36 12 14Q8-4-4-8Z',f);
PICS.push({id:'playground',name:'the playground',bg:()=>r(0,0,360,320,0,'#fff0d6',0)+rep(3,j=>r(-4,j*58-20,368,40,0,j%2?'#ffd9e6':'#ffe6c4')+rep(6,i=>r(14+i*60,j*58-14,34,28,4,'#bfe6f7')))+r(-4,150,368,60,0,'#ffe9f1')+r(-4,206,368,120,0,'#a8dba0')+`<path d="M60 320Q110 226 250 232T360 300V320Z" fill="#ffc48f"/>`,
 things:[
 ['the washing',78,60,[44,18],...[['#ff7bab','#7cc6f2','#ffd45e'],['#ffd45e','#7cc6f2','#ff7bab'],['#ff7bab','#58c48a','#58c48a']].map(wash)],
 ['the cat in the window',211,58,22,r(-20,-20,40,40,5,'#8fd8f5')+g(0,8,head('#8a7a86',0),.5),r(-20,-20,40,40,5,'#8fd8f5'),r(-20,-20,40,40,5,'#8fd8f5')+g(0,8,head('#ffd9a0',0),.5)],
 ['the fan',326,62,24,...['#7cc6f2','#ff9a6b'].map(q=>r(-24,-18,48,36,6,'#fff')+c(-6,0,13,q)+l('M-6-13V13M-19 0H7',2)+l('M13-8H19M13 0H19M13 8H19',2)),''],
 ['the birdcage',44,142,28,cage('#ffd45e'),cage('#7cc6f2'),cage('')],
 ['the letterbox',330,164,24,...['#e0455f','#4a90e2'].map(q=>l('M0 14V40',5,'#8c5a34')+p('M-20 14V-8Q-20-20-8-20H8Q20-20 20-8V14Z',q)+r(-11,-9,22,5,2,'#fff'))],
 ['the slide',272,196,42,slide('#ff5c96','#ffd45e'),slide('#58b8e8','#ffd45e'),slide('#ff5c96','#9be0a8')],
 ['the kitty\'s face',128,166,28,...[0,1].map(q=>g(0,4,body('#ffb02e'),.9)+head('#c9c2dc',q))],
 ['the kitty\'s balloon',182,116,23,g(0,0,balloon('#ff5c5c')),g(0,0,balloon('#8f7bf0')),g(0,0,balloon('#ff5c5c',1))],
 ['the bicycle',62,236,34,bike('#ff7bab'),bike('#58c48a'),''],
 ['the ball',142,268,22,ball('#ff5c96'),ball('#58b8e8'),c(0,0,19,'#fff')+star(9,'#6e3b55')],
 ['the spring horse',206,268,28,...['#b18cf5','#ff9a6b'].map(q=>l('M-6 16L6 20L-6 25L6 30',3)+p('M-26 2Q-24 16 0 16Q20 16 20 0L26-6Q30-18 18-24L8-22Q10-6-4-6Q-22-8-26 2Z',q)+c(17,-15,2,I,0)+l('M6-20Q0-12 4-4',4,'#fff'))],
 ['the kopi table',312,282,30,...[[g(0,-14,cup('#fff',1),.8)],[g(0,-14,cup('#fff',0),.8)+''],[g(0,-13,c(-7,-2,6,'#e0455f')+c(7,-2,6,I))]].map(q=>r(-6,0,12,26,2,'#cfc3bd')+e(0,0,32,11,'#e8dfd8')+q[0])],
 ['the hopscotch',46,298,[42,18],...[3,2].map(n=>rep(n,i=>r(-36+i*24,-12,22,22,2,['#fff','#ffd45e','#ff9cc4'][i])+c(-25+i*24,-1,4,I,0)))]]});

/* ---------- the MRT ---------- */
const strap=(f)=>l('M0-26V-6',4,'#fff')+l('M0-26V-6',1.6)+`<circle cx="0" cy="5" r="11" fill="none" stroke="${I}" stroke-width="8"/><circle cx="0" cy="5" r="11" fill="none" stroke="${f}" stroke-width="4"/>`;
const seat=(f)=>r(-32,-30,64,46,9,f)+r(-34,14,68,14,6,f)+l('M-28 28V38M28 28V38',4);
const umbC=f=>l('M0-24V22Q0 30 7 28',3.4)+p('M-8-14Q0-24 8-14L4 16H-4Z',f);
const view=q=>r(-34,-28,68,56,9,'#c9efff')+q+r(-34,-28,68,56,9,'none');
PICS.push({id:'mrt',name:'the MRT train',bg:()=>r(0,0,360,320,0,'#f3f0fa',0)+r(-4,-4,368,40,0,'#d8d0ee')+r(0,34,360,6,0,'#ff7bab',0)+l('M0 62H360',5,'#b9b0d0')+r(-4,248,368,80,0,'#c9c2dc')+rep(8,i=>l(`M${i*52} 320L${i*48+10} 250`,2,'#b5accd'))+l('M138 40V248M232 40V248',7,'#ffd45e'),
 things:[
 ['the route map',72,20,[62,13],...[4,2].map(n=>r(-62,-12,124,24,6,'#fff')+l('M-50 0H50',4,'#58c48a')+rep(5,i=>c(-50+i*25,0,5.500,i===n?'#ff5c5c':'#fff')))],
 ['the next stop screen',274,20,[46,13],r(-46,-12,92,24,5,'#3d3358')+arrow(0,'#ffe07a')+c(-28,0,3,'#5fd38a',0)+c(28,0,3,'#5fd38a',0),r(-46,-12,92,24,5,'#3d3358')+arrow(180,'#ffe07a')+c(-28,0,3,'#5fd38a',0)+c(28,0,3,'#5fd38a',0)],
 ['the view on the left',54,112,[36,30],view(`<path d="M-34 6Q0-6 34 6V28H-34Z" fill="#a9e0a4"/>`+g(6,0,tree('#7fd08f'),.62)),view(`<path d="M-34 6Q0-6 34 6V28H-34Z" fill="#7fd3ee"/>`+g(0,8,ship('#ff7a5c','#9be0a8'),.6)),view(`<path d="M-34 6Q0-6 34 6V28H-34Z" fill="#a9e0a4"/>`+g(0,2,hdb('#ff9cc4',3),.55))],
 ['the view on the right',306,112,[36,30],view(g(0,2,sun(0),.62)),view(g(0,2,cloudS(.8))),view(`<rect x="-32" y="-26" width="64" height="52" rx="7" fill="#5b5490"/>`+g(0,0,moon(0),.8))],
 ['the poster',184,108,30,...[['#fff',g(0,-2,paw('#ff5c96'),1.7)],['#ffe07a',g(0,-2,fish('#ff7a5c'),1.2)],['#bfe8d9',g(0,-2,heart('#ff5c96'),1.4)]].map(q=>r(-25,-31,50,62,4,q[0])+q[1]+l('M-14 21H14',2.6))],
 ['the left strap',112,82,20,strap('#ff7bab'),strap('#58b8e8'),''],
 ['the right strap',254,82,20,strap('#ffb02e'),strap('#58c48a'),''],
 ['the left seat',58,226,34,seat('#7cc6f2'),seat('#ff9cc4')],
 ['the right seat',304,226,34,seat('#7cc6f2'),seat('#9be0a8')],
 ['the grandpa kitty',58,184,28,g(0,0,head('#dcdcdc',0)+l('M-8 0H8',2.4)+`<circle cx="-16" cy="0" r="10" fill="none" stroke="${I}" stroke-width="2.4"/><circle cx="16" cy="0" r="10" fill="none" stroke="${I}" stroke-width="2.4"/>`,.86),g(0,0,head('#dcdcdc',1),.86)],
 ['the standing kitty\'s face',184,176,30,...[0,1].map(q=>g(0,0,body('#b18cf5'))+head('#ffc98f',q))],
 ['the phone',184,226,22,...['#ff5c96','#58c48a'].map(q=>r(-12,-19,24,38,5,I)+r(-8,-14,16,26,2,q,0)+g(0,-1,paw('#fff'),.7)),g(0,0,p('M-20-13Q-8-18 0-11Q8-18 20-13V12Q8 7 0 14Q-8 7-20 12Z','#fff')+l('M0-11V14',2.4))],
 ['the big bag',304,188,26,g(0,2,bag('#ffb02e')),g(0,2,bag('#58b8e8')),g(0,6,bear('#d9a066','#ff5c96'),.8)],
 ['the umbrella',112,270,24,umbC('#ff5c96'),umbC('#4a90e2'),''],
 ['the shopping bag',254,284,24,...[['#fff',heart('#ff5c96')],['#ffe07a',heart('#ff5c96')],['#fff',g(0,0,star(10,'#ffb02e'))]].map(q=>l('M-8-16Q-8-28 0-28Q8-28 8-16',3)+p('M-20-16H20L17 22H-17Z',q[0])+g(0,4,q[1]))],
 ['the floor sticker',184,290,24,e(0,0,34,16,'#fff')+arrow(-90,'#58c48a'),e(0,0,34,16,'#fff')+arrow(90,'#ff5c5c')]]});

/* ---------- pasar malam, the night market ---------- */
const jar=(f,n)=>r(-15,-10,30,30,7,'#e6f6ff')+rep(n,i=>c(-7+(i%3)*7,12-Math.floor(i/3)*8,4.5,f))+r(-12,-17,24,8,3,'#ff9cc4');
const drink=(f,s)=>p('M-13-16H13L9 20H-9Z',f)+l('M-11-4H11',2,'#fff')+l('M2-16L8-36',3.6,s)+e(0,-16,14,4.5,'#fff');
const satay=n=>rep(n,i=>g(-16+i*16,0,rot(-8+i*8,l('M0 24V-24',2.6,'#c98a5a')+[-16,-5,6].map(y=>r(-6,y-5,12,11,4,'#c9773f')).join(''))));
const kachang=f=>p('M-24 0H24Q20 22 8 24H-8Q-20 22-24 0Z','#fff')+p('M-22 0Q-14-34 0-36Q14-34 22 0Z',f[0])+p('M-13-20Q0-42 13-20Q6-14 0-19Q-7-13-13-20Z',f[1])+c(0,-36,4,'#e0455f');
PICS.push({id:'market',name:'the night market',bg:()=>r(0,0,360,320,0,'#5a4c92',0)+[[30,30],[84,16],[130,44],[222,20],[330,52],[18,80],[246,60],[186,12]].map(q=>c(q[0],q[1],1.8,'#fff6c9',0)).join('')+l('M0 60Q90 100 180 66T360 62',2.6,'#3c3068')+r(36,100,288,96,0,'#ffe0b8')+r(30,192,300,36,5,'#d98ab8')+r(-4,226,368,100,0,'#8a78c0')+rep(9,i=>e(i*46,262+(i%3)*18,14,4,'#7a69b0',0)),
 things:[
 ['the moon',306,32,25,moon(0),moon(1)],
 ['the light bulbs',88,76,[70,15],...[['#ffe07a','#ff9cc4','#8ff0c8'],['#ffe07a','#ffe07a','#ffe07a']].map(q=>rep(5,i=>g(-60+i*30,[-6,2,5,2,-3][i],c(0,2,8,q[i%3])+r(-4,-9,8,6,2,'#6e3b55'))))],
 ['the stall roof',180,114,[156,18],...[['#ff7bab','#fff'],['#ffb02e','#fff6d8']].map(q=>rep(8,i=>p(`M${i*39-156}-18H${i*39-117}V6Q${i*39-136.5} 24 ${i*39-156} 6Z`,q[i%2])))],
 ['the paper lantern',232,46,24,g(0,2,lantern('#ff6b5e'),.8),g(0,2,lantern('#8ff0c8'),.8),''],
 ['the prize bear',74,156,25,g(0,0,bear('#d9a066','#ff5c96'),.8),g(0,0,bear('#ffb4d2','#ff5c96'),.8),g(0,2,duck(),1.1)],
 ['the stall kitty\'s face',180,166,28,g(0,0,body('#58c48a'),.6)+g(0,0,head('#fff',0),.9),g(0,0,body('#58c48a'),.6)+g(0,0,head('#fff',1),.9)],
 ['the goldfish bag',284,158,23,...[1,2,0].map(n=>p('M-16 0Q-18 22 0 23Q18 22 16 0Q12-12 4-15H-4Q-12-12-16 0Z','#c9f1fb')+l('M-6-18L6-13M6-18L-6-13',3,'#ff5c96')+rep(n,i=>g(n>1?-3+i*6:0,4+i*9,fish('#ff8a3c'),.5)))],
 ['the sweets jar',60,212,22,g(0,-4,jar('#ff5c96',6)),g(0,-4,jar('#58b8e8',6)),g(0,-4,jar('#ff5c96',3))],
 ['the satay',124,206,25,satay(3),satay(2)],
 ['the ice kachang',236,212,29,...[['#ffd6e8','#ff5c96'],['#d6ffe0','#58c48a'],['#fff','#8a5636']].map(q=>g(0,2,kachang(q),.9))],
 ['the pink drink',300,214,24,drink('#ff9cc4','#fff'),drink('#ffd45e','#fff'),drink('#9be0a8','#fff')],
 ['the balloon',30,268,25,g(0,-6,balloon('#8ff0c8')),g(0,-6,balloon('#ff7a5c')),g(0,-6,balloon('#ff7bab',1))],
 ['the little kitty\'s face',108,266,24,...[0,1].map(q=>g(0,0,body('#ffd45e')+head('#c98a5a',q),.72))],
 ['the drum',186,284,28,...['#e0455f','#4a90e2'].map(q=>p('M-22-12V10Q0 24 22 10V-12Z',q)+e(0,-12,22,8,'#fff3dd')+l('M-22 0L-11 12L0 2L11 12L22 0',2.4,'#ffe07a')+l('M-6-16L-22-28M6-16L22-28',3.4,'#c98a5a'))],
 ['the toy windmill',256,272,27,...[['#ff5c96','#ffe07a'],['#58b8e8','#fff']].map(q=>l('M0 0V40',3.4,'#c98a5a')+[0,1,2,3].map(i=>rot(i*90,p('M0 0L-3-23Q14-22 13-8Z',q[i%2]))).join('')+c(0,0,4,'#fff'))],
 ['the cat bowl',322,294,24,p('M-22-8H22L27 12H-27Z','#ffd45e')+e(0,-8,22,6,'#c98a5a')+g(0,3,fish('#fff'),.6),p('M-22-8H22L27 12H-27Z','#8ff0c8')+e(0,-8,22,6,'#c98a5a')+g(0,3,fish('#fff'),.6),'']]});

/* ---------- more shared bits ---------- */
const jarS=(f,cap='#ff9cc4')=>p('M-10-12H10V14Q10 18 6 18H-6Q-10 18-10 14Z','#e6f6ff')+`<path d="M-8.500 0H8.500V13Q8.500 16.500 5 16.500H-5Q-8.500 16.500-8.500 13Z" fill="${f}"/>`+r(-12,-18,24,8,3,cap);
const bottle=(f,cap='#ff5c5c')=>p('M-4-18H4V-8Q10-4 10 2V18H-10V2Q-10-4-4-8Z',f)+r(-5,-24,10,7,2,cap)+r(-7,2,14,9,1,'#fff',0);
const box3=(f,x='')=>r(-22,-18,44,36,3,f)+l('M-22-6H22',2)+x;
const lens=l('M-8 0H8',2.4)+`<circle cx="-16" cy="0" r="10" fill="none" stroke="${I}" stroke-width="2.4"/><circle cx="16" cy="0" r="10" fill="none" stroke="${I}" stroke-width="2.4"/>`;
const phones=f=>`<path d="M-40-2Q-40-44 0-44Q40-44 40-2" fill="none" stroke="${I}" stroke-width="9"/><path d="M-40-2Q-40-44 0-44Q40-44 40-2" fill="none" stroke="${f}" stroke-width="4.500"/>`+r(-49,-12,15,26,7,f)+r(34,-12,15,26,7,f);
const cap=(f,b)=>p('M-24 6Q-24-14 0-14Q24-14 24 6Z',f)+p('M-27 6H27Q22 14 0 14Q-22 14-27 6Z',I)+(b||c(0,-3,5,'#ffe07a'));
const bow=f=>p('M-2 0L-18-10V10ZM2 0L18-10V10Z',f)+c(0,0,5,f);
const orchid=(f)=>l('M0 30Q-4 6 6-20',3.4,'#4fae63')+p('M0 30Q-22 26-24 12Q-6 12 0 30ZM0 30Q22 28 24 16Q8 14 0 30Z','#74cc84')+[[6,-20,.8],[-7,-6,.7],[9,4,.7]].map(q=>g(q[0],q[1],p('M0 0Q-16-4-13-12Q-4-13 0-2Q4-13 13-12Q16-4 0 0ZM0 0Q-10 4-7 13Q0 14 0 0Q0 14 7 13Q10 4 0 0Z',f)+c(0,1,3.4,'#ffe07a'),q[2])).join('');
const frog=f=>e(0,6,19,13,f)+c(-9,-8,6.500,f)+c(9,-8,6.500,f)+c(-9,-9,2.4,I,0)+c(9,-9,2.4,I,0)+l('M-9 5Q0 12 9 5',2.2)+e(-16,18,7,4,f)+e(16,18,7,4,f);
const parrot=(a,b)=>p('M-6 28L-2 10L6 12L2 32Z',b)+p('M-12 8Q-14-20 4-22Q18-20 14-2Q10 18-2 18Q-10 18-12 8Z',a)+p('M-10-2Q-4 14 4 14Q4 0-4-6Z',b)+p('M14-16Q24-14 20-4L12-8Z','#ffb02e')+c(7,-13,2.2,I,0);
const oct=(f,m)=>p('M-24 24Q-30 12-22 2Q-26-28 0-28Q26-28 22 2Q30 12 24 24Q18 26 16 16Q12 28 6 16Q0 28-6 16Q-12 28-16 16Q-18 26-24 24Z',f)+c(-8,-8,3,I,0)+c(8,-8,3,I,0)+(m?c(0,1,4,I,0):l('M-6 0Q0 6 6 0',2.4));
const turtle=f=>e(-22,9,8,5,'#9be0a8')+e(14,11,8,5,'#9be0a8')+c(26,-3,9,'#9be0a8')+c(29,-5,1.8,I,0)+p('M-24 7Q-22-20 0-20Q20-20 22 7Z',f)+l('M-12 6L-8-10H8L12 6M-8-10L-12-16M8-10L12-15',2);
const jelly=f=>p('M-18 2Q-18-22 0-22Q18-22 18 2Q12-3 6 2Q0-3-6 2Q-12-3-18 2Z',f)+l('M-11 6Q-15 14-10 20T-11 30M0 6Q-4 14 1 20T0 32M11 6Q7 14 12 20T10 30',2.6,f)+face();
const coral=f=>`<path d="M0 26V-6M0 10Q-16 8-16-12M0 2Q16 0 14-20M-16 0Q-24-2-24-10" fill="none" stroke="${I}" stroke-width="12" stroke-linecap="round"/><path d="M0 26V-6M0 10Q-16 8-16-12M0 2Q16 0 14-20M-16 0Q-24-2-24-10" fill="none" stroke="${f}" stroke-width="7.500" stroke-linecap="round"/>`;
const chest=(o,f='#c98a5a')=>r(-24,-4,48,24,3,f)+(o?p('M-24-4L-20-28H28L24-4Z','#8c5a34')+e(0,-5,19,5,'#ffe07a')+c(-6,-9,4.500,'#ffe07a')+c(5,-10,4.500,'#ffe07a'):p('M-24-4Q-24-22 0-22Q24-22 24-4Z',f))+r(-5,-7,10,12,2,'#ffe07a');
const subm=f=>p('M-34 4Q-34-14-8-14H12Q36-14 36 4Q36 20 12 20H-8Q-34 20-34 4Z',f)+r(-10,-26,20,13,4,f)+l('M4-26V-36H14',3.4)+c(-14,3,6.500,'#c9efff')+c(5,3,6.500,'#c9efff')+c(23,3,5,'#c9efff')+p('M-34 4L-46-6V14Z','#ffe07a');
const radioS=(f,k)=>r(-30,-18,60,38,6,f)+c(-14,1,11,'#fff3dd')+c(-14,1,4,I,0)+r(4,-11,20,9,2,k?'#8ff0c8':'#ffe07a')+c(8,8,3.4,'#fff')+c(20,8,3.4,'#fff')+l('M20-18L30-40',2.6)+c(30,-41,3,'#ff5c5c');
const radar=(k,f='#2f6b5a')=>c(0,0,26,f)+`<circle cx="0" cy="0" r="17" fill="none" stroke="#8ff0c8" stroke-width="1.600"/><circle cx="0" cy="0" r="8" fill="none" stroke="#8ff0c8" stroke-width="1.600"/>`+rot(k*110,`<path d="M0 0L-8-23A24.500 24.500 0 0 1 8-23Z" fill="#8ff0c8aa"/>`)+k_blip(k);
function k_blip(k){return [[-12,8],[11,-7],[4,14]].slice(0,3-k).map(q=>c(q[0],q[1],3,'#ffe07a',0)).join('');}
const scr=(q,f='#3d3358')=>r(-32,-24,64,46,6,f)+q+l('M-8 22V30H8V22',2.4)+r(-14,29,28,5,2,'#b9b0d0');
const popc=(f)=>[[-14,-14],[-5,-20],[6,-19],[14,-13],[0,-12]].map(q=>c(q[0],q[1],7,'#fff6c9')).join('')+p('M-19-10H19L13 24H-13Z','#fff')+[-11,2].map(x=>`<path d="M${x}-9H${x+8}L${x*.75+7} 23H${x*.75+1}Z" fill="${f}"/>`).join('')+p('M-19-10H19L13 24H-13Z','none');
const reel=f=>c(0,0,23,f)+[0,72,144,216,288].map(a=>c(Math.sin(a/57.3)*13,-Math.cos(a/57.3)*13,5,'#fff')).join('')+c(0,0,3.4,'#fff');
const wokp=(s)=>p('M-32-4H32Q28 20 0 20Q-28 20-32-4Z','#5b5168')+l('M32-4L50-14',5)+e(0,-4,32,8,'#7a6f8c')+s;
const flame=(f)=>[-20,0,20].map(x=>g(x,0,p('M0 12Q-13 8-8-4Q-5-2-4-8Q0-6 0-16Q10-6 9 2Q9 10 0 12Z',f)+p('M0 11Q-5 8-2 1Q1-1 1-4Q6 2 4 7Q3 10 0 11Z','#ffe07a',' stroke="none"'))).join('');
const vest=(f)=>p('M-20-22H-8Q0-10 8-22H20L23 22H-23Z',f)+l('M0-14V22M-21-2H-3M3-2H21M-22 10H-3M3 10H22',3,'#fff');
const anchor=(f)=>`<g>${[[I,8.5],[f,4.5]].map(q=>`<path d="M0-14V22M-18 6Q-18 22 0 22Q18 22 18 6M-10-6H10" fill="none" stroke="${q[0]}" stroke-width="${q[1]}" stroke-linecap="round"/>`).join('')}</g>`+c(0,-20,6,f)+c(0,-20,2.4,'#fff',0);
const shelfL=(y,x0=0,x1=360,f='#c98a5a')=>r(x0,y,x1-x0,9,2,f);

/* ---------- the potting shed ---------- */
const trowel=(f)=>r(-4,-30,8,22,4,f)+l('M0-8V2',4)+p('M-11 2H11Q12 22 0 32Q-12 22-11 2Z','#cfd6e6');
const seedP=(f,q)=>r(-16,-21,32,42,3,f)+r(-16,-21,32,9,3,'#fff')+g(0,5,q);
const strw=f=>p('M0 14Q-16 4-12-8Q0-14 12-8Q16 4 0 14Z',f)+p('M0-6L-10-12L-3-13L0-19L3-13L10-12Z','#4fae63');
const carrot=()=>rot(20,p('M-7-8Q0-13 7-8L0 16Z','#ff9a5c')+l('M0-10L-5-20M0-10V-21M0-10L6-19',3,'#4fae63'));
const boots=f=>[-12,12].map(x=>g(x,0,p('M-8-18H8V8H14Q18 18 10 20H-8Z',f)+l('M-8-11H8',3,'#fff'))).join('');
PICS.push({id:'potting',name:'the potting shed',bg:()=>r(0,0,360,320,0,'#f6d9b5',0)+rep(9,i=>l(`M${i*44+4} 0V214`,2,'#e6c094'))+r(-4,214,368,112,0,'#d9a878')+rep(5,i=>l(`M0 ${236+i*22}H360`,2,'#c79566'))+shelfL(86,118,352)+r(-4,196,130,24,4,'#c98a5a')+r(236,196,128,24,4,'#c98a5a'),
 things:[
 ['the window view',58,58,[42,38],...[g(0,1,stree('#ff8fd0',.36)),g(0,0,moon(0)),g(0,4,sun(0),.9)].map((q,i)=>r(-40,-36,80,72,7,i===1?'#5b5490':'#bdeaff')+(i===1?'':'<path d="M-39 16Q0 6 39 16V29Q39 35 33 35H-33Q-39 35-39 29Z" fill="#a9e0a4"/>')+q+r(-40,-36,80,72,7,'none')+l('M0-36V-24M-40 0H-28M40 0H28',2.4))],
 ['the strawberry seeds',144,62,24,seedP('#ffc0d8',strw('#ff4d6d')),seedP('#c9efff',strw('#ff4d6d')),seedP('#ffe07a',carrot())],
 ['the bird house',202,54,28,...['#7cc6f2','#ff9cc4'].map(q=>r(-18,-6,36,36,3,q)+p('M-26-4L0-28L26-4Z','#e0455f')+c(0,10,8,I)+l('M0 22V28',4,'#c98a5a')),r(-18,-6,36,36,3,'#7cc6f2')+p('M-26-4L0-28L26-4Z','#e0455f')+c(0,10,8,I)+g(1,9,c(0,0,7,'#ffd45e')+c(2,-1,1.6,I,0)+p('M6-1L12 1L6 4Z','#ff9a5c'))],
 ['the green jar',258,68,20,jarS('#8fd6a0'),jarS('#ffb02e'),''],
 ['the bee',316,44,21,...[0,1].map(k=>(k?flip:q=>q)(p('M-4-8Q-14-24-2-24Q8-22 2-8ZM4-8Q10-24 18-18Q20-10 8-7Z','#fff')+e(0,0,16,10,'#ffd45e')+l('M-3-9V9M5-9V9',4)+c(-10,-2,2,I,0))),butter('#ff9cc4')],
 ['the hanging tool',150,130,27,trowel('#ff7bab'),trowel('#58c48a'),r(-4,-30,8,24,4,'#ff7bab')+l('M0-6V6M-11 26V8Q0 2 11 8V26M0 6V26',4,I)],
 ['the straw hat on the hook',306,132,28,...['#ff5c96','#58b8e8'].map(q=>p('M-30 8Q0-6 30 8Q0 20-30 8Z','#ffe07a')+p('M-16 5Q-15-18 0-18Q15-18 16 5Q0 0-16 5Z','#ffe07a')+l('M-15 2Q0-4 15 2',4,q)),''],
 ['the kitty\'s face',212,166,30,...[0,1].map(q=>g(0,0,body('#58c48a'))+head('#ffb98a',q))],
 ['the apron badge',212,216,20,...[g(0,0,heart('#ff5c96'),1.1),g(0,0,bloom('#ffe07a','#ff9a6b',.9)),g(0,0,strw('#ff4d6d'),.8)].map(q=>p('M-17-12H17V20H-17Z','#fff')+q)],
 ['the sunflower pot',46,164,32,...['#ffc23a','#ff9cc4','#b18cf5'].map(q=>g(0,12,potp('#ff9a6b',l('M0 6V-22',4,'#4fae63')+g(0,-24,bloom(q,'#8a5636',1.5)))))],
 ['the little sprout',100,176,24,...[1,0].map(q=>potp('#7cc6f2',q?l('M0 6V-8',3.4,'#4fae63')+p('M0-6Q-14-8-14-20Q0-20 0-6ZM0-6Q14-8 14-20Q0-20 0-6Z','#74cc84'):e(0,3,14,4,'#8a5636')))],
 ['the watering can',292,176,28,can('#b18cf5'),flip(can('#b18cf5')),can('#ffd45e')],
 ['the rain boots',52,278,27,boots('#ffd45e'),boots('#ff7bab'),boots('#58c48a')],
 ['the sack of soil',134,274,28,...[g(0,6,p('M0 8V-6M0 0Q-10-2-10-10Q0-10 0 0ZM0 0Q10-2 10-10Q0-10 0 0Z','#74cc84'),1),g(0,6,fish('#ff9a5c'),.8)].map(q=>p('M-22-20Q0-14 22-20Q28 4 22 26H-22Q-28 4-22-20Z','#fff0d6')+l('M-20-13Q0-7 20-13',2.4)+q)],
 ['the worm',214,284,20,...[0,1].map(k=>(k?flip:q=>q)(`<path d="M-18 10Q-12-8-4 4T14-6" fill="none" stroke="${I}" stroke-width="13" stroke-linecap="round"/><path d="M-18 10Q-12-8-4 4T14-6" fill="none" stroke="#ff9cc4" stroke-width="8.500" stroke-linecap="round"/>`+c(13,-8,1.8,I,0)+c(17,-6,1.8,I,0))),''],
 ['the wheelbarrow',302,274,36,...['#ff7a5c','#58b8e8'].map(q=>l('M10 10L36-10M-6 10L-2 24',4,'#8c5a34')+[[-14,-14],[0,-19],[14,-14]].map(z=>g(z[0],z[1],bloom('#ffb4d2','#ffe07a',.8))).join('')+p('M-28-10H28L16 12H-16Z',q)+c(-20,18,8,'#fff')),l('M10 10L36-10M-6 10L-2 24',4,'#8c5a34')+p('M-28-10H28L16 12H-16Z','#ff7a5c')+c(-20,18,8,'#fff')]]});

/* ---------- the Cloud Forest dome ---------- */
PICS.push({id:'cloudforest',name:'the cloud forest',bg:()=>r(0,0,360,320,0,'#d6f3ff',0)+l('M-20 120Q60-20 180-30M380 120Q300-20 180-30M60 0L40 200M180 0V60M300 0L320 200',3,'#fff')+`<path d="M96 262Q88 90 150 64Q180 40 216 62Q276 92 268 262Z" fill="#8fd0a0"/><path d="M96 262Q88 90 150 64Q180 40 216 62Q276 92 268 262Z" fill="none" stroke="${I}" stroke-width="2.400"/>`+[[124,120],[140,90],[240,110],[250,160],[118,170],[232,80]].map(q=>e(q[0],q[1],10,6,'#74bd8a',0)).join('')+`<path d="M0 244Q90 228 180 244T360 240V320H0Z" fill="#a9e0a4"/>`,
 things:[
 ['the waterfall',182,112,[24,46],...['#9be3ff','#ffc0e0','#c9b8ff'].map(q=>p('M-20-48Q0-56 20-48L24 48H-24Z',q)+l('M-10-40V38M2-44V44M12-38V34',3,'#fff'))],
 ['the mist',58,116,30,cloudS(.9),''],
 ['the rainbow',298,54,34,['#ff7bab','#ffd45e','#8fd8f5'].map((f,i)=>`<path d="M${-32+i*8} 16A${32-i*8} ${32-i*8} 0 0 1 ${32-i*8} 16" fill="none" stroke="${f}" stroke-width="8"/>`).join(''),g(0,0,sun(0),.8),''],
 ['the parrot',96,60,25,parrot('#ff5c5c','#ffd45e'),parrot('#58c48a','#7cc6f2'),flip(parrot('#ff5c5c','#ffd45e'))],
 ['the walkway sign',300,128,26,l('M0 12V40',4,'#c98a5a')+sign('#c98a5a',arrow(0)),l('M0 12V40',4,'#c98a5a')+sign('#c98a5a',arrow(180)),l('M0 12V40',4,'#c98a5a')+sign('#58b8e8',arrow(0))],
 ['the left orchid',38,206,30,orchid('#ff9cc4'),orchid('#fff'),orchid('#b18cf5')],
 ['the kitty\'s face',182,196,30,...[0,1].map(q=>g(0,0,body('#ffd45e'),.95)+head('#c9c2dc',q))],
 ['the rain hat',182,160,20,...['#ffd45e','#ff7bab'].map(q=>p('M-34 10Q-20-18 0-18Q20-18 34 10Q0 0-34 10Z',q)),''],
 ['the leaf umbrella',250,182,26,...['#58c48a','#ff9a5c'].map(q=>l('M0-4V40',3.6,'#4fae63')+p('M-28 4Q-20-24 0-24Q20-24 28 4Q14-4 0 4Q-14-4-28 4Z',q)+l('M0-22V2',2))],
 ['the right orchid',326,216,28,orchid('#ffc23a'),orchid('#ff7a8f'),orchid('#8fd8f5')],
 ['the frog',104,238,24,frog('#8fdc7c'),frog('#ffb02e'),''],
 ['the flytrap',58,284,30,...[1,0].map(q=>g(0,4,potp('#b18cf5',l('M0 6V-6',4,'#4fae63')+(q?p('M-16-12Q-22-30 0-30Q22-30 16-12L10-17L5-12L0-17L-5-12L-10-17Z','#74cc84')+p('M-16-10L-10-6L-5-11L0-6L5-11L10-6L16-10Q12 2 0 2Q-12 2-16-10Z','#ff7a8f'):p('M-16-14Q-14-28 0-28Q14-28 16-14Q12-2 0-2Q-12-2-16-14Z','#74cc84')+l('M-16-14Q0-8 16-14',2)))))],
 ['the mushrooms',146,284,25,...['#ff5c5c','#8f7bf0'].map(q=>r(-6,0,12,20,4,'#fff')+p('M-20 3Q-18-20 0-20Q18-20 20 3Z',q)+c(-8,-6,3.4,'#fff',0)+c(6,-9,4,'#fff',0)+c(11,-1,2.6,'#fff',0)),''],
 ['the snail',224,292,22,snail('#ffd45e'),flip(snail('#ffd45e')),snail('#ff9cc4')],
 ['the stream fish',306,290,24,...[fish('#ff9a5c'),fish('#ff5c96'),g(0,0,lily('#fff'),.7)].map(q=>e(0,2,42,18,'#8fd8f5')+q)]]});

/* ---------- the boathouse ---------- */
const kayakV=(f)=>p('M0-44Q17-14 14 14Q12 34 0 46Q-12 34-14 14Q-17-14 0-44Z',f)+e(0,2,6.500,13,'#6e3b55')+l('M0-34V-20M0 24V36',2.6,'#fff');
const rope=f=>`<circle cx="0" cy="0" r="17" fill="none" stroke="${I}" stroke-width="12"/><circle cx="0" cy="0" r="17" fill="none" stroke="${f}" stroke-width="7.500"/>`+l('M-10 15L-12 24M10 15L12 24M-18-8L-9-4M18-8L9-4',2.4);
PICS.push({id:'boathouse',name:'the boathouse',bg:()=>r(0,0,360,320,0,'#cfe6ee',0)+rep(7,i=>l(`M0 ${i*32+18}H360`,2,'#b4d3de'))+r(-4,226,368,100,0,'#d9a878')+rep(9,i=>l(`M${i*46-10} 320L${i*42+10} 228`,2,'#c08c5c'))+r(132,300,96,30,8,'#7fd3ee'),
 things:[
 ['the pink kayak',34,132,[17,46],kayakV('#ff7bab'),kayakV('#58c48a'),''],
 ['the blue kayak',84,132,[17,46],kayakV('#58b8e8'),kayakV('#ffb02e')],
 ['the window',186,60,[36,32],...[g(0,8,duck(),.9),g(0,10,ship('#ff7a5c','#9be0a8'),.7),''].map(q=>r(-34,-30,68,60,6,'#c9efff')+'<path d="M-33 8Q0 2 33 8V24Q33 29 28 29H-28Q-33 29-33 24Z" fill="#7fd3ee"/>'+q+r(-34,-30,68,60,6,'none'))],
 ['the life vest',268,64,27,vest('#ff9a3c'),vest('#ff5c5c'),vest('#ffd45e')],
 ['the coil of rope',326,62,25,rope('#ffe0a8'),rope('#ff9cc4'),''],
 ['the lantern',128,46,25,...['#ffe07a','#8ff0c8'].map(q=>l('M0-28V-18',2.6)+r(-9,-18,18,7,2,'#6e3b55')+p('M-12-11H12L15 14H-15Z',q)+r(-17,14,34,7,2,'#6e3b55')+l('M0-6V8',3,'#ff9a5c')),l('M0-28V-18',2.6)+r(-9,-18,18,7,2,'#6e3b55')+p('M-12-11H12L15 14H-15Z','#b9b0d0')+r(-17,14,34,7,2,'#6e3b55')],
 ['the kitty\'s face',180,178,30,...[0,1].map(q=>g(0,0,body('#fff')+l('M-23 40H23M-25 52H25M-25 64H25',4,'#4a90e2'),.95)+head('#a9b8d6',q))],
 ['the captain\'s hat',180,142,18,cap('#fff'),cap('#4a78d6'),''],
 ['the fishing net',272,152,30,...[fish('#ff9a5c'),'',fish('#b18cf5')].map(q=>l('M16 14L36 46',5,'#c98a5a')+g(-4,-4,c(0,0,22,'#ffffffaa')+q+l('M-15-14L15 16M-21 2L4 21M-4-21L21 4M14-15L-16 15M21-3L-3 21M4-21L-21 3',1.2,'#8a5c7b')+c(0,0,22,'none')))],
 ['the anchor',330,170,27,anchor('#7c8bb8'),anchor('#ffc23a'),anchor('#ff7bab')],
 ['the oars',122,180,28,...['#ffd45e','#ff5c96'].map(q=>[-1,1].map(k=>rot(k*16,l('M0-20V34',4.4,'#b87f4d')+e(0,-20,8,14,q))).join(''))],
 ['the crab',52,272,25,crab(),'',flip(snail('#ff9cc4'))],
 ['the tackle box',120,264,27,...['#58c48a','#e0455f'].map(q=>l('M-9-14V-23H9V-14',3.4)+r(-24,-14,48,32,4,q)+l('M-24-3H24',2.4)+r(-5,-7,10,9,2,'#ffe07a'))],
 ['the duck in the water',180,300,24,g(0,-2,duck(),.9),g(0,-2,flip(duck()),.9),g(0,2,balloon('#ff5c5c'),0)+g(0,0,lily('#ffb4d2'),1)],
 ['the bucket',250,268,26,...[1,2,0].map(n=>l('M-17-12Q0-36 17-12',3)+rep(n,i=>g(-5+i*12,-14,rot(-90,fish('#ff9a5c')),.8))+p('M-19-12H19L13 20H-13Z','#7cc6f2')+l('M-17-2H17',3,'#fff'))],
 ['the life ring',318,272,25,...['#ff5c5c','#58c48a'].map(q=>c(0,0,21,'#fff')+[0,90,180,270].map(a=>rot(a,`<path d="M-7-20.500A21 21 0 0 1 7-20.500L4-9A9 9 0 0 0-4-9Z" fill="${q}"/>`)).join('')+c(0,0,21,'none')+c(0,0,9,'#d9a878'))]]});

/* ---------- the mama shop under the block ---------- */
const chips=(f,q)=>p('M-15-20L-10-17L-5-20L0-17L5-20L10-17L15-20Q12 0 15 20L10 17L5 20L0 17L-5 20L-10 17L-15 20Q-12 0-15-20Z',f)+c(0,0,8.500,'#fff')+g(0,0,q,.5);
const tin=(f)=>r(-12,-14,24,30,3,f)+e(0,-14,12,4,'#dfe4f0')+r(-12,-4,24,11,0,'#fff')+c(0,1.500,3.4,f,0);
const lolly=(f,h)=>l('M0 4V28',3.4,'#fff')+c(0,-8,13,f)+l('M0-8Q6-12 8-6Q6 2-2 0Q-10-6-3-15Q4-20 10-14',2.6,h);
const fan2=f=>l('M0 18V34',5)+e(0,35,15,5,f)+c(0,0,21,'#fff')+[0,120,240].map(a=>rot(a,e(0,-10,5.5,9,f))).join('')+c(0,0,4,I,0);
PICS.push({id:'mamashop',name:'the mama shop',bg:()=>r(0,0,360,320,0,'#fff3dd',0)+r(18,34,324,150,8,'#d9b48c')+r(24,40,312,138,6,'#fbe3c4',0)+shelfL(88,24,336)+shelfL(136,24,336)+r(-4,196,368,34,5,'#8fd0c0')+r(-4,228,368,98,0,'#e9e0f5')+rep(8,i=>r(i*48-6,250,40,30,5,'#ddd0ee',0))+rep(8,i=>r(i*48-30,286,40,30,5,'#ddd0ee',0)),
 things:[
 ['the shop awning',180,17,[178,20],...[['#58b8e8','#fff'],['#ff9a6b','#fff']].map(q=>rep(9,i=>p(`M${i*40-180}-24H${i*40-140}V10Q${i*40-160} 26 ${i*40-180} 10Z`,q[i%2])))],
 ['the pink snack',52,64,22,chips('#ff9cc4',fish('#ff9a5c')),chips('#9be0a8',fish('#ff9a5c')),''],
 ['the yellow snack',100,64,22,chips('#ffd45e',heart('#ff5c96')),chips('#8f9bf0',heart('#ff5c96'))],
 ['the lucky cat',236,62,25,...[0,1].map(k=>(k?flip:q=>q)(e(0,12,15,14,'#fff')+g(0,-6,head('#fff',0),.45)+p('M10 4L16-22Q22-28 25-20L20 8Z','#fff')+c(0,14,6,'#ffc23a')+l('M-9 5Q0 9 9 5',3,'#e0455f'))),e(0,12,15,14,'#6e6480')+g(0,-6,head('#6e6480',0),.45)+p('M10 4L16-22Q22-28 25-20L20 8Z','#6e6480')+c(0,14,6,'#ffc23a')+l('M-9 5Q0 9 9 5',3,'#e0455f')],
 ['the red bottle',290,66,23,bottle('#ff7a6b','#fff'),bottle('#8fd6a0','#fff'),bottle('#ffb02e','#fff')],
 ['the sweets jar',50,120,20,jarS('#ff9a5c'),jarS('#8f7bf0'),''],
 ['the tins',108,120,24,g(-14,0,tin('#e0455f'))+g(14,0,tin('#e0455f')),g(-14,0,tin('#4a90e2'))+g(14,0,tin('#4a90e2')),tin('#e0455f')],
 ['the toy car',262,122,24,...['#58c48a','#ff7bab'].map(q=>p('M-22 8V-2Q-20-6-12-6L-6-16H8L14-6Q22-6 22 0V8Z',q)+c(-12,9,6,'#fff')+c(12,9,6,'#fff'))],
 ['the biscuits',314,118,22,...['#c98a5a','#ffc0d8'].map(q=>c(-8,4,12,q)+c(8,-3,12,q)+[[-11,1],[-5,8],[5,-7],[11,0]].map(z=>c(z[0],z[1],2,I,0)).join('')),''],
 ['the shop kitty\'s face',180,158,29,...[0,1].map(q=>g(0,0,head('#f3c9a0',q),.94))],
 ['the shop kitty\'s glasses',180,118,18,g(0,4,p('M-20 6Q-20-14 0-14Q20-14 20 6Z','#ff5c96')+c(0,-15,5,'#fff')),'',g(0,8,bow('#ff5c96'))],
 ['the cash box',84,196,27,...['#8f7bf0','#ff9a6b'].map(q=>p('M-24 16V-2L-16-14H16L24-2V16Z',q)+r(-12,-10,24,8,2,'#8ff0c8')+[-10,0,10].map(x=>c(x,6,3,'#fff')).join(''))],
 ['the lollies',270,186,27,g(-12,0,lolly('#ff7bab','#fff'))+g(14,2,lolly('#7cc6f2','#fff')),g(-12,0,lolly('#ffd45e','#ff7a5c'))+g(14,2,lolly('#7cc6f2','#fff')),g(0,0,lolly('#ff7bab','#fff'))],
 ['the ice cream box',60,270,30,...['#7cc6f2','#ff9cc4'].map(q=>r(-34,-18,68,42,6,'#fff')+r(-34,-22,68,11,4,q)+g(0,5,ice('#ffb4d2',0),.62))],
 ['the shop cat\'s ball',146,282,22,ball('#ff5c96'),ball('#58c48a'),''],
 ['the broom',222,270,30,...['#ffc23a','#b18cf5'].map(q=>rot(14,l('M0-36V8',4.4,'#b87f4d')+p('M-9 6H9L15 30H-15Z',q)+l('M-4 14L-6 28M4 14L6 28',2)))],
 ['the standing fan',312,264,28,fan2('#7cc6f2'),fan2('#ff7bab'),fan2('#9be0a8')]]});

/* ---------- the wok station ---------- */
const steam=l('M-14-18Q-20-26-14-34M2-20Q-4-28 2-36M18-18Q12-26 18-34',3,'#fff');
const prawn=f=>`<path d="M-10 8Q-16-10 2-12Q14-12 14-2" fill="none" stroke="${I}" stroke-width="13" stroke-linecap="round"/><path d="M-10 8Q-16-10 2-12Q14-12 14-2" fill="none" stroke="${f}" stroke-width="8.500" stroke-linecap="round"/>`+c(13,-3,1.7,I,0)+p('M-10 8L-18 18H-4Z',f);
const uten=(k,f)=>l('M0-26V6',4.4,f)+(k===0?p('M-11 6H11L9 28H-9Z','#cfd6e6'):k===1?p('M-13 8H13Q12 26 0 26Q-12 26-13 8Z','#cfd6e6'):c(0,17,12,'#cfd6e6')+[[-4,14],[4,14],[0,21],[-6,20],[6,20]].map(q=>c(q[0],q[1],1.6,I,0)).join(''));
const egg=()=>p('M-20 4Q-22-10-8-12Q4-18 14-8Q26-2 16 8Q6 16-6 12Q-18 14-20 4Z','#fff')+c(0,-1,7,'#ffb02e');
PICS.push({id:'wok',name:'the kitchen',bg:()=>r(0,0,360,320,0,'#dff3ee',0)+rep(6,j=>rep(9,i=>r(i*42-8,j*32+4,38,28,3,(i+j)%2?'#d2ece6':'#e9f9f5',0)))+r(-4,206,368,120,0,'#cfd6e6')+r(-4,196,368,14,4,'#eef2fa')+r(20,232,96,76,6,'#aeb8d0')+r(246,232,96,76,6,'#aeb8d0')+l('M96 34H264',4,'#8a93ad'),
 things:[
 ['the first tool',116,62,28,uten(0,'#ff7bab'),uten(0,'#58c48a'),''],
 ['the second tool',160,62,26,uten(1,'#ffb02e'),uten(1,'#8f7bf0')],
 ['the third tool',204,62,26,uten(2,'#7cc6f2'),uten(2,'#ff5c5c'),''],
 ['the garlic string',248,68,28,...['#fff','#ff5c5c','#ffb02e'].map(q=>l('M0-32V20',2.6,'#c98a5a')+[-14,2,18].map((y,i)=>g(i%2?6:-6,y,p('M0-12Q-12-4-10 4Q0 10 10 4Q12-4 0-12Z',q))).join(''))],
 ['the calendar',46,60,30,...[fish('#ff9a5c'),g(0,2,heart('#ff5c96')),g(0,2,paw('#58b8e8'),1.2)].map(q=>r(-25,-30,50,60,4,'#fff')+r(-25,-30,50,14,4,'#e0455f')+g(0,2,q)+l('M-14 21H14',2.4))],
 ['the fan in the wall',312,58,28,...['#7cc6f2','#ffc23a'].map(q=>r(-27,-27,54,54,6,'#fff')+c(0,0,21,'#c9d2e6')+[0,90,180,270].map(a=>rot(a,e(0,-10,5.5,9,q))).join('')+c(0,0,4,I,0))],
 ['the chef\'s face',180,146,30,...[0,1].map(q=>g(0,0,body('#fff'),.8)+head('#d0a37c',q))],
 ['the chef\'s hat',180,108,20,p('M-19 14V0Q-32-3-26-14Q-18-24-8-18Q0-28 10-18Q24-23 26-10Q28 0 19 1V14Z','#fff')+l('M-19 7H19',2),p('M-26 12Q-20-10 0-10Q20-10 26 12Z','#e0455f')+[[-10,2],[0,-3],[10,3]].map(q=>c(q[0],q[1],2.4,'#fff',0)).join('')+p('M24 10L38 4L34 18Z','#e0455f'),g(0,4,bow('#ff5c96'),1.1)],
 ['the food in the wok',68,176,36,...[[0,-6,prawn('#ff8a6b')],[0,-8,egg()],[0,-6,bloom('#74cc84','#fff',1.2)]].map(q=>g(0,8,wokp(g(q[0],q[1],q[2],.95)+steam)))],
 ['the fire',68,218,[36,16],...['#ff7a3c','#58a8ff'].map(flame)],
 ['the soup pot',296,172,32,...[['#ff7bab',1],['#58b8e8',1],['#ff7bab',0]].map(q=>(q[1]?steam.replace('#fff','#fff'):'')+r(-28,-10,56,34,6,q[0])+l('M-28 2H-36M28 2H36',5)+r(-31,-15,62,8,4,'#fff')+c(0,-18,4,I))],
 ['the chilli plate',180,212,28,...['#ff4d4d','#5fc46f'].map(q=>e(0,8,34,10,'#fff')+[-12,4].map(x=>g(x,0,p('M-8-8Q4-12 16 8Q0 8-8-8Z',q)+l('M-8-8L-13-13',3,'#4fae63'))).join('')),e(0,8,34,10,'#fff')+g(-8,-1,p('M-10 6A10 10 0 0 1 10 6Z','#c9f08f'))+g(12,0,p('M-10 6A10 10 0 0 1 10 6Z','#c9f08f'))],
 ['the soy sauce',116,190,24,bottle('#6e4a5c'),bottle('#ffd45e'),bottle('#ff7a5c','#58c48a')],
 ['the rice cooker',68,272,30,...['#ff9cc4','#9be0a8'].map(q=>p('M-24-6Q-28 22-16 24H16Q28 22 24-6Z',q)+p('M-25-6Q0-30 25-6Z','#fff')+c(0,8,6,'#fff')+c(0,8,2.4,'#ff5c5c',0)+c(0,-19,4,I))],
 ['the cat under the table',180,280,28,...[g(0,4,head('#6e6480',0),.8),g(0,4,head('#fff',0),.8),''].map(q=>q)],
 ['the vegetable basket',294,274,30,...['#ff9a5c','#b18cf5'].map(q=>[-14,0,14].map(x=>g(x,-10,p('M-7 6Q-10-10 0-12Q10-10 7 6Z',q)+l('M0-12L-4-20M0-12L4-20',2.6,'#4fae63'))).join('')+p('M-28-6H28L22 20H-22Z','#e0a868')+l('M-25 4H25M-23 12H23',1.8,'#a8713f'))]]});

/* ---------- the old cinema ---------- */
const seatC=f=>p('M-22 26V-8Q-22-22 0-22Q22-22 22-8V26Z',f)+l('M-14 26V-4Q-14-13 0-13Q14-13 14-4V26',2,'#fff');
const clap=f=>r(-24,-6,48,30,3,'#4a4168')+rot(-14,r(-24,-19,50,11,2,'#fff')+[-16,0,16].map(x=>p(`M${x-5}-8L${x+1}-19H${x+8}L${x+2}-8Z`,'#4a4168')).join(''))+g(0,10,f);
PICS.push({id:'cinema',name:'the cinema',bg:()=>r(0,0,360,320,0,'#6b3f6e',0)+r(66,20,228,128,8,'#fff6e8')+p('M-10-4H44Q62 70 44 168H-10ZM370-4H316Q298 70 316 168H370Z','#e0455f')+l('M10 0Q18 80 10 166M28 0Q38 80 28 166M350 0Q342 80 350 166M332 0Q322 80 332 166',2.4,'#b8304e')+r(-4,166,368,160,0,'#7d4f86')+rep(6,i=>r(i*66-14,190,52,34,10,'#8f5f98',0)),
 things:[
 ['the bunting',180,12,[110,15],...[['#ffd45e','#ff9cc4'],['#7cc6f2','#fff']].map(q=>l('M-112-8Q0 6 112-8',2)+rep(9,i=>g(-96+i*24,-3+4*Math.cos((i-4)/3.2),p('M-9-3H9L0 14Z',q[i%2]))))],
 ['the sun in the film',116,62,28,g(0,0,sun(0),.8),g(0,0,moon(0)),''],
 ['the film kitty',180,96,30,g(0,4,head('#ffd9a0',0),.86),g(0,4,head('#ffd9a0',1),.86),g(0,4,head('#9b93c0',0),.86)],
 ['the film heart',244,60,24,g(0,0,heart('#ff5c96'),1.5),star(17,'#ffc23a'),g(0,0,heart('#58b8e8'),1.5)],
 ['the film tree',246,116,26,g(0,-2,tree('#7fd08f'),.7),g(0,-2,tree('#ffb4d2'),.7),g(0,10,hdb('#ff9cc4',2),.42)],
 ['the film boat',112,120,28,g(0,0,ship('#ff7a5c','#9be0a8'),.7),g(0,0,ship('#b18cf5','#ffd45e'),.7),g(0,2,plane('#ff7bab'),.6)],
 ['the left lamp',22,86,25,...['#ffe07a','#b9b0d0'].map(q=>p('M-12 14L-18-14H18L12 14Z',q)+r(-5,14,10,12,2,'#c98a5a'))],
 ['the right lamp',338,86,25,...['#ffe07a','#b9b0d0'].map(q=>p('M-12 14L-18-14H18L12 14Z',q)+r(-5,14,10,12,2,'#c98a5a'))],
 ['the kitty with popcorn',176,206,28,...[0,1].map(q=>g(0,0,body('#58b8e8'),.95)+g(0,0,head('#ffb98a',q),.92))],
 ['the 3D glasses',176,170,16,g(0,4,bow('#ffd45e')),'',g(0,4,p('M-20 8L-14-16L0 0L14-16L20 8Z','#ffd45e'))],
 ['the popcorn',228,238,28,popc('#ff5c5c'),popc('#4a90e2'),popc('#58c48a')],
 ['the drink',122,240,26,drink('#ff7a6b','#fff'),drink('#8fd6a0','#ff5c96'),''],
 ['the film reel',56,214,27,reel('#8a93b8'),reel('#ffc23a'),reel('#ff9cc4')],
 ['the projector',304,212,32,...['#8fd0c0','#ff9a6b'].map(q=>r(-22,-6,40,28,5,q)+c(-12,-18,12,'#cfd6e6')+c(12,-18,12,'#cfd6e6')+c(-12,-18,3.4,I,0)+c(12,-18,3.4,I,0)+p('M-22 0L-34-6V18L-22 12Z','#cfd6e6')+l('M-12 22L-18 34M10 22L16 34',4))],
 ['the ticket',50,284,24,...['#ffd45e','#ff9cc4','#8ff0c8'].map(q=>rot(-10,p('M-28-14H28V-5A5 5 0 0 0 28 5V14H-28V5A5 5 0 0 0-28-5Z',q)+l('M12-14V14',2)+g(-8,0,star(9,'#fff'))))],
 ['the clapper board',304,284,28,clap(star(8,'#ffe07a')),clap(heart('#ff5c96')),''],
 ['the red seat',176,288,28,seatC('#e0455f'),seatC('#4a78d6'),seatC('#58c48a')]]});

/* ---------- the ticket office ---------- */
const phoneO=f=>p('M-22 18V6Q-14-4-10-6H10Q14-4 22 6V18Z',f)+c(0,7,7.500,'#fff')+c(0,7,2.4,I,0)+p('M-26-6Q-26-20 0-20Q26-20 26-6L14-4L12-11H-12L-14-4Z',f);
const typew=f=>r(-14,-26,28,20,2,'#fff')+l('M-9-19H9M-9-13H4',2)+r(-26,-10,52,10,4,'#cfd6e6')+p('M-22 0H22L28 18H-28Z',f)+[-14,-5,4,13].map(x=>c(x,6,2.6,'#fff')).join('')+[-10,-1,8].map(x=>c(x,12.500,2.6,'#fff')).join('');
const globe=f=>c(0,-6,18,'#8fd8f5')+`<path d="M-12-14Q-4-24 4-18Q2-8-6-6Q-14-4-12-14ZM4-4Q14-10 15 0Q8 10 2 6Z" fill="${f}"/>`+c(0,-6,18,'none')+l('M14-24A23 23 0 0 1 8 16M0 14V20',3,'#c98a5a')+e(0,22,13,4.500,'#c98a5a');
const posterP=(f,q)=>r(-25,-32,50,64,4,f)+g(0,-6,q)+l('M-14 17H14M-8 24H8',2.6,'#fff');
PICS.push({id:'office',name:'the ticket office',bg:()=>r(0,0,360,320,0,'#f7dfc6',0)+rep(12,i=>r(i*32,0,16,200,0,'#f2d3b4',0))+r(-4,196,368,16,0,'#a8713f')+r(-4,210,368,120,0,'#c98a5a')+r(14,226,152,86,6,'#d99a66')+r(194,226,152,86,6,'#d99a66'),
 things:[
 ['the tall poster',44,66,32,posterP('#8f7bf0',g(0,0,moon(0),.8)),posterP('#ff9a6b',g(0,0,sun(0),.6)),posterP('#58b8e8',g(0,2,fish('#fff')))],
 ['the wall clock',108,52,23,clock('0 -12','9 0'),clock('0 -12','0 11'),clock('0 -12','-9 0')],
 ['the window view',180,64,[40,38],...[g(0,6,hdb('#ff9cc4',3),.62),g(0,4,tree('#7fd08f'),1),g(0,0,sun(0),.9)].map(q=>r(-38,-36,76,72,7,'#c9efff')+q+r(-38,-36,76,72,7,'none')+p('M-44-42H44V-34H-44Z','#e0455f'))],
 ['the keys on hooks',254,54,26,...[3,2,1].map(n=>r(-28,-20,56,12,4,'#a8713f')+rep(n,i=>g(-17+i*17,0,c(0,-3,5.500,'#ffd45e')+l('M0 3V17M0 11H5M0 16H5',3,'#d99a1f'))))],
 ['the lucky fish picture',322,62,30,...[fish('#ff9a5c'),g(0,2,paw('#58b8e8'),1.4),g(0,2,heart('#ff5c96'),1.1)].map(q=>r(-28,-24,56,48,5,'#ffc23a')+r(-20,-16,40,32,3,'#fff')+q)],
 ['the ticket kitty\'s face',180,152,30,...[0,1].map(q=>g(0,0,body('#e0455f'),.8)+head('#e6dccf',q))],
 ['the ticket kitty\'s cap',180,114,18,cap('#e0455f'),cap('#4a78d6'),''],
 ['the desk lamp',50,168,29,...['#58c48a','#ff7bab'].map(q=>e(0,27,16,5,'#6e3b55')+l('M0 26L-8 4L8-12',4)+p('M-8-22L22-14L12 2L-14-10Z',q)),e(0,27,16,5,'#6e3b55')+l('M0 26L-8 4L8-12',4)+p('M-8-22L22-14L12 2L-14-10Z','#58c48a')+c(6,-1,7,'#ffe07a')],
 ['the typewriter',116,178,30,typew('#7cc6f2'),typew('#ff9cc4')],
 ['the telephone',250,180,27,phoneO('#e0455f'),phoneO('#58c48a'),phoneO('#ffc23a')],
 ['the globe',316,170,28,globe('#74cc84'),globe('#ffb4d2'),''],
 ['the stack of books',56,266,28,...[['#ff7bab','#7cc6f2','#ffd45e'],['#ffd45e','#58c48a','#ff7bab']].map(q=>q.map((f,i)=>r(-26+i*3,12-i*13,50-i*5,12,2,f)).join('')),r(-26,12,50,12,2,'#ff7bab')+r(-23,-1,45,12,2,'#7cc6f2')],
 ['the roll of tickets',124,268,26,...['#ffd45e','#ff9cc4'].map(q=>c(-4,0,19,q)+c(-4,0,7,'#d99a66')+p('M-4 19H28V8H12',q)+l('M8 19V11M18 19V8',2)),''],
 ['the piggy bank',236,268,27,...['#ffb4d2','#8fd8f5'].map(q=>r(-14,12,8,12,2,q)+r(6,12,8,12,2,q)+e(0,2,23,16,q)+p('M-14-10L-16-20L-6-14Z',q)+e(-21,4,5,7,'#fff')+c(-12,-2,2,I,0)+l('M22 0Q30-2 26-8',2.6)+l('M-2-9H8',3.4)),''],
 ['the hat box',310,266,27,...[['#8ff0c8','#ff5c96'],['#c9b8ff','#ffd45e']].map(q=>p('M-24-8H24V20H-24Z',q[0])+r(-27,-16,54,11,4,q[0])+r(-5,-16,10,36,0,q[1])+g(0,-20,bow(q[1]),.8))]]});

/* ---------- under the sea ---------- */
const seah=f=>p('M2-26Q-14-28-14-14Q-14-6-6 0Q-14 12 0 20Q10 26 12 16Q4 18 4 10Q14 2 10-12L22-14L20-20L8-22Q8-26 2-26Z',f)+c(2,-17,2,I,0)+p('M-10-4Q-20 0-14 8L-7 4Z',f);
const shell=f=>p('M0 18Q-26 10-22-8Q-14-22 0-20Q14-22 22-8Q26 10 0 18Z',f)+l('M0 16V-18M0 16L-13-13M0 16L13-13',2)+p('M-9 16H9L5 24H-5Z',f);
PICS.push({id:'undersea',name:'the sea',bg:()=>r(0,0,360,320,0,'#8fdcf3',0)+`<path d="M0 0H360V24Q330 34 300 24T240 24T180 24T120 24T60 24T0 24Z" fill="#c9f3fd"/><path d="M60 24L10 220H70L110 24ZM210 24L190 200H250L250 24Z" fill="#a8e6f7"/><path d="M0 252Q90 236 180 252T360 246V320H0Z" fill="#ffe6b0"/>`+[[30,290],[150,300],[230,268],[330,300],[96,270]].map(q=>e(q[0],q[1],5,2.4,'#f0cd84',0)).join(''),
 things:[
 ['the submarine',84,64,38,subm('#ffd45e'),subm('#ff7bab'),flip(subm('#ffd45e'))],
 ['the jellyfish',178,62,30,g(0,-6,jelly('#ffb4e0')),g(0,-6,jelly('#b8a4ff')),''],
 ['the turtle',290,62,32,turtle('#58c48a'),turtle('#ff9a6b'),flip(turtle('#58c48a'))],
 ['the big fish',42,138,26,...['#ff7a5c','#8f7bf0'].map(q=>g(0,0,p('M-22 0Q-6-22 12-4L26-14V14L12 4Q-6 22-22 0Z',q)+l('M-6-11Q0 0-6 11M3-9Q8 0 3 9',3,'#fff')+c(-13,-3,2.4,I,0))),''],
 ['the bubbles',118,122,24,c(-6,8,9,'#e6fbff')+c(8,-4,6.500,'#e6fbff')+c(-4,-14,4.500,'#e6fbff'),'',g(0,0,heart('#fff'),1.2)],
 ['the diver kitty\'s face',190,166,30,...[0,1].map(q=>g(0,0,body('#4a5a8c'),.95)+head('#ffd9a0',q))],
 ['the snorkel mask',190,130,17,...['#ff5c96','#ffc23a'].map(q=>r(-26,-9,52,19,9,'#c9f3fd')+l('M-26 0H-34M26 0H34',4)+l('M34 10V-14',5,q)),''],
 ['the octopus',300,152,30,oct('#ff9cc4'),oct('#ff9a5c'),oct('#ff9cc4',1)],
 ['the seahorse',254,216,26,seah('#ffc23a'),seah('#58c48a'),''],
 ['the pink coral',40,240,28,coral('#ff8fb8'),coral('#ffb02e'),coral('#b18cf5')],
 ['the starfish',108,250,24,...['#ff9a5c','#ff5c96'].map(q=>star(21,q)+g(0,0,face())),''],
 ['the treasure chest',318,256,30,chest(0),chest(1)],
 ['the shell',70,294,23,shell('#c9b8ff'),shell('#ffb4d2'),''],
 ['the crab',192,284,25,crab(),flip(snail('#7cc6f2')),''],
 ['the message in a bottle',266,294,24,...['#c9f0d8','#ffc0d8'].map(q=>rot(70,p('M-5-20H5V-10Q11-6 11 0V20H-11V0Q-11-6-5-10Z',q)+r(-5,-27,10,8,2,'#c98a5a')+r(-6,0,12,14,2,'#fff6d8'))),'']]});

/* ---------- the sea lookout ---------- */
const light2=(a,on)=>(on?'<path d="M4-46L46-62V-30Z" fill="#fff2a8"/>':'')+p('M-13 40L-9-34H9L13 40Z','#fff')+p('M-10-14H10L11 4H-11Z',a)+p('M-12 20H12L13 40H-13Z',a)+r(-9,-52,18,18,2,on?'#ffe07a':'#c9d2e6')+p('M-13-52L0-66L13-52Z',a);
const sail=(a,b)=>l('M0-34V14',3.4)+p('M4-32Q28-10 26 8H4Z',a)+p('M-4-26Q-20-8-20 8H-4Z',b)+p('M-28 14H28L18 28H-18Z','#c98a5a');
const whale=f=>p('M-32 10Q-34-18-4-18Q20-18 24 0Q30-2 32-14L40-8Q36 16 14 20H-20Q-32 20-32 10Z',f)+p('M-31 12Q-10 20 14 20H-20Q-31 20-31 12Z','#fff',' stroke="none"')+c(-18,-2,2.4,I,0)+l('M-26 8Q-20 12-14 8',2)+l('M-8-20V-30M-8-30Q-18-36-20-28M-8-30Q2-36 4-28',3,'#fff');
const tele=f=>l('M0 6L-16 40M0 6L16 40M0 6V38',4)+rot(-14,r(-26,-10,38,18,3,f)+r(10,-13,18,24,3,'#ffe07a')+r(-34,-6,10,11,2,'#6e3b55'));
PICS.push({id:'lookout',name:'the sea lookout',bg:()=>r(0,0,360,320,0,'#ffd9c4',0)+r(0,60,360,80,0,'#ffe9d2',0)+r(-4,132,368,110,0,'#5fc0dd')+l('M20 160Q30 155 40 160T60 160M160 152Q170 147 180 152T200 152M300 186Q310 181 320 186T340 186M100 200Q110 195 120 200',2.6,'#c9f1fb')+r(-4,236,368,90,0,'#d6cbc0')+rep(5,i=>r(i*80-20,244,70,34,4,'#cabdb0',0))+rep(5,i=>r(i*80-58,284,70,34,4,'#cabdb0',0)),
 things:[
 ['the sun',52,48,32,sun(0),sun(1),g(0,0,moon(1))],
 ['the seagulls',122,54,24,...[2,1].map(n=>rep(n,i=>g(-8+i*18,-6+i*16,l('M-13-4Q-6-13 0-2Q6-13 13-4',4,'#fff')+l('M-13-4Q-6-13 0-2Q6-13 13-4',1.6)))),''],
 ['the cloud',204,42,32,cloudS(),''],
 ['the lighthouse',314,108,[26,48],light2('#ff5c5c',0),light2('#4a90e2',0),light2('#ff5c5c',1)],
 ['the cargo ship',92,122,36,ship('#ff7a5c','#9be0a8'),ship('#8f7bf0','#ffb02e'),flip(ship('#ff7a5c','#9be0a8'))],
 ['the sailing boat',228,112,30,g(0,0,sail('#fff','#ff9cc4')),g(0,0,sail('#ffd45e','#7cc6f2')),''],
 ['the whale',50,194,34,whale('#7c9be8'),whale('#ff9cc4'),e(0,0,14,8,'#c9f1fb',0)],
 ['the buoy',276,194,24,...['#ff5c5c','#58c48a'].map(q=>p('M-12 12L-6-14H6L12 12Z',q)+l('M-9 0H9',4,'#fff')+c(0,-19,5,'#ffe07a')+e(0,14,18,5,'#ffd45e'))],
 ['the lookout kitty\'s face',160,196,30,...[0,1].map(q=>g(0,0,body('#58c48a')+l('M-23 44H23',6,'#6e3b55'))+head('#f3c9a0',q))],
 ['the scarf',160,232,17,...['#ff5c96','#ffd45e'].map(q=>r(-22,-7,44,13,6,q)+p('M8 4H20L22 24H10Z',q)),''],
 ['the telescope',232,250,32,...['#8f7bf0','#ff9a6b'].map(q=>g(0,-4,tele(q))),g(0,-4,flip(tele('#8f7bf0')))],
 ['the flag',26,262,28,...[['#ff5c96',star(8,'#fff')],['#4a90e2',star(8,'#fff')],['#ff5c96',g(0,0,paw('#fff'),.8)]].map(q=>l('M-14 34V-26',4,'#8c5a34')+p('M-14-25Q0-32 12-25T28-25V0Q14 6 6 0T-14 0Z',q[0])+g(6,-13,q[1]))],
 ['the binoculars',92,274,25,...['#6e6480','#ff9a5c'].map(q=>r(-22,-6,18,26,6,q)+r(4,-6,18,26,6,q)+r(-18,-18,11,14,3,q)+r(7,-18,11,14,3,q)+r(-5,-2,10,9,2,'#ffe07a')+c(-13,14,5.500,'#c9efff')+c(13,14,5.500,'#c9efff')),''],
 ['the sandwich',166,290,22,...['#8fdc7c','#ff7a6b'].map(q=>p('M-20 12L0-16L20 12Z','#fff3dd')+l('M-16 6L0-12M-10 12H16',4.500,q)+p('M-20 12L0-16L20 12Z','none')),''],
 ['the sandbags',316,274,32,...[3,1].map(n=>[[-14,12],[14,12],[0,-6]].slice(3-n).map(q=>e(q[0],q[1],18,11,'#e6cf9f')+l(`M${q[0]-10} ${q[1]}H${q[0]+8}`,1.8,'#c0a468')).join(''))]]});

/* ---------- the bunker radio room ---------- */
const pipe=(f,k)=>l('M-34 0H34',13)+l('M-34 0H34',8.500,f)+(k?c(0,0,11,'#ff5c5c')+l('M-7-7L7 7M7-7L-7 7',3,'#fff'):r(-6,-9,12,18,2,'#ffe07a'));
const helmet=f=>p('M-22 8Q-24-18 0-18Q24-18 22 8Z',f)+r(-26,6,52,8,4,f)+l('M-14 0Q0-6 14 0',2);
PICS.push({id:'bunker',name:'the radio room',bg:()=>r(0,0,360,320,0,'#d8cfdc',0)+rep(6,j=>rep(6,i=>r(i*68-(j%2)*34+2,j*34+2,64,30,4,(i+j)%2?'#cfc5d6':'#e0d8e4',0)))+r(-4,196,368,16,3,'#9c8f73')+r(-4,210,368,120,0,'#b8ac90')+r(20,226,100,84,5,'#a89c7f')+r(240,226,100,84,5,'#a89c7f'),
 things:[
 ['the pipe',62,24,[38,14],pipe('#8fd0c0',0),pipe('#ff9a6b',0),pipe('#8fd0c0',1)],
 ['the hanging lamp',180,32,26,...['#ffe07a','#b9b0d0'].map(q=>l('M0-32V-14',3)+p('M-24 8Q-20-14 0-14Q20-14 24 8Z','#58a08a')+c(0,10,7,q))],
 ['the map',62,86,[38,28],...[[[-16,-6],[14,8]],[[10,-8],[-14,8]],[[-16,-6]]].map(q=>r(-38,-26,76,52,4,'#fff3d6')+'<path d="M-28 4Q-14-18 4-10Q26-14 28 4Q10 20-8 12Q-24 18-28 4Z" fill="#a9e0a4"/>'+q.map(z=>g(z[0],z[1],p('M0 6L-5-3A5.500 5.500 0 1 1 5-3Z','#ff5c5c'))).join(''))],
 ['the wall radio',290,84,34,radioS('#ff9a6b',0),radioS('#7cc6f2',0),radioS('#ff9a6b',1)],
 ['the vent',232,34,23,...['#8a93ad','#ffc23a'].map(q=>r(-26,-14,52,28,5,q)+l('M-18-6H18M-18 0H18M-18 6H18',2.6)),r(-26,-14,52,28,5,'#4a4168')+c(-8,0,4,'#ffe07a',0)+c(8,0,4,'#ffe07a',0)+c(-7,0,1.8,I,0)+c(9,0,1.8,I,0)],
 ['the alarm light',320,28,22,...['#ff5c5c','#58c48a','#ffc23a'].map(q=>p('M-13 8V-4Q-13-16 0-16Q13-16 13-4V8Z',q)+r(-18,7,36,9,3,'#8a93ad')+l('M-20-10L-26-14M20-10L26-14',3,q))],
 ['the radio kitty\'s face',180,150,30,...[0,1].map(q=>g(0,0,body('#7c9a6b'),.8)+head('#d9d2c4',q))],
 ['the headphones',180,108,[32,14],...['#ff5c96','#4a90e2'].map(q=>g(0,42,phones(q))),''],
 ['the radio set',62,170,32,...[1,0].map(q=>r(-34,-20,68,44,5,'#6f8f7c')+c(-18,-4,9,'#fff3dd')+l(q?'M-18-4L-13-10':'M-18-4L-24-9',2.4,'#ff5c5c')+r(-4,-13,30,13,2,'#8ff0c8')+[-20,-8,4,16].map((x,i)=>c(x+3,14,4,q||i%2?'#ff5c5c':'#ffe07a')).join(''))],
 ['the microphone',122,176,24,...['#ffd45e','#ff7bab'].map(q=>e(0,24,14,4.500,'#6e3b55')+l('M0 22V2',4)+r(-9,-22,18,26,9,q)+l('M-8-12H8M-8-5H8',2)),''],
 ['the mug',242,184,22,cup('#fff',1),cup('#58c48a',1),cup('#fff',0)],
 ['the helmet',306,182,28,helmet('#7c9a6b'),helmet('#ff9cc4'),helmet('#7cc6f2')],
 ['the crate',70,266,30,...[star(11,'#ffe07a'),g(0,0,fish('#ff9a5c')),g(0,0,heart('#ff5c96'))].map(q=>r(-30,-22,60,46,4,'#d99a62')+l('M-30-10H30M-30 12H30',2)+c(0,1,14,'#fff')+g(0,1,q,.9))],
 ['the mouse',180,284,22,...[0,1].map(k=>(k?flip:q=>q)(e(0,4,17,11,'#b9b0d0')+c(-10,-7,7,'#ffb4d2')+c(-14,3,1.8,I,0)+l('M16 6Q30 8 26-6',2.6))),p('M-16 10L14-10L18 10Z','#ffe07a')+c(4,3,3,'#e8b93a',0)+c(12,-1,2,'#e8b93a',0)],
 ['the toolbox',290,264,30,...['#ff5c5c','#8f7bf0'].map(q=>l('M-10-14V-24H10V-14',4)+r(-28,-14,56,36,4,q)+r(-28,-14,56,12,4,q)+r(-6,-7,12,11,2,'#ffe07a'))]]});

/* ---------- the baggage belt ---------- */
const guitar=f=>p('M0 28Q-16 28-15 14Q-15 8-10 5Q-13-4-6-8H6Q13-4 10 5Q15 8 15 14Q16 28 0 28Z',f)+c(0,8,4.500,I)+r(-3,-30,6,24,1,'#8c5a34')+r(-6,-37,12,9,2,'#8c5a34');
const crateC=(f)=>r(-26,-20,52,40,5,f)+r(-19,-12,38,26,3,'#fff6e0')+g(0,4,head('#6e6480',0),.36)+l('M-10-12V14M0-12V14M10-12V14',1.8);
PICS.push({id:'belt',name:'the baggage hall',bg:()=>r(0,0,360,320,0,'#e6f0fb',0)+rep(6,i=>l(`M${i*72} 0V150`,2,'#d0dff0'))+r(-4,150,368,62,8,'#5b5470')+rep(12,i=>l(`M${i*32+6} 154L${i*32-4} 208`,2.4,'#756d8c'))+r(-4,206,368,18,4,'#ffc23a')+rep(12,i=>`<path d="M${i*32} 223L${i*32+10} 207H${i*32+20}L${i*32+10} 223Z" fill="${I}"/>`)+r(-4,223,368,100,0,'#d3dcec')+rep(5,i=>l(`M${i*90} 320L${i*80+20} 224`,2,'#bfcadd')),
 things:[
 ['the flight sign',62,42,[46,24],...[plane('#ff7bab'),plane('#58c48a'),flip(plane('#ff7bab'))].map(q=>l('M-24-42V-22M24-42V-22',3)+r(-46,-22,92,44,7,'#4a4168')+g(-2,2,q,.66))],
 ['the belt number',156,40,25,...['1','2','3'].map(q=>l('M0-40V-22',3)+c(0,0,23,'#ffe07a')+t(0,10,q,29,I))],
 ['the wall clock',222,40,23,clock('0 -12','9 0'),clock('0 -12','0 11'),clock('0 -12','-9 0')],
 ['the camera',318,38,27,...[0,1].map(k=>(k?flip:q=>q)(l('M-16-26V-6',4)+rot(14,r(-22,-12,36,20,4,'#fff')+r(13,-8,9,12,2,'#6e3b55')+c(-14,-3,2.6,'#ff5c5c',0))))],
 ['the pink suitcase',46,140,32,g(0,0,bag('#ff7bab')),g(0,0,bag('#ffc23a')),g(0,0,bag('#ff7bab',g(0,0,heart('#fff'))))],
 ['the cat carrier',112,150,30,crateC('#8fd0c0'),crateC('#ff9cc4'),r(-26,-20,52,40,5,'#8fd0c0')+r(-19,-12,38,26,3,'#fff6e0')+l('M-10-12V14M0-12V14M10-12V14',1.8)],
 ['the guitar',182,138,[18,38],...['#ff9a5c','#8f7bf0'].map(q=>g(0,4,guitar(q))),''],
 ['the big box',244,146,28,...[g(0,6,p('M0-10V8M-6-4L0-10L6-4',I).replace(/fill="[^"]*"/,'fill="none"')),g(0,4,heart('#ff5c96'),.8),g(0,4,fish('#ff9a5c'),.8)].map(q=>r(-26,-22,52,44,3,'#e0b483')+r(-26,-22,52,10,3,'#f0cda0')+l('M0-22V-12',5,'#fff')+q)],
 ['the green backpack',318,142,29,...['#58c48a','#4a78d6'].map(q=>l('M-8-24Q0-34 8-24',4)+p('M-22 24V-6Q-22-26 0-26Q22-26 22-6V24Z',q)+r(-14,2,28,17,4,'#fff')+l('M-14 8H14',2)),g(0,2,bear('#d9a066','#ff5c96'),.95)],
 ['the porter kitty\'s face',182,228,28,...[0,1].map(q=>g(0,0,body('#ff9a3c')+l('M-24 44H24',6,'#ffe07a'),.92)+g(0,0,head('#c9c2dc',q),.92))],
 ['the porter\'s cap',182,194,17,cap('#4a78d6'),cap('#e0455f'),g(0,4,bow('#ff5c96'))],
 ['the trolley',62,264,36,troll()+r(-18,-12,42,24,4,'#58b8e8'),troll(),troll()+r(-18,-12,42,24,4,'#ff9cc4')],
 ['the luggage tag',122,290,23,...['#ffe07a','#8ff0c8'].map(q=>rot(-16,p('M-24-10L-14-16H22V16H-14L-24 10Z',q)+c(-15,0,3.4,'#fff')+l('M-4-5H14M-4 4H8',2.4)+l('M-18 0Q-32-2-30-14',2.4))),''],
 ['the lost teddy',256,274,27,bear('#ffb4d2','#58b8e8'),bear('#d9a066','#58b8e8'),''],
 ['the yellow cone',322,272,28,...['#ff9a3c','#58c48a'].map(q=>p('M-7-22H7L16 18H-16Z',q)+`<path d="M-10-6H10L12.500 5H-12.500Z" fill="#fff"/>`+r(-24,17,48,8,3,q)),p('M-14-22H14L20 24H-20Z','#ffe07a')+p('M0-10L-9 8H9Z','#fff')+l('M0-4V2',2.6)+c(0,5.500,1.2,I,0)]]});

/* ---------- inside the plane ---------- */
const pwin=(q,f='#bdeaff')=>r(-21,-29,42,58,19,f)+q+r(-21,-29,42,58,19,'none');
const seatP=(f,h)=>p('M-34 60V-14Q-34-34 0-34Q34-34 34-14V60Z',f)+r(-20,-30,40,16,7,h);
PICS.push({id:'cabin',name:'the plane cabin',bg:()=>r(0,0,360,320,0,'#f5efff',0)+r(-4,-4,368,54,0,'#e2d6f7')+l('M0 58H360',3,'#d2c4ee')+r(-4,264,368,60,0,'#8f9bd8')+rep(12,i=>c(i*34+4,292+(i%2)*12,4,'#a9b4e6',0)),
 things:[
 ['the bag on the rack',72,30,30,...['#ff7bab','#58c48a'].map(q=>l('M-10-12Q0-26 10-12',3.6)+r(-30,-12,60,28,9,q)+l('M-30 0H30',2.4)),''],
 ['the seat belt sign',180,26,[26,18],...['#ffe07a','#6e6480'].map(q=>r(-26,-16,52,32,6,'#4a4168')+c(0,-6,4.500,q,0)+l('M-6 10V2H6V10M-10 6H10',3,q))],
 ['the hat on the rack',286,32,28,...['#ff5c96','#58b8e8'].map(q=>p('M-30 10Q0-4 30 10Q0 20-30 10Z','#ffe07a')+p('M-16 6Q-15-16 0-16Q15-16 16 6Q0 0-16 6Z','#ffe07a')+l('M-15 3Q0-3 15 3',4,q)),g(0,2,gift('#8fd8f5','#ff5c96'),.8)],
 ['the first window',46,108,30,pwin(g(0,4,cloudS(.5))),pwin(g(0,0,sun(0),.5)),pwin(g(0,0,moon(0),.8),'#5b5490')],
 ['the second window',122,108,30,pwin('<path d="M-20 10Q0 0 20 10V14Q18 28 0 28Q-18 28-20 14Z" fill="#a9e0a4"/>'),pwin(g(0,2,balloon('#ff5c5c'),.8)),pwin(r(-19,-27,38,34,16,'#fff',0)+l('M-20 7H20',2.4))],
 ['the third window',238,108,30,pwin(g(0,0,star(10,'#ffe07a')),'#5b5490'),pwin(g(0,0,cloudS(.5))),pwin(g(0,0,butter('#ff9cc4'),.6))],
 ['the fourth window',314,108,30,pwin(g(0,2,plane('#ff9a5c'),.32)),pwin(''),pwin(g(0,0,sun(1),.5))],
 ['the cabin crew kitty\'s face',180,124,29,...[0,1].map(q=>g(0,0,body('#8f7bf0'),.92)+g(0,0,head('#fff',q),.95))],
 ['the crew hat',180,88,16,...['#8f7bf0','#ff5c96'].map(q=>p('M-20 8L-14-10H16L20 8Z',q)+c(10,-1,4,'#ffe07a')),g(0,4,bow('#ff5c96'))],
 ['the crew scarf',180,168,17,...['#ff5c96','#58c48a'].map(q=>p('M-18-8Q0 4 18-8L14 4Q0 12-14 4Z',q)+p('M-2 6L-12 22H4L4 6Z',q)),bow('#ffd45e')],
 ['the left seat',58,229,[36,46],...['#ff9cc4','#9be0a8'].map(q=>g(0,-13,seatP(q,'#fff')))],
 ['the sleepy kitty\'s mask',58,186,27,...['#4a78d6','#ff5c96'].map(q=>g(0,8,head('#c98a5a',0),.8)+r(-28,-1,56,18,9,q)+l('M-19 7Q-14 12-9 7M9 7Q14 12 19 7',2.4,'#fff')),g(0,8,head('#c98a5a',0),.8)],
 ['the right seat',302,229,[36,46],...['#7cc6f2','#ffd45e'].map(q=>g(0,-13,seatP(q,'#fff')))],
 ['the seat screen',302,196,[25,17],...[fish('#ff9a5c'),g(0,0,heart('#ff5c96'),.9),''].map(q=>r(-24,-16,48,32,5,'#4a4168')+r(-19,-11,38,22,2,q?'#c9efff':'#6e6480',0)+g(0,0,q,.8))],
 ['the food cart',180,250,34,...[['#ff7a6b',1],['#58b8e8',1],['#ff7a6b',0]].map(q=>(q[1]?g(-14,-26,cup('#fff',0),.7)+g(14,-28,bottle('#8fd6a0'),.62):'')+r(-32,-16,64,48,6,q[0])+l('M-32 0H32',2.4)+r(-10,8,20,9,3,'#fff')+c(-20,37,5,'#fff')+c(20,37,5,'#fff'))],
 ['the paper plane',104,286,24,...['#fff','#ffe07a'].map(q=>p('M-24-4L24-16L6 16L-2 4Z',q)+l('M24-16L-2 4L-4 16L6 10',2)),''],
 ['the blanket',300,288,27,...['#ff9cc4','#ffd45e'].map(q=>r(-28,-6,56,24,8,q)+r(-28,-18,56,16,8,q)+g(0,7,star(6,'#fff')))]]});

/* ---------- the control tower room ---------- */
const console_=(a,k)=>p('M-46-14H46L54 26H-54Z','#b18cf5')+[-34,-17,0,17,34].map((x,i)=>c(x,-3,5.500,k?a[(i+1)%a.length]:a[i%a.length])).join('')+l('M-34 14H-10M10 14H34',5,'#fff');
PICS.push({id:'control',name:'the control room',bg:()=>r(0,0,360,320,0,'#e4dcff',0)+p('M-4 26H364V130H-4Z','#bfe9ff')+'<path d="M0 104H360V129H0Z" fill="#b8e2a8"/><path d="M0 112H360V122H0Z" fill="#8c88a8"/>'+l('M8 117H40M64 117H96M120 117H152M176 117H208M232 117H264M288 117H320',2.6,'#fff')+l('M90 26V130M270 26V130',6,'#fff')+l('M0 26H360M0 130H360')+r(-4,206,368,120,0,'#c9bcf0')+rep(4,i=>r(i*92+4,222,84,90,8,'#bdaee9',0)),
 things:[
 ['the plane on the runway',46,100,30,plane_s('#ff7bab'),plane_s('#ffb02e'),''],
 ['the plane in the sky',178,56,28,rot(-14,g(0,0,plane('#8f7bf0'),.52)),rot(14,flip(g(0,0,plane('#8f7bf0'),.52))),g(0,0,balloon('#ff5c5c'),.9)],
 ['the cloud',312,60,30,cloudS(.85),'',g(0,0,sun(0),.7)],
 ['the wind sock',240,88,25,...['#ff7a3c','#58b8e8'].map(q=>l('M-16 30V-18',3.4)+p('M-16-16L20-9V3L-16 6Z',q)+`<path d="M-7-14L2-12.500V4.500L-7 5.500Z" fill="#fff"/>`),l('M-16 30V-18',3.4)+p('M-18-16L-4 24L-14 28L-26 6Z','#ff7a3c')],
 ['the radar',56,170,28,radar(0),radar(1),radar(2)],
 ['the controller kitty\'s face',180,164,30,...[0,1].map(q=>g(0,0,body('#7cc6f2'),.9)+head('#ffc98f',q))],
 ['the headset',180,122,[32,14],...['#ff5c96','#58c48a'].map(q=>g(0,42,phones(q))),''],
 ['the big screen',306,174,34,...[plane('#ff7bab'),g(0,0,sun(0),.9),g(0,-2,arrow(-90,'#8ff0c8'),1.6)].map(q=>scr(g(0,-1,q,.5)))],
 ['the red phone',118,196,24,g(0,0,phoneO('#ff5c5c'),.86),g(0,0,phoneO('#ffd45e'),.86),''],
 ['the coffee',242,196,22,cup('#fff',1),cup('#ff9cc4',1),cup('#fff',0)],
 ['the desk buttons',180,240,[52,26],console_(['#ff5c5c','#ffe07a','#58c48a']),console_(['#58b8e8','#fff','#58b8e8']),console_(['#ff5c5c','#ff5c5c','#ff5c5c'])],
 ['the clipboard',62,256,27,...[3,1].map(n=>r(-20,-24,40,52,4,'#c98a5a')+r(-15,-17,30,40,2,'#fff')+r(-8,-28,16,9,3,'#cfd6e6')+rep(3,i=>i<n?l(`M-10 ${-6+i*10}L-7 ${-3+i*10}L-2 ${-10+i*10}`,2.6,'#1fae6b')+l(`M3 ${-6+i*10}H11`,2):l(`M-10 ${-6+i*10}H11`,2)))],
 ['the model plane',300,250,30,...['#ff9a5c','#58c48a'].map(q=>l('M0 8V24',4)+e(0,27,18,5,'#c98a5a')+g(0,0,plane(q),.55))],
 ['the walkie-talkie',112,284,25,...['#ffc23a','#4a90e2'].map(q=>l('M-7-18V-32',4)+r(-13,-18,26,44,5,q)+r(-8,-12,16,11,2,'#8ff0c8')+[-5,5].map(x=>c(x,8,2.6,'#fff')+c(x,16,2.6,'#fff')).join('')),''],
 ['the fish biscuits',240,290,24,...[3,1].map(n=>e(0,8,28,9,'#fff')+rep(n,i=>g(-12+i*12,i%2?-4:3,fish('#e0a050'),.7)))]]});
function plane_s(f){return g(0,0,plane(f),.56);}

/* ---------- the runway at night ---------- */
const truck=(f)=>r(-30,-12,38,28,4,f)+p('M8-4H22L30 6V16H8Z',f)+r(13,0,9,8,1,'#c9efff')+c(-18,18,7,'#fff')+c(18,18,7,'#fff');
const stairs=f=>p('M-24 24L14-22H26V24Z',f)+l('M-14 12H26M-5 1H26M5-10H26',2,'#fff')+l('M-26 14L10-32H26',3);
PICS.push({id:'runway',name:'the runway',bg:()=>r(0,0,360,320,0,'#6a5fae',0)+r(0,0,360,60,0,'#574c98',0)+[[24,20],[70,48],[120,16],[212,34],[262,14],[340,52],[156,70],[300,86],[20,84]].map(q=>c(q[0],q[1],1.8,'#fff6c9',0)).join('')+'<path d="M0 150Q90 138 180 148T360 144V200H0Z" fill="#5a8f86"/>'+p('M-4 320L110 172H250L364 320V324H-4Z','#6e6890')+l('M180 184V204M180 220V246M180 264V300',7,'#fff')+'<path d="M0 172H110L0 312ZM360 172H250L360 312Z" fill="#6fa894"/>',
 things:[
 ['the moon',46,44,26,moon(1),moon(0),star(20,'#fff2b8')],
 ['the shooting star',116,52,26,...[0,1].map(k=>(k?flip:q=>q)(l('M-22-10L4 2M-20 2L0 8',3,'#ffe07a')+g(10,6,star(12,'#ffe07a')))),''],
 ['the landing plane',196,96,[52,28],rot(-8,plane('#ff7bab')),rot(-8,plane('#58c48a')),flip(rot(-8,plane('#ff7bab')))],
 ['the control tower',314,106,30,g(0,12,ctower('#ffe07a')),g(0,12,ctower('#8ff0c8')),g(0,12,ctower('#ff9cc4'))],
 ['the hangar',62,136,34,...['#ff9a6b','#7cc6f2'].map(q=>p('M-34 26V-2Q-34-24 0-24Q34-24 34-2V26Z',q)+r(-20,-2,40,28,2,'#ffe9c9')+l('M0-2V26',2)),p('M-34 26V-2Q-34-24 0-24Q34-24 34-2V26Z','#ff9a6b')+r(-20,-2,40,28,2,'#4a4168')+g(0,14,plane('#fff'),.32)],
 ['the left runway lights',96,226,[34,38],...['#ffe07a','#ff7bab'].map(q=>[[24,-30],[4,-6],[-18,22]].map((z,i)=>c(z[0],z[1],5.500+i*1.2,q)).join(''))],
 ['the right runway lights',264,226,[34,38],...['#ffe07a','#8ff0c8'].map(q=>[[-24,-30],[-4,-6],[18,22]].map((z,i)=>c(z[0],z[1],5.500+i*1.2,q)).join(''))],
 ['the marshal kitty\'s face',180,204,28,...[0,1].map(q=>g(0,0,body('#ffd45e')+l('M-10 26V68M10 26V68',5,'#ff7a3c'),.92)+g(0,0,head('#ffd9a0',q),.9))],
 ['the marshal\'s ear muffs',180,166,16,...['#ff5c5c','#58c48a'].map(q=>p('M-18 8Q-18-12 0-12Q18-12 18 8Z',q)+l('M-22 8H22',4,'#fff')),''],
 ['the light sticks',180,252,[44,17],...['#ff7a3c','#58f0b0'].map(q=>[-1,1].map(k=>g(k*32,0,rot(k*24,r(-5,-20,10,26,5,q)+r(-4,4,8,12,2,'#6e3b55')))).join('')),g(32,0,rot(24,r(-5,-20,10,26,5,'#ff7a3c')+r(-4,4,8,12,2,'#6e3b55')))],
 ['the fuel truck',46,276,34,truck('#ff5c5c'),truck('#58b8e8'),flip(truck('#ff5c5c'))],
 ['the plane stairs',322,212,28,stairs('#cfd6e6'),stairs('#ffb02e'),''],
 ['the baggage cart',308,278,34,...[['#ff7bab','#ffd45e'],['#58c48a','#8f7bf0']].map(q=>r(-24,-18,24,20,4,q[0])+r(2,-12,22,14,3,q[1])+r(-32,2,64,9,3,'#8a93ad')+c(-20,16,6.500,'#fff')+c(20,16,6.500,'#fff')),r(-32,2,64,9,3,'#8a93ad')+c(-20,16,6.500,'#fff')+c(20,16,6.500,'#fff')],
 ['the cone',122,290,24,...['#ff9a3c','#ff5c96'].map(q=>p('M-6-20H6L14 14H-14Z',q)+`<path d="M-9-5H9L11 4H-11Z" fill="#fff"/>`+r(-20,13,40,8,3,q)),''],
 ['the bird on the runway',232,292,22,duck('#fff'),flip(duck('#fff')),'']]});
/* ---------- Poppiloo: the tea house, the pirate ship and the place itself ---------- */
const koiF=(a,b,d=1)=>g(0,0,p('M-20 0Q-14-11 0-10Q12-9 18-2L30-10Q28 0 30 10L18 3Q10 10-2 10Q-14 10-20 0Z',a)+p('M-3-10Q5-9 9-6Q6 1 0 0Q-6-4-3-10Z',b,' stroke="none"')+p('M8 3Q14 1 17 2Q13 7 9 7Z',b,' stroke="none"')+c(-13,-1.5,2,I,0)+p('M-2 10Q0 17 7 15Q5 10 3 9.5Z',a));
const lampR=f=>l('M0-32V-20')+c(0,0,20,f)+l('M-13-15Q-19 0-13 15M13-15Q19 0 13 15M0-20V20',1.6)+r(-9,-23,18,6,2,'#c98f68')+r(-9,17,18,6,2,'#c98f68')+l('M0 23V31',3,'#ff5c96');
const seg=(R,y,f,d='',a=4)=>{const x=Math.sqrt(R*R-y*y).toFixed(1);return p(`M-${x} ${y}Q${-x*.75} ${y-2*a} ${-x*.5} ${y}T0 ${y}T${x*.5} ${y}T${x} ${y}A${R} ${R} 0 0 1-${x} ${y}Z`,f)+d};
const winR=q=>c(0,0,38,'#c9efff')+q+`<circle cx="0" cy="0" r="38" fill="none" stroke="#c98f68" stroke-width="7"/>`+c(0,0,41.5,'none')+c(0,0,34.5,'none');
const scroll=q=>r(-22,-34,44,66,1,'#fffaf0')+q+r(-28,-39,56,8,4,'#c98f68')+r(-28,29,56,8,4,'#c98f68');
const pillow=f=>p('M-34 0Q-38-12-26-12Q0-17 26-12Q38-12 34 0Q38 13 26 12Q0 17-26 12Q-38 13-34 0Z',f)+c(0,-1,4,'#fff');
const bonsai=f=>p('M-2 6Q-14-4-2-14Q8-22 0-30H7Q16-20 6-10Q-2-2 7 6Z','#a8713f')+e(-15,-14,15,9,f)+e(14,-20,14,9,f)+e(0,-33,18,10,f)+p('M-20 6H20L15 20H-15Z','#8fb8e8');
const mochi=n=>e(0,11,30,7,'#fff')+['#ffb3cf','#c6efb2','#fff6e0'].slice(0,n).map((f,i)=>p(`M${i*17-27} 8Q${i*17-28}-8 ${i*17-17}-8Q${i*17-6}-8 ${i*17-7} 8Z`,f)).join('');
const teaTin=f=>r(-13,-15,26,32,4,f)+r(-15,-20,30,8,3,'#fff6e0')+c(0,3,7,'#fff')+g(0,2,paw(f),.5);
const whisk=()=>p('M-5-26H5V-6H-5Z','#e8c078')+p('M-5-6L-11 18Q0 24 11 18L5-6Z','#f3d9a0')+l('M-4 0L-6 18M0 0V20M4 0L6 18',1.6);
PICS.push({id:'teahouse',name:'the tea house',bg:()=>r(0,0,360,320,0,'#fff6ea',0)+rep(6,i=>r(i*62+2,6,56,150,3,i%2?'#fffaf2':'#ffeef3',0)+l(`M${i*62} 0V164`,4,'#d9a27a'))+l('M0 58H360M0 112H360',2.4,'#e4b994')+r(-4,160,368,58,0,'#e3b48e')+rep(7,i=>r(i*54+4,168,46,42,7,'#edc6a4',0))+r(-4,214,368,112,0,'#dbe3a6')+rep(9,i=>l(`M0 ${226+i*12}H360`,1.2,'#c3cc85'))+r(-4,244,368,8,0,'#f59ab8',0)+r(-4,214,368,7,0,'#c98f68'),
 things:[
 ['the left lantern',34,50,28,lampR('#ff8fb3'),lampR('#ffd45e'),lampR('#a5dcf5')],
 ['the right lantern',326,50,28,lampR('#ff8fb3'),lampR('#b7e8b0'),''],
 ['the round window',178,68,40,...[g(14,-12,sun(0),.42)+seg(36,8,'#8fd8a0','',7),g(-8,-12,moon(0),.8)+seg(36,8,'#8fd8a0','',7),seg(36,8,'#8fdcf3')+g(-2,4,sail('#ff9cc4','#ffd45e'),.75)].map(winR)],
 ['the koi scroll',90,78,[28,40],...[[koiF('#ff8a5c','#fff'),70],[koiF('#fff','#ff6f6f'),70],[koiF('#ff8a5c','#fff'),-70]].map(q=>scroll(g(0,-2,rot(q[1],q[0]),.88)))],
 ['the fan on the wall',268,84,30,...['#ff9cc4','#8fd0f5'].map(q=>p('M0 24L-30-8Q0-34 30-8Z',q)+l('M0 24L-16-18M0 24V-22M0 24L16-18',2,'#fff')+c(0,23,4,'#ffd45e'))],
 ['the little tree',38,166,34,bonsai('#74cc84'),bonsai('#ffb3cf'),bonsai('#ffb45c')],
 ['the tea tins',104,190,[34,20],...[['#ff9cc4','#8fd0f5'],['#ff9cc4','#b7a0f5'],['#8fd0f5','#ff9cc4']].map(q=>g(-17,0,teaTin(q[0]))+g(17,0,teaTin(q[1])))],
 ['the tea kitty\'s face',192,176,30,...[0,1].map(q=>g(0,2,body('#8fd0b0'),.8)+g(0,0,head('#ffe2b8',q),.86))],
 ['the kitty\'s flower',216,146,12,g(0,0,bloom('#ff5c96'),.8),g(0,0,bloom('#8f7bf0'),.8),''],
 ['the koi bowl',300,186,34,...[koiF('#ff8a5c','#fff'),koiF('#ffd45e','#fff'),''].map(q=>p('M-22-24H22Q40 0 24 24H-24Q-40 0-22-24Z','#c9f3fd')+(q?g(-2,4,q,.8):'')+l('M-22-12Q-10-17 0-12T22-12',2.4,'#fff')+e(0,-24,22,5,'#eafaff'))],
 ['the teapot',116,250,34,pot('#ff8fb3'),pot('#7cc6f2'),flip(pot('#ff8fb3'))],
 ['the tea cup',182,256,24,cup('#ffd45e',1),cup('#ffd45e',0),cup('#a8e0b0',1)],
 ['the mochi plate',248,256,32,mochi(3),mochi(2)],
 ['the tea whisk',44,254,24,whisk(),''],
 ['the pink pillow',86,298,[38,16],pillow('#ff9cc4'),pillow('#ffd45e'),pillow('#b7a0f5')],
 ['the blue pillow',276,298,[38,16],pillow('#8fd0f5'),pillow('#a8e0b0'),'']]});
const port=q=>c(0,0,30,'#c9efff')+q+`<circle cx="0" cy="0" r="30" fill="none" stroke="#ffd45e" stroke-width="7"/>`+c(0,0,33.5,'none')+c(0,0,26.5,'none')+rep(6,i=>c(Math.sin(i*1.047)*30,Math.cos(i*1.047)*30,1.6,I,0));
const wav=(y=10)=>seg(29,y,'#7cc6f2');
const swheel=f=>rep(4,i=>rot(i*45,l('M-37 0H37',7.4)+l('M-37 0H37',3.4,f)))+`<circle cx="0" cy="0" r="25" fill="none" stroke="${I}" stroke-width="11"/><circle cx="0" cy="0" r="25" fill="none" stroke="${f}" stroke-width="6.400"/>`+c(0,0,9,'#ffd45e');
const pflag=(f,m)=>l('M-34-32V38',4.4,'#c98a5a')+p('M-32-30Q-14-38 4-30T40-30V14Q22 6 4 14T-32 14Z',f)+g(4,-8,m,.52);
const barrelP=f=>p('M-20-26H20Q30 0 20 28H-20Q-30 0-20-26Z','#c98a5a')+p('M-23-16H23Q26-10 26-6H-26Q-26-10-23-16ZM-26 8H26Q25 14 23 18H-23Q-25 14-26 8Z',f)+e(0,-26,20,5,'#e8b98a');
const cannonP=f=>p('M-24 14L20-6L28 12L-14 26Z','#c98a5a')+rot(-18,r(-26,-18,54,22,9,f)+r(24,-21,9,28,3,f)+c(-28,-7,6,f))+c(-10,24,11,'#e8b98a')+c(-10,24,3,I,0)+c(18,24,9,'#e8b98a')+c(18,24,2.6,I,0);
const tmap=(x,y)=>p('M-40-24Q-28-18-14-24T14-24T40-24V22Q28 28 14 22T-14 22T-40 22Z','#ffeec4')+p('M-30 6Q-26-14-10-10Q2-20 14-8Q30-8 26 8Q14 18-2 12Q-20 18-30 6Z','#b7e8b0')+l('M-22 0Q-10-8-2 2T18 2',2.4)+l(`M${x-5} ${y-5}L${x+5} ${y+5}M${x+5} ${y-5}L${x-5} ${y+5}`,3.6,'#ff4d6d');
const compass=a=>c(0,0,19,'#ffd45e')+c(0,0,14,'#fff')+rot(a,p('M0-12L4 0H-4Z','#ff5c5c')+p('M0 12L4 0H-4Z','#8fd0f5'));
const phat=(f,q)=>p('M-46 4Q-44-12-27-12Q-20-33 0-33Q20-33 27-12Q44-12 46 4Q24-5 0-5Q-24-5-46 4Z',f)+l('M-41-4Q-22-12 0-12Q22-12 41-4',2.6,'#ffd45e')+g(0,-21,q,.9);
PICS.push({id:'pirate',name:'the pirate ship',bg:()=>r(0,0,360,320,0,'#e2b48c',0)+rep(6,i=>l(`M0 ${i*34+20}H360`,2,'#c99569'))+rep(12,i=>l(`M${(i*67+20)%350} ${Math.floor(i/2)*34-14+(i%2?0:0)}v34`,2,'#c99569'))+r(-4,0,368,14,0,'#b8764a')+r(-4,204,368,120,0,'#c98f63')+rep(5,i=>l(`M0 ${226+i*22}H360`,2,'#a8714a'))+r(-4,198,368,10,3,'#a8683f')+r(116,0,14,204,2,'#b8764a')+r(242,0,14,204,2,'#b8764a'),
 things:[
 ['the left porthole',56,62,34,...[wav()+g(2,2,sail('#ff9cc4','#ffd45e'),.6),g(0,2,whale('#7f9df0'),.58)+wav(12),g(0,-7,sun(0),.42)+wav()].map(port)],
 ['the right porthole',306,62,34,...[wav(4),g(0,8,p('M-20 4Q0-12 20 4Z','#f3d9a0'))+g(2,-1,palm(0),.24)+wav(10),c(0,0,29,'#4a4a8a',0)+g(0,-6,moon(0),.75)+wav(14)].map(port)],
 ['the kitty flag',186,58,[42,40],...[['#5a4a78',head('#fff',1)],['#ff6f8f',head('#fff',1)],['#5a4a78',g(0,2,fish('#fff'),2.2)]].map(q=>pflag(q[0],q[1]))],
 ['the ship\'s wheel',62,152,40,swheel('#c98a5a'),swheel('#ff9cc4'),swheel('#8fd0b0')],
 ['the captain\'s face',184,176,30,...[0,1].map(q=>g(0,0,body('#7f8fe0')+l('M0 26V68',2.4)+c(0,38,3,'#ffd45e')+c(0,54,3,'#ffd45e'),.86)+g(0,0,head('#c9c2dc',q),.9))],
 ['the captain\'s hat',184,146,[44,22],phat('#5a4a78',heart('#fff')),phat('#e0455f',heart('#fff')),phat('#5a4a78',star(7,'#ffd45e'))],
 ['the parrot',250,170,30,parrot('#ff6f6f','#ffd45e'),parrot('#58c48a','#ffd45e'),''],
 ['the treasure map',312,150,[42,28],tmap(18,2),tmap(-20,0),tmap(4,-8)],
 ['the lantern',102,40,22,g(0,4,lantern('#ffe07a'),.62),g(0,4,lantern('#8ff0c8'),.62)],
 ['the barrel',42,262,34,barrelP('#8f97b8'),barrelP('#ff9cc4'),''],
 ['the treasure chest',118,268,32,g(0,4,chest(1),1.2),g(0,4,chest(0),1.2)],
 ['the coins',182,296,[26,14],...[5,3].map(n=>rep(n,i=>e(-18+i*9,4-(i%2)*7,8,5,'#ffd45e')))],
 ['the cannon',250,262,38,cannonP('#7a7698'),cannonP('#ff9cc4'),flip(cannonP('#7a7698'))],
 ['the anchor',326,250,28,g(0,2,anchor('#8f97b8'),1.1),g(0,2,anchor('#ffd45e'),1.1),''],
 ['the compass',312,300,18,g(0,-1,compass(30),.8),g(0,-1,compass(150),.8),g(0,-1,compass(-70),.8)]]});
const wheelF=(a,b)=>p('M-6 0L-26 62H-16L0 14L16 62H26L6 0Z','#fff')+`<circle cx="0" cy="0" r="44" fill="none" stroke="${I}" stroke-width="8"/><circle cx="0" cy="0" r="44" fill="none" stroke="${a}" stroke-width="4"/>`+rep(4,i=>rot(i*45,l('M-44 0H44',2,I)))+rep(8,i=>{const q=i*.785,x=Math.sin(q)*44,y=-Math.cos(q)*44;return g(x,y,p('M-7-6L-6-11L-2-7H2L6-11L7-6V4Q0 9-7 4Z',i%2?a:b),1)})+c(0,0,8,'#ffd45e');
const archP=f=>p('M-52 40V-4Q-50-44 0-46Q50-44 52-4V40H38V0Q36-28 0-30Q-36-28-38 0V40Z',f)+p('M-34-34L-36-54L-18-43ZM34-34L36-54L18-43Z',f)+t(0,-33,'POPPILOO',11);
const fallsP=(f,w)=>p('M-34 46V-24Q-30-44-8-40Q10-50 26-36Q38-30 36 46Z',f)+p(`M${-w} 46V-36Q0-42 ${w} -36V46Z`,'#bdeaff')+l(`M${-w/2} -26V38M${w/2} -20V34`,2.6,'#fff')+e(0,46,w+12,7,'#fff');
const shoot=k=>rot(k,p('M4-4L-44-1L4 5Z','#fff6c9',' stroke="none"')+g(8,0,star(13,'#ffe07a')));
const tulip=f=>rep(3,i=>g(-16+i*16,i%2?-4:0,l('M0 18V0',3,'#4fae63')+p('M-7 2V-12L-3-6L0-13L3-6L7-12V2Q0 8-7 2Z',f)));
PICS.push({id:'poppiloo',name:'Poppiloo',bg:()=>`<rect width="360" height="320" fill="#bfe6ff"/>`+e(70,196,120,66,'#a8e0b0',0)+e(292,200,130,74,'#9bd8a6',0)+r(-4,176,368,150,0,'#b7e8b0')+`<path d="M-4 236Q90 212 180 236T364 232V288Q270 306 180 286T-4 290Z" fill="#8fdcf3" ${O}/>`+l('M30 262Q42 256 54 262M300 256Q312 250 324 256M150 278Q162 272 174 278',2.4,'#fff'),
 things:[
 ['the shooting star',64,34,[34,18],shoot(20),shoot(160),''],
 ['the cloud',176,28,[38,20],g(0,0,cloud(),.8),''],
 ['the big wheel',278,92,52,wheelF('#ff9cc4','#8fd0f5'),wheelF('#b7a0f5','#ffd45e'),wheelF('#8fd0b0','#ff9cc4')],
 ['the waterfall',46,128,40,fallsP('#c9b8d8',14),fallsP('#c9b8d8',7),fallsP('#ffc9a0',14)],
 ['the welcome arch',156,130,[56,52],archP('#ff7bab'),archP('#7f9df0'),archP('#ffa94d')],
 ['the kitty\'s face',156,152,24,...[0,1].map(q=>g(0,0,body('#ffd45e'),.6)+g(0,-2,head('#fff',q),.66))],
 ['the balloon',208,152,22,g(0,-4,balloon('#ff5c5c'),.8),g(0,-4,balloon('#58c48a'),.8),g(0,-4,balloon('#ff5c5c',1),.8)],
 ['the tree',338,164,28,g(0,0,tree('#ff9cc4'),.9),g(0,0,tree('#74cc84'),.9),''],
 ['the tulips',70,206,[28,20],tulip('#ff5c96'),tulip('#ffd45e'),tulip('#b18cf5')],
 ['the bench',250,206,[28,16],...['#c98a5a','#ff9cc4'].map(q=>r(-24,-14,48,8,3,q)+r(-26,-2,52,8,3,q)+l('M-18 6V14M18 6V14',4)),''],
 ['the orange koi',72,264,[28,16],koiF('#ff8a5c','#fff'),koiF('#ffd45e','#ff8a5c'),flip(koiF('#ff8a5c','#fff'))],
 ['the white koi',220,264,[28,16],koiF('#fff','#ff6f6f'),koiF('#fff','#5a5470'),''],
 ['the lily pad',148,256,24,lily('#ff9cc4'),lily('')],
 ['the little boat',310,266,30,g(0,0,sail('#ff9cc4','#ffd45e'),.9),g(0,0,sail('#8fd0f5','#fff'),.9),''],
 ['the duck',270,302,22,g(0,0,duck(),.9),flip(g(0,0,duck(),.9)),g(0,0,duck('#fff'),.9)],
 ['the bush',40,304,30,g(0,0,bush(),.8),g(0,0,bush()+c(-14,-6,4,'#ff5c96')+c(6,-8,4,'#ff5c96')+c(20,2,4,'#ff5c96'),.8)]]});
export const picById=id=>PICS.find(q=>q.id===id);
