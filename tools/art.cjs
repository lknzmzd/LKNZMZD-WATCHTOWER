// Vector artwork and local interface icon set. Regeneration is optional.
const fs=require('node:fs'),sharp=require('sharp'),lucide=require('lucide');
const save=(name,data)=>fs.writeFileSync('extension/'+name,data);
const names='LayoutGrid History Settings Bell CircleHelp Plus RefreshCw Search ChevronDown SlidersHorizontal ArrowUpDown Building2 BriefcaseBusiness ShoppingBag Layers Megaphone Globe2 Ellipsis Pause Play Clock3 ArrowUpRight X ExternalLink Check CheckCheck CircleCheck CircleAlert CirclePause CircleDot Activity Eye Pencil Trash2 Download MousePointer2 MousePointerClick CircleDashed Radio ArrowRight ShieldCheck BellOff Monitor Smartphone ListFilter ScanLine FlaskConical RotateCcw FileText ArrowLeft TriangleAlert CalendarDays Inbox ChevronRight Timer Copy Server Cable HardDrive Zap CirclePlay ArrowDownToLine DownloadCloud Plug ZapOff Link2 MousePointerClick BookOpen Menu ArrowUpRight LockKeyhole CirclePlay Shield Wifi Clock UserRound Home MapPin Cloud Upload Compass BellRing MonitorCheck ChevronsRight Laptop MousePointer2 Store Newspaper ChevronLeft MousePointer MoveRight CheckCircle2'.split(' ');
const paths=Object.fromEntries(names.map(n=>[n,lucide[n].map(([tag,attr])=>'<'+tag+' '+Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')]));
save('icons.js',`/* Lucide icons, license in icons/Lucide-LICENSE.txt */
const glyphs=${JSON.stringify(paths,null,2)};
function icon(name,size=18,cls=''){return '<svg width="'+size+'" height="'+size+'" class="icon '+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[name]+'</svg>'}
`);
const logo=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
<rect width="64" height="64" rx="17" fill="#007965"/>
<path fill="#8affda" d="M7 15l15 5v5L7 29zm50 0l-15 5v5l15 4z"/>
<path fill="white" d="M23 18l9-8 9 8zM26 20h12v7H26zM21 29h22l-1 4H22zm5 6h12l4 15H22z"/>
<path d="M14 52q5-4 12-1t13 0q6-3 11 0" fill="none" stroke="white" stroke-linecap="round" stroke-width="4"/>
<path d="M31 38h2v5h-2z" fill="#007965"/></svg>`;
save('icons/mark.svg',logo);
for(const size of [16,32,48,128]) sharp(Buffer.from(logo),{density:288}).resize(size).png().toFile('extension/icons/'+size+'.png');
let seed=2513;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const int=n=>Math.floor(rand()*n);
const shape=(d,fill,o=1)=>'<path d="'+d+'" fill="'+fill+'" opacity="'+o+'"/>';
const gradient=(id,colors,props='x2="0" y2="1"')=>'<linearGradient id="'+id+'" '+props+'>'+colors.map(([offset,color,opacity=1])=>'<stop offset="'+offset+'" stop-color="'+color+'" stop-opacity="'+opacity+'"/>').join('')+'</linearGradient>';
let art=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 320" width="1280" height="320"><defs>
${gradient('sky',[[0,'#0c3544'],[.46,'#247b83'],[.76,'#7ac6b1'],[1,'#ffdea2']])}
${gradient('haze',[[0,'#082f35'],[.15,'#082f35',.96],[.38,'#082f35',.55],[.66,'#082f35',0]],'x2="1" y2="0"')}
${gradient('beam',[[0,'#ffe7a0',0],[.4,'#ffe7a0',.18],[1,'#fff8bd',.96]],'x2="1" y2="0"')}
${gradient('sea',[[0,'#297b7b'],[1,'#0b3c4b']])}
<radialGradient id="glow"><stop stop-color="#fffdd5"/><stop offset=".18" stop-color="#ffdf86" stop-opacity=".85"/><stop offset="1" stop-color="#ffd765" stop-opacity="0"/></radialGradient>
<radialGradient id="shore"><stop stop-color="#ffe4a0" stop-opacity=".95"/><stop offset="1" stop-color="#ffc783" stop-opacity="0"/></radialGradient>
<path id="pine" d="M0 0L-5 14 -2 12 -9 23 -4 21 -12 32 -6 30 -15 43 -7 41 -17 54 -9 51 -20 65 -1 61 -1 72 1 72 1 61 19 65 9 51 18 54 7 41 15 43 6 30 12 32 4 21 9 23 2 12 5 14Z"/>
</defs><rect width="1280" height="250" fill="url(#sky)"/>
<ellipse cx="929" cy="228" rx="560" ry="155" fill="url(#shore)"/>`;
for(let i=0;i<130;i++)art+='<circle fill="#e1fff6" cx="'+int(1280)+'" cy="'+int(166)+'" r="'+(.35+rand()*1.3).toFixed(2)+'" opacity="'+(.25+rand()*.72).toFixed(2)+'"/>';
for(const [x,y] of [[514,57],[1184,37],[755,124],[975,35],[369,107]])art+=shape('M'+x+' '+y+'l1 5 5 1-5 1-1 5-1-5-5-1 5-1z','#efffd6',.81);
for(let i=0;i<29;i++){
 let x=300+int(1030),y=105+int(95),w=30+int(174);
 art+=shape('M'+x+' '+y+'l'+w+' -3 -20 3 -77 3z','#fff2c6',.06+rand()*.1);
}
art+=`<circle cx="776" cy="64" r="36" fill="#c8ffe8" opacity=".04"/><circle cx="776" cy="64" r="28" fill="#c8ffe8" opacity=".08"/><circle cx="776" cy="64" r="21" fill="#ffefc2"/>
<path d="M841 106q8-2 12 4 1-6 10-9m-45 21q6-2 10 3 2-5 8-7m32 4q6-2 10 3 1-5 8-7" stroke="#154755" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
function ridge(points,fill,jitter=4,base=260){
 let d='M'+points[0].join(' ');
 for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[a,b]=points[i];
   for(let j=x+5;j<a;j+=5)d+=' L'+j+' '+Math.round(y+(b-y)*(j-x)/(a-x)+(rand()-.5)*jitter);
   d+=' L'+a+' '+b;
 }
 art+=shape(d+'V'+base+'H'+points[0][0]+'Z',fill);
}
ridge([[0,119],[356,140],[437,168],[488,126],[540,152],[599,133],[660,180],[715,149],[748,174],[796,158],[840,200],[895,178],[955,207],[1101,182],[1202,150],[1280,190]],'#508e89',8);
ridge([[0,172],[344,151],[429,196],[554,156],[620,199],[694,174],[751,206],[809,185],[867,218],[918,208],[972,226],[1100,187],[1245,165],[1280,206]],'#2a7376',6);
ridge([[0,140],[278,110],[461,183],[548,171],[718,212],[767,205],[820,225],[918,236],[999,230],[1280,163]],'#185968',6);
art+='<rect y="234" width="1280" height="86" fill="url(#sea)"/><ellipse cx="890" cy="234" rx="178" ry="48" fill="url(#shore)" opacity=".55"/>';
for(let i=0;i<320;i++){
 let x=120+int(1160),y=234+int(85),w=5+int(65);
 art+=shape('M'+x+' '+y+'l'+w+' -1 -5 2z',rand()>.42?'#8bdbbf':'#002b3b',rand()*.4);
}
for(let i=0;i<48;i++){
 const y=234+int(83),x=892+int(94)-(y-234)/3;
 art+=shape('M'+x+' '+y+'l'+(5+int(51))+' -1 -9 3z','#fee5a3',.25+rand()*.45)
}
const pine=(x,y,h,color)=>'<use href="#pine" transform="translate('+x+' '+(y-h)+') scale('+(h/72).toFixed(2)+')" fill="'+color+'"/>';
for(let i=0;i<94;i++){
 const x=320+int(455);
 art+=pine(x,214+(x-435)*.14,16+int((790-x)*.12),'#104655')
}
ridge([[0,119],[240,168],[382,200],[492,211],[565,249],[692,238],[790,260],[834,266]],'#104655',7,271);
for(let i=0;i<76;i++){
 const x=200+int(470);
 art+=pine(x,236+(x-435)*.19,23+int((690-x)*.23),'#0a3440');
}
ridge([[0,178],[304,164],[445,241],[519,238],[589,275],[682,273],[773,319],[800,320]],'#0a3440',9,320);
art+=shape('M1044 68L354 -48 326 172 1044 80Z','url(#beam)');
art+=shape('M1044 70L663 33 549 111 1044 78Z','url(#beam)',.42);
art+=`<g transform="translate(1044 0)">
<path d="M-15 92h30l15 125h-61z" fill="#ffe7ad"/><path d="M1 92h14l15 125H2z" fill="#9eac8e"/><path d="M10 92h5l15 125H16z" fill="#446970"/>
<path d="M-18 126l35-17 3 22-41 19zM-24 174l46-22 3 23-52 25z" fill="#d56841"/>
<path d="M2 116l15-7 3 22-18 8zM2 162l20-10 3 23-23 11z" fill="#903f39"/>
<path d="M-8 106h5v9h-5zM-10 151h6v10h-6zM-9 196q0-9 11-9t10 9v20h-21" fill="#132f39"/>
<path d="M-25 87h50l-8 10h-34zM-17 56h34v31h-34z" fill="#092b38"/>
<path d="M-22 57l22-16 22 16z" fill="#e16e40"/><path d="M0 41l22 16H4z" fill="#793c36"/>
<path d="M0 45V31M-23 88V76h46v12M-12 88V76m24 0v12" fill="none" stroke="#0a2931" stroke-width="2.5"/><circle cy="33" r="2.7" fill="#fff2b0"/>
<path d="M-13 62h26v19h-26z" fill="#ffd46a"/><circle cy="72" r="81" fill="url(#glow)" opacity=".75"/><circle cy="72" r="10" fill="#fffeda"/><path d="M-7 61v21M7 61v21" stroke="#975026" opacity=".5" stroke-width="2"/>
<path d="M26 185h73v35H26z" fill="#bf9670"/><path d="M52 182h46v37H52z" fill="#32525a"/><path d="M18 185l23-21h41l22 21z" fill="#132f39"/><path d="M18 185l23-21 20 21z" fill="#de7348"/>
<path d="M35 192h8v12h-8zM63 192h8v10h-8zM81 192h8v10h-8z" fill="#ffda76"/></g>`;
for(let i=0;i<44;i++){
 const x=1143+int(164);
 art+=pine(x,212-(x-1143)*.33,30+int(42+(x-1143)*.36),'#0d3b45')
}
ridge([[850,314],[904,286],[937,282],[950,256],[990,240],[1006,211],[1085,205],[1162,212],[1280,150]],'#0a3540',7,320);
art+=shape('M904 286l33-4 13-26 40-16 16-29 65-6-44 10-20 8-2 19-37 23-18 29-78 20z','#416766');
art+=shape('M976 255l29-13 2-19 20-8-15 14 2 14zM897 301l40-19 9 0-5 8z','#9c9269');
ridge([[916,320],[970,297],[1002,269],[1051,266],[1094,235],[1147,227],[1196,189],[1280,174]],'#092937',9,320);
for(let i=0;i<28;i++){
 const x=1110+int(195);
 art+=pine(x,272-(x-1110)*.24,29+int(40+(x-1110)*.59),'#092937')
}
art+=`<rect width="1280" height="320" fill="url(#haze)"/></svg>`;
save('coast.svg',art);
