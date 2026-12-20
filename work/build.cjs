const fs=require('fs'),read=n=>fs.readFileSync(__dirname+'/'+n,'utf8');
const code="const $=id=>document.getElementById(id);\n"+['engine.js','surfaces.js','render.js','cue.js','rails.js','table-mesh.js','table-gpu.js','table.js','club.js','ui.js','inspect.js'].map(read).join('\n');
new Function(code);
fs.writeFileSync(__dirname+'/../outputs/Snooker3D.html',read('shell.html').replace('/*STYLE*/',()=>read('style.css')).replace('/*CODE*/',()=>code.replace('BACKDROP_DATA',()=>fs.readFileSync(__dirname+'/club.png').toString('base64'))).replace('</head>',()=>'<meta name="art-tool" content="OpenAI image_gen"><!-- '+read('art-prompt.txt')+' --></head>'));
