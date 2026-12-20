/* Original coastal print. Rebuild with node tools/coast.cjs. */
const fs=require('node:fs');
let n=1109;
const r=()=>((n=n*16807%2147483647)/2147483647), i=m=>Math.floor(r()*m);
const v=[];
const add=x=>v.push(x);
const path=(d,c,o=1)=>add(`<path d="${d}" fill="${c}" opacity="${o}"/>`);
const line=(d,c,w=1,o=1)=>add(`<path d="${d}" stroke="${c}" fill="none" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`);
const pine=(x,y,h,c)=>add(`<use href="#tree" x="0" y="0" transform="translate(${x} ${y}) scale(${(h/100).toFixed(2)})" fill="${c}"/>`);
function ridge(points,c,rand,base=665){
  let d=`M${points[0].join(' ')}`;
  for(let k=1;k<points.length;k++){
    const [x,y]=points[k-1],[a,b]=points[k];
    for(let j=x+7;j<a;j+=7) d+=`L${j} ${Math.round(y+(b-y)*(j-x)/(a-x)+(r()-.5)*rand)}`;
    d+=`L${a} ${b}`;
  }path(d+`V${base}H${points[0][0]}Z`,c);
}
add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1060 665" width="1060" height="665">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#f8f6ed"/><stop offset=".37" stop-color="#f9f2dc"/><stop offset=".66" stop-color="#ffdeb4"/><stop offset="1" stop-color="#fff5df"/></linearGradient>
<linearGradient id="water" x2=".16" y2="1"><stop stop-color="#8ec2af"/><stop offset=".2" stop-color="#559f99"/><stop offset=".57" stop-color="#117270"/><stop offset="1" stop-color="#0c4c51"/></linearGradient>
<linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffb365"/><stop offset=".92" stop-color="#f57a4a"/></linearGradient>
<linearGradient id="fade"><stop stop-color="#f8f6ed"/><stop offset=".11" stop-color="#f8f6ed" stop-opacity=".95"/><stop offset=".29" stop-color="#f8f6ed" stop-opacity=".33"/><stop offset=".49" stop-color="#f8f6ed" stop-opacity="0"/></linearGradient>
<path id="tree" d="M-1 0L-1-12 -22-8 -14-16 -23-14 -14-22 -18-23 -7-30 -17-27 -12-32 -19-31 -8-42 -14-40 -7-50 -13-47 -8-53 -13-52 -5-62 -10-60 -5-69 -8-66 -5-77 -7-75 0-100 6-77 4-78 9-67 4-68 11-58 5-59 13-49 8-50 13-43 7-44 17-34 10-35 12-29 17-29 9-28 21-18 15-19 22-10 10-13 12-10 1-13 1 0Z"/>
<filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" stitchTiles="stitch"/></filter>
</defs>
<rect width="1060" height="665" fill="url(#sky)"/>
<circle cx="613" cy="275" r="159" fill="url(#sun)"/>`);
path('M405 180h91l-47 3h-81zm20 9h131l-78 2H337zm248 50h203l-34 4H675zm-5 8h152l-124 2zm-384 40h267l-92 3H302z','#fff7db',.74);
path('M57 285Q72 270 123 270Q161 237 211 251Q259 215 303 249Q339 234 358 258Q413 254 415 268L563 274L121 281zM750 207Q778 191 831 194Q882 141 930 187Q945 182 964 192Q1005 167 1063 182V214L802 215Z','#fffaf0',.87);
for(let k=0;k<23;k++){
 const x=110+i(967),y=254+i(129);
 path(`M${x} ${y}l${i(178)+30} -1 -26 2z`,'#fffae5',.59);
}
ridge([[0,331],[115,357],[185,348],[240,365],[308,326],[350,340],[405,320],[430,334],[469,330],[501,353],[554,365],[605,351],[712,389],[866,312],[1010,294],[1060,335]],'#c4c5a5',7,449);
ridge([[0,380],[91,350],[222,366],[310,346],[363,364],[417,352],[469,384],[522,373],[582,397],[646,386],[692,411],[762,356],[811,375],[923,288],[1030,251],[1060,249]],'#8daf9c',7,449);
ridge([[0,348],[158,355],[262,375],[314,371],[397,403],[483,392],[545,423],[610,416],[667,425],[812,412],[918,356],[1060,295]],'#61958a',6,449);
for(let k=0;k<75;k++){let x=i(300)+210;pine(x,408+Math.round(.1*(x-300)),10+i(20),'#50887f')}
ridge([[0,361],[224,381],[282,400],[410,415],[499,421],[545,441],[726,450],[944,392],[1060,373]],'#50887f',7,455);
path('M0 437H1060V665H0z','url(#water)');
path('M0 438H735L536 443H0zM250 448H576L390 451z','#fff7d2',.92);
for(let k=0;k<260;k++){
 const x=i(1016),y=438+i(229),w=8+i(54);
 path(`M${x} ${y}l${w} -1 ${i(42)} 1 -${i(w)+13} ${1+i(3)}z`,r()>.45?'#ffe9b9':'#00424a',(r()*.47+.08).toFixed(2))
}
for(let k=0;k<45;k++){
 const x=536+i(129),y=438+i(117);
 path(`M${x} ${y}l${i(52)} -2 14 2 -38 2z`,'#fff0c1',.78);
}
path('M280 468l167 5-33 3-135-3zM350 516l176-4-95 5zM85 573l218-9-67 8zM310 589l195-8-28 5-172 6z','#fff3c8',.8);
for(const [x,y,scale] of [[430,156,1.1],[381,185,.82],[480,192,.65],[832,84,.72],[874,58,1],[917,80,.51],[536,76,.46]]){
 add(`<path transform="translate(${x} ${y}) scale(${scale})" fill="#153f40" d="M-23-8Q-4-5 0 1Q7-11 24-11Q4-4 2 6L-1 7Q-5-3-23-8Z"/>`);
}
for(let k=0;k<82;k++){
 const x=810+i(264);
 pine(x,430-Math.round((x-816)*.36),55+i(92),'#2c6c60');
}
ridge([[760,432],[856,387],[934,380],[1059,310]],'#2c6c60',8,505);
for(let k=0;k<38;k++){
 const x=820+i(266);pine(x,464-Math.round((x-810)*.38),60+i(143),'#184f4b')
}
ridge([[795,449],[894,407],[980,376],[1059,362]],'#184f4b',11,510);
// Steel gallery, lantern, painted masonry and keeper's cottage.
add(`<g transform="translate(704 0)">
<path d="M-27 192L-51 402H51L27 192Z" fill="#fff1ce"/>
<path d="M-32 240L32 240 37 286H-38ZM-44 335H44L49 380H-49Z" fill="#d95633"/>
<path d="M8 192H27L51 402H11Z" fill="#6c4536" opacity=".27"/>
<path d="M18 192H27L51 402H34Z" fill="#3c4441" opacity=".48"/>
<path d="M-27 192H27L30 214-29 222Z" fill="#794a32" opacity=".38"/>
<path d="M-33 259l1-11H-29l-1 11zM-35 268l1-5H-30v5zM-43 354v-12h6v12z" fill="#ffa36b"/>
<path d="M-8 225l1-10h8v10zm-3 49l1-15h9v15zm-2 48v-15h9v15zm-1 43v-14h8v14zm-9 37v-19q9-12 18 0v19Z" fill="#113c40"/>
<path d="M-28 196h56l13-10v-6h-82v6z" fill="#113b3d"/>
<path d="M-36 186h58l-9 5h-43z" fill="#225854"/>
<path d="M-23 181v-42h46v42z" fill="#174546"/>
<path d="M-18 171v-28h36v28z" fill="#ffb345"/>
<circle cy="157" r="11" fill="#fff8bd"/>
<path d="M-10 174v-35m20 0v35m-47 6v-16h74v16m-66 0v-16m14 0v16m15 0v-16m15 0v16m14 0v-16M0 121V94" stroke="#103b3b" fill="none" stroke-width="2.6"/>
<path d="M-29 141l1-5q23-13 24-21h8q7 13 24 21l1 5z" fill="#113b3d"/>
<path d="M-24 135q15-9 22-19h4l6 19z" fill="#d95a35"/>
<circle cy="108" r="4" fill="#164040"/>
<path d="M-14 173H8l-5 4h-17z" fill="#45746a"/>
<path d="M36 356h119v55H36z" fill="#f3d9ae"/><path d="M81 352h74v59H81z" fill="#af9071"/>
<path d="M27 359l31-31h79l25 31z" fill="#913e2e"/>
<path d="M28 359l30-31h71l16 21H69z" fill="#d35a31"/>
<path d="M34 359l24-25 23 25z" fill="#fce8be"/>
<path d="M44 380v-13h12v13zm18 28v-36h11v36zm31-26v-14h11v14zm19 0v-14h11v14zm19 0v-14h11v14zm-19-51v-17h11v25z" fill="#234549"/>
<path d="M-113 385v-34m30 30v-37m27 39v-28m-62 7 36-9 28 11" fill="none" stroke-width="3" stroke="#174643"/>
</g>`);
ridge([[509,490],[574,453],[600,406],[618,390],[677,388],[726,393],[779,387],[827,400],[925,375],[1060,335]],'#ae8a55',12);
ridge([[441,575],[510,550],[529,497],[570,474],[588,424],[627,396],[673,398],[765,425],[794,412],[841,420],[942,381],[1060,365]],'#26514a',14);
path('M453 573l51-22 26-55 38-25 21-51 45-23 26 3-45 21-29 64-35 10-13 36zM567 528l61-86 24-13 11-27 41 13-22 12-3 29-20-10-12 32z','#c28b56');
path('M536 504l33-31 13-32 24-22 29-18-39 40-12 31zM660 407l-30 47-13 16 26-15 2-17zM692 415l-17 11-3 8-16 13 21-5 4-12z','#f8ca8c');
ridge([[223,665],[327,616],[409,603],[482,572],[562,548],[602,502],[650,486],[703,441],[755,456],[815,441],[877,449],[958,426],[1060,386]],'#123e40',15);
path('M323 625l107-24 80-50 26 2-36 32-19 3-15 19-33-2-29 20-84 16M521 582l76-73 26 1-37 25-13 21-19 3zM616 519l56-45 47-23-12 15-24 7-9 24-24 1z','#447362');
path('M416 607l52-24-9 9-16 2-8 9zM530 574l65-65-30 15zM644 502l37-29-12 21z','#e3a766');
for(let k=0;k<49;k++){
 const x=571+i(510);
 pine(x,674-Math.round((x-561)*.34),35+i(46+Math.max(0,x-719)*.45),'#0a3436')
}
ridge([[278,676],[447,646],[515,635],[641,598],[691,559],[766,571],[892,484],[983,463],[1060,418]],'#0a3436',10);
for(let k=0;k<68;k++){
 let x=740+i(319),y=528+i(136);
 line(`M${x} ${y}q-18 -9 -27 -36m1 19l21 8m-11-8l-1-15`,'#406450',2,.52)
}
path('M346 604l63-14-13 5-27 7zM282 627l15-14 22-2 6-6 14 5 10 8zm78-38 10-9 8-2 14 8zM420 570l28-10 13 5z','#154141');
add('<rect width="1060" height="665" filter="url(#paper)" opacity=".14" style="mix-blend-mode:multiply"/><rect width="1060" height="665" fill="url(#fade)"/></svg>');
fs.writeFileSync('website/lighthouse.svg',v.join('\n'));
