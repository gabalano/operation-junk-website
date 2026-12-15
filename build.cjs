const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const host = process.env.SITE_HOST || process.env.VERCEL_PROJECT_PRODUCTION_URL || (process.env.VERCEL ? '' : 'localhost')
assert(/^[a-z0-9.-]+$/i.test(host), 'Set SITE_HOST to the production hostname')
const origin = 'https://' + host
const preview = process.env.VERCEL_ENV !== 'production'
const routes = ['/','/junk-removal-cost/','/contact/','/privacy-policy/','/terms-and-conditions/']
const output = 'dist'
function write(file,data){
  const name=path.join(output,file)
  fs.mkdirSync(path.dirname(name),{recursive:true})
  fs.writeFileSync(name,data)
}
fs.rmSync(output,{recursive:true,force:true})
for (const name of ['styles.css','script.js','icon.svg']) write(name,fs.readFileSync(name))
for (const key of ['medium','room','big']) {
  for (const side of ['before','after']) {
    const file = 'assets/images/'+key+'_cleanout_'+side+'.jpg'
    write(file,fs.readFileSync(file))
  }
}
const org = {'@type':'Organization','@id':origin+'/#business',name:'Operation Junk',url:origin+'/',telephone:'+18722225502'}
const pages = new Map()
const titles = new Set()
const descriptions = new Set()
for (const route of routes) {
  const file = route.slice(1)+'index.html'
  const source = fs.readFileSync(file,'utf8')
  const title = source.match(/<title>(.+?)<\/title>/)[1]
  const description = source.match(/<meta name="description" content="([^"]+)"/)[1]
  const url = origin + route
  const graph = [org,{'@type':'WebSite','@id':origin+'/#website',name:org.name,url:org.url,publisher:{'@id':org['@id']}},
    {'@type':route==='/contact/'?'ContactPage':'WebPage',url,name:title.replace('&amp;','&'),description,isPartOf:{'@id':origin+'/#website'}}]
  const meta = [
    '<link rel="icon" href="/icon.svg" type="image/svg+xml">',
    '<link rel="canonical" href="'+url+'">',
    '<meta name="robots" content="'+(preview?'noindex,follow':'index,follow,max-image-preview:large')+'">',
    '<meta name="theme-color" content="#092f24">',
    '<meta property="og:site_name" content="Operation Junk">',
    '<meta property="og:type" content="website">',
    '<meta property="og:url" content="'+url+'">',
    '<meta property="og:title" content="'+title+'">',
    '<meta property="og:description" content="'+description+'">',
    '<meta property="og:image" content="'+origin+'/assets/images/medium_cleanout_after.jpg">',
    '<meta property="og:image:alt" content="Cleared storage unit">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph})+'</script>'
  ].join('\n')
  const page = source.replace('</head>',meta+'\n</head>')
  assert.equal(page.match(/<h1[ >]/g)?.length,1,route)
  assert.match(page,/Bookings are closed/i)
  assert.doesNotMatch(page,/<form|href="(sms|tel):|\/api\/request|schedule a callback|request a call/i)
  assert.equal(page.match(/rel="canonical"/g)?.length,1)
  assert.ok(title && description && !titles.has(title) && !descriptions.has(description))
  titles.add(title)
  descriptions.add(description)
  pages.set(route,page)
  write(file,page)
}
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+routes.map(route=>'  <url><loc>'+origin+route+'</loc></url>').join('\n')+'\n</urlset>\n')
write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n')
for(const [route,page] of pages) {
  for(const [,link] of page.matchAll(/(?:href|src)="([^"]+)"/g)){
    const url = new URL(link,origin+route)
    assert.equal(url.origin,origin)
    const target = pages.get(url.pathname)
    assert(target || fs.statSync(path.join(output,url.pathname)).isFile(),link)
    if (url.hash) assert(target.includes('id="'+url.hash.slice(1)+'"'),link)
  }
}
const nodes = {}
for (const [,id] of pages.get('/').matchAll(/ id="([^"]+)"/g)) nodes[id]={addEventListener(type,fn){this[type]=fn}}
const js=fs.readFileSync('script.js','utf8')
assert.doesNotMatch(js,/fetch\(|sms:|tel:|callback|webhook/i)
vm.runInNewContext(js,{document:{getElementById:id=>nodes[id]}})
for(const action of ['prev','next','next','next','next']){
  nodes[action].click()
  for(const id of ['before','after']) assert(fs.existsSync(path.join(output,nodes[id].src)))
}
assert(nodes.before.src.includes('medium_cleanout_before'))
console.log('PASS: 5 pages, metadata, no intake, links, assets, gallery navigation and sitemap generation.')
