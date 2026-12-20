// Run from the project directory. Prebuilt vector art and font are bundled.
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const out=path.resolve('dist');
fs.mkdirSync(out,{recursive:true});
const read=f=>fs.readFileSync('extension/'+f,'utf8');
const data=(name,mime)=>'data:'+mime+';base64,'+fs.readFileSync('extension/'+name).toString('base64');
const version=JSON.parse(read('manifest.json')).version;
const base='LKNZMZD-Watchtower-'+version+'-';
const js=['core.js','icons.js','../tools/demo.js','app.js'].map(read).join('\n;\n');
const css=read('style.css').replaceAll('fonts/inter.woff2',data('fonts/inter.woff2','font/woff2')).replaceAll('coast.svg',data('coast.svg','image/svg+xml'));
const demo=read('index.html')
.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
.replace(/<script src="core\.js"[\s\S]*?<\/body>/,()=>'<script>'+js.replaceAll('</script>','<\\/script>')+'</script></body>')
.replaceAll('icons/mark.svg',data('icons/mark.svg','image/svg+xml'))
.replace('</html>',()=>'<!----><!--\n'+read('fonts/Inter-OFL.txt')+'\n'+read('icons/Lucide-LICENSE.txt')+'\n--></html>');
fs.writeFileSync(path.join(out,base+'Demo.html'),demo);
function bundle(label,cwd,files){
  const filename=path.join(out,base+label+'.zip');
  fs.rmSync(filename,{force:true});
  execFileSync('zip',['-q','-X','-r',filename,...files,'-x','*/.DS_Store','*.pyc','*/__pycache__/*'],{cwd});
  execFileSync('unzip',['-tq',filename]);
}
require('./site.cjs');
fs.copyFileSync('public/downloads/Watchtower-Chrome.zip',path.join(out,base+'Chrome.zip'));
bundle('Cloudflare','public',['.']);
bundle('Source','.',fs.readdirSync('.').filter(p=>['extension','website','tools','tests','CLOUDFLARE.md','wrangler.jsonc','.gitignore','README.md','PRIVACY.md','package.json','TESTING.md','.github'].includes(p)));
