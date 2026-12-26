// Keep the core interaction independent of additional module requests.
// Camera inference is still loaded on demand, with paths relative to the page.
import {readFileSync, writeFileSync, readdirSync, mkdirSync} from 'node:fs'
const read=name=>readFileSync('src/'+name,'utf8')
const wrap=(name,symbols)=>{
 const code=read(name+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')
 return 'const {'+symbols+'}=(()=>{\n'+code+'\nreturn {'+symbols+'}\n})();\n'
}
mkdirSync('dist',{recursive:true}); mkdirSync('src/lines',{recursive:true})
const bank=Object.fromEntries(readdirSync('src/lines').filter(f=>f.endsWith('.mp3')).map(f=>[f.slice(0,-4),readFileSync('src/lines/'+f).toString('base64')]))
const js="(()=>{\n'use strict';\nif(window.artsStarted)return;\n"+
 wrap('effects','ball,motes,pulse,burst,wake')+
 wrap('impact','detonate,soundBlast')+
 wrap('holy','seal,dissolve')+
 wrap('hand','prepare,decode')+
 wrap('sound','loadSounds,cue').replace('__RECORDINGS__',JSON.stringify(bank))+
 wrap('gestures','handIcon')+
 wrap("signs","sign,advance")+
 read('main.js').replace('// CONTROLS',()=>read('controls.js')).replace(/^import .*$/gm,'')+
 '\nwindow.artsStarted=true;\n})();'
const page=read('page.html').replace('/*ARENA_CSS*/',()=>read('arena.css')).replace('<!--ARENA-->',()=>read('arena.html')).replace('<script type="module" src="main.js?v=2"></script>',()=>'<script>\n'+js+'\n</script>\n<script defer src="cast-v6.js"></script>')
writeFileSync('dist/index.html',page)
writeFileSync('dist/cast-v6.js',js)
