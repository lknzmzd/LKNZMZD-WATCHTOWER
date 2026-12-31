'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
process.chdir(path.join(__dirname,'..'));
const version=require('../extension/manifest.json').version;
const dest=path.resolve('public');
const get=p=>fs.readFileSync(p,'utf8');
const put=(p,value)=>{const target=path.join(dest,p);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,value)};
const copy=(from,to)=>put(to,fs.readFileSync(from));
const repo='https://github.com/lknzmzd/LKNZMZD-WATCHTOWER';
const badge='<svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .7a11.5 11.5 0 0 0-3.63 22.4c.58.1.79-.25.79-.55v-2.1c-3.21.7-3.89-1.36-3.89-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.97.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.68 0-1.26.45-2.29 1.19-3.09-.12-.29-.51-1.46.11-3.05 0 0 .98-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.24 2.76.12 3.05.74.8 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.26 5.68.42.36.79 1.07.79 2.14v3.09c0 .31.21.66.8.55A11.5 11.5 0 0 0 12 .7Z"/></svg>';
function page(section,title){
  const prefix=section==='index'?'./':section==='404'?'/':'../';
  const brand=`<a class="brand" href="${prefix}"><img width="42" height="42" src="${prefix}assets/mark.svg" alt=""><span><small>LKNZMZD</small>Watchtower</span></a>`;
  const pair='<button class="btn offline" data-connect><i data-icon="Plug"></i>Connect extension</button><button class="btn online" data-watchtower="dashboard"><i data-icon="LayoutGrid"></i>Open dashboard</button>';
  const head=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · LKNZMZD Watchtower</title>
<meta name="description" content="Monitor selected website text in Chrome. Get notified about new listings, jobs, stock and announcements. Compare the changes locally with Watchtower.">
<meta name="watchtower-companion" content="1"><meta name="theme-color" content="#f8f6ed">
<link rel="icon" href="${prefix}assets/mark.svg"><link rel="stylesheet" href="${prefix}site.css"></head>
<body><header><div class="container bar">${brand}
<nav id="nav" aria-label="Main"><a href="${prefix}#how-it-works">How it works</a><a href="${prefix}#use-cases">Use cases</a><a href="${prefix}guide/">Documentation</a></nav>
<div class="tools"><a href="${repo}" aria-label="GitHub repository" title="GitHub">${badge}</a>${pair}<button aria-label="Navigation" aria-expanded="false" aria-controls="nav" id="menu"><i data-icon="Menu"></i></button></div></div></header>`;
  const steps=`<ol><li>Extract the Chrome ZIP and keep the folder.</li><li>Enter <code>chrome://extensions</code> in Chrome and turn on <b>Developer mode</b>.</li><li>Choose <b>Load unpacked</b>, select the folder containing <code>manifest.json</code> and pin Watchtower.</li></ol>`;
  const foot=`<footer><div class="container foot">${brand}<div class="footnav">
<a href="${prefix}guide/">Setup guide</a><a href="${prefix}demo/">Demo</a><a href="${prefix}privacy/">Privacy</a><a href="${prefix}cloudflare/">Cloudflare guide</a><a href="${repo}">GitHub</a><a href="https://lknzmzd.xyz/">LKNZMZD</a>
</div></div></footer>
<dialog id="link" aria-labelledby="pair-title"><div class="titleRow"><h2 id="pair-title">Connect Watchtower</h2><button id="dismiss" aria-label="Close"><i data-icon="X"></i></button></div>
<p id="secure" hidden>Open this site at its deployed HTTPS address to pair it with Chrome.</p>
<ol><li>Install Watchtower ${version} in desktop Chrome. <a class="textlink" href="${prefix}guide/">Installation guide</a></li><li>Stay on this page and click <b>Watchtower</b> in Chrome’s extensions menu.</li><li>Select <b>Connect this website</b> in the popup and approve this site. The dashboard button will appear here.</li></ol>
<p>These shortcuts open local screens. Your saved content stays inside the extension.</p>
<div class="buttons"><a class="btn main" href="${prefix}downloads/Watchtower-Chrome.zip" download data-download>Download for Chrome</a><a class="btn outline" href="${prefix}demo/">Try demo</a></div></dialog>
<dialog id="download" aria-labelledby="download-title"><div class="titleRow"><h2 id="download-title">Install Watchtower ${version}</h2><button id="done" aria-label="Close installer guide"><i data-icon="X"></i></button></div>${steps}<p>Upgrading an unpacked copy? Replace the files in the original extension folder, then click Reload in Chrome. Keep the same folder to preserve your monitors.</p>
<a class="textlink" href="${prefix}guide/">Full setup instructions <i data-icon="ArrowRight"></i></a></dialog>
<script src="${prefix}assets/icons.js"></script><script src="${prefix}site.js"></script></body></html>`;
  const template=get('website/'+section+'.html');
  put(section==='index'||section==='404'?section+'.html':section+'/index.html',(section==='index'?lknzmzdPublicSeo(template.replace('{{head}}',()=>head)):template.replace('{{head}}',()=>head)).replace('{{foot}}',()=>foot).replaceAll('{{version}}',version).replaceAll('{{repo}}',repo));
}
// Deterministic, dependency-free ZIP for the web download, using Node 22+.
function chromeZip(){
  const local=[],central=[];
  let offset=0;
  const base='extension';
  for(const name of fs.readdirSync(base,{recursive:true}).sort()){
    const item=path.join(base,name);
    if(!fs.statSync(item).isFile()||/(^|[\\/])\./.test(name))continue;
    const filename=Buffer.from(name.split(path.sep).join('/')),input=fs.readFileSync(item);
    const compressed=zlib.deflateRawSync(input,{level:9}),entry=Buffer.alloc(30),record=Buffer.alloc(46);
    entry.writeUInt32LE(0x04034b50);entry.writeUInt16LE(20,4);entry.writeUInt16LE(0x0800,6);entry.writeUInt16LE(8,8);
    entry.writeUInt16LE(0x5c21,12);entry.writeUInt32LE(zlib.crc32(input),14);entry.writeUInt32LE(compressed.length,18);
    entry.writeUInt32LE(input.length,22);entry.writeUInt16LE(filename.length,26);
    record.writeUInt32LE(0x02014b50);record.writeUInt16LE(20,4);entry.copy(record,6,4);record.writeUInt32LE(offset,42);
    local.push(entry,filename,compressed);offset+=entry.length+filename.length+compressed.length;
    central.push(record,filename);
  }
  const end=Buffer.alloc(22),directory=Buffer.concat(central);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(central.length/2,8);end.writeUInt16LE(central.length/2,10);
  end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,directory,end]);
}
for(const file of ['_headers','site.js','site.css','lighthouse.svg'])copy('website/'+file,file);
for(const [file,title] of Object.entries({index:'Website change monitor',guide:'Setup and pairing',privacy:'Privacy',cloudflare:'Cloudflare deployment',404:'Page not found'}))page(file,title);
for(const filename of ['icons/mark.svg','icons.js','fonts/inter.woff2','fonts/Inter-OFL.txt','icons/Lucide-LICENSE.txt'])copy('extension/'+filename,'assets/'+path.basename(filename));
for(const file of ['style.css','icons.js','app.js','core.js','coast.svg','icons/mark.svg','fonts/inter.woff2'])copy('extension/'+file,'demo/'+file);
copy('tools/demo.js','demo/demo.js');
put('demo/index.html',get('extension/index.html').replace('src="app.js"','src="demo.js"></script><script src="app.js"').replace('<body>','<body><a class="link" style="display:block;text-align:center;padding:9px" href="../">← Back to Watchtower</a>').replace('<title>Watchtower','<title>Demo · Watchtower'));
put('downloads/Watchtower-Chrome.zip',chromeZip());
put('robots.txt',"User-agent: *\nAllow: /\nSitemap: https://watchtower.lknzmzd.com/sitemap.xml\n");
put('sitemap.xml',"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n  <url><loc>https://watchtower.lknzmzd.com/</loc></url>\n</urlset>\n");
put('version.json',JSON.stringify({name:'LKNZMZD Watchtower',version}));
console.log('Prepared website and unpacked extension download for Watchtower '+version);


