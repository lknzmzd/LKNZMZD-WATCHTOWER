/* A tiny fixture for local Chrome smoke tests. It has no write endpoints. */
const http=require('node:http');
const readline=require('node:readline');
let available=false;
const address='127.0.0.1',port=4179;
function html(stock){
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Watchtower – Demo bookstore</title>
<style>
*{box-sizing:border-box}body{font:16px/1.6 system-ui,sans-serif;background:#f2f7f6;color:#122e33;margin:0;padding:5vw}
main{width:min(100%,560px);margin:auto}article{background:white;border-radius:20px;box-shadow:0 12px 40px #07333d0c;padding:32px}
small{font-weight:bold;letter-spacing:2px;color:#007963}h1{font-size:30px;margin:12px 0}
#stock{background:#e8f8ef;color:#006953;padding:13px;border-radius:10px;font-weight:bold}
button{color:white;background:#007963;font:inherit;border:0;border-radius:10px;padding:10px 15px;cursor:pointer}
</style>
<main><article><small>LIGHTHOUSE BOOKS · LOCAL TEST</small><h1>Field guide to the Baltic coast</h1>
<p>Illustrated paperback · €19.00</p>
<p id="stock">${stock?'In stock':'Sold out'}</p>
<button id="toggle">Toggle stock in this tab</button></article>
<p>Choose the green stock text with Watchtower. For a public page check, press Enter in the terminal running this page. For an open tab check, use the button above.</p></main>
<script>document.querySelector('#toggle').onclick=()=>{const p=document.querySelector('#stock');p.textContent=p.textContent==='Sold out'?'In stock':'Sold out'}</script></html>`;
}
if(require.main===module){
  http.createServer((req,res)=>{
    if(req.headers.host!==address+':'+port||req.method!=='GET'||req.url!=='/'){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    res.end(html(available));
  }).listen(port,address,()=>{
    console.log(`Open http://${address}:${port}/ in Chrome. Initial stock is Sold out. Press Enter to change the server text. Ctrl+C quits.`);
  });
  const control=readline.createInterface({input:process.stdin,output:process.stdout});
  control.on('line',()=>{available=!available;console.log(available?'In stock':'Sold out')});
  control.on('SIGINT',()=>process.exit(0));
}
module.exports=html;
