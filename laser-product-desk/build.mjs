import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
const {outputFiles} = await build({
  entryPoints:['src/main.jsx'], bundle:true, minify:true, write:false,
  jsx:'automatic', legalComments:'inline', define:{'process.env.NODE_ENV':'"production"'}
})
const js = outputFiles[0].text.replaceAll('</script','<\\/script')
const css = readFileSync('src/style.css','utf8')
writeFileSync('index.html', `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>LaserDesk · 三店新品管理工作台</title><style>${css}</style></head>
<body><div id="root">请下载并使用浏览器打开</div><script>${js}</script></body></html>`)