// Public homepage metadata; never applied to demo, private, or workspace routes.
function lknzmzdPublicSeo(html) {
  const head = html.split(/<\/head>/i)[0];
  const tags = [["name","author","Ilkin Azimzade"],["name","description","Watch a section of a webpage and see when its text changes. A LKNZMZD project by Ilkin Azimzade."],["property","og:type","website"],["property","og:site_name","LKNZMZD"],["property","og:title","LKNZMZD Watchtower"],["property","og:description","Watch a section of a webpage and see when its text changes. A LKNZMZD project by Ilkin Azimzade."],["property","og:url","https://watchtower.lknzmzd.com/"],["name","twitter:card","summary"],["name","twitter:title","LKNZMZD Watchtower"],["name","twitter:description","Watch a section of a webpage and see when its text changes. A LKNZMZD project by Ilkin Azimzade."]];
  const additions = tags.filter(([key, name]) => !new RegExp('\\b' + key + '\\s*=\\s*["\\\']' + name + '["\\\']', 'i').test(head)).map(([key, name, value]) => '<meta ' + key + '="' + name + '" content="' + value + '">');
  if (!/\brel\s*=\s*["']canonical["']/i.test(head)) additions.push("<link rel=\"canonical\" href=\"https://watchtower.lknzmzd.com/\">");
  return html.replace(/<\/head>/i, () => additions.join('\n') + '\n</head>');
}
