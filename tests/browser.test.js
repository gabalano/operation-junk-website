const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const code = fs.readFileSync('script.js','utf8')
const html = fs.readFileSync('index.html','utf8')
const sample = {firstName:'Alex',phone:'312-555-0142',zip:'60193',items:'Sofa & table',window:'Morning'}
async function start(enabled,success){
  const nodes = {}
  for (const [,id] of html.matchAll(/ id="([^"]+)"/g)) nodes[id]={
    addEventListener(type,fn){this[type]=fn},focus(){},select(){},scrollIntoView(){}
  }
  const button={}
  const field={setCustomValidity(){}}
  Object.assign(nodes.lead,{elements:{phone:field,firstName:field,items:field},querySelector:()=>button,
    reset(){},reportValidity:()=>true})
  const env={
    document:{getElementById:id=>nodes[id],querySelectorAll:()=>[]},window:{},
    location:{search:'?utm_source=google'},navigator:{userAgent:'desktop'},URLSearchParams,AbortSignal,
    FormData:class{constructor(){return Object.entries(sample)}},
    fetch:async (path,opts)=>({ok:true,json:async()=>opts.method==='POST'?{ok:success,id:'mock'}:{enabled}})
  }
  vm.runInNewContext(code,env)
  await new Promise(resolve=>setImmediate(resolve))
  await nodes.lead.submit({preventDefault(){}})
  return {nodes,events:env.window.dataLayer.map(x=>x.event).join(',')}
}
test('manual mode generates an encoded draft, not a conversion',async()=>{
  const {nodes,events}=await start(false)
  assert.equal(events,'text_prepared')
  assert.match(nodes.send.href,/Sofa%20%26%20table/)
  assert.match(nodes.feedback.textContent,/Nothing has been sent/)
  nodes.prev.click()
  assert.match(nodes.before.src,/room_cleanout_before/)
  nodes.next.click()
  assert.match(nodes.after.src,/medium_cleanout_after/)
})
test('failed handoff retains manual contact',async()=>{
  const {nodes,events}=await start(true,false)
  assert.equal(events,'request_unconfirmed')
  assert.equal(nodes.backup.hidden,false)
  assert.equal(nodes.lead.inert,false)
})
test('only acknowledgement records an accepted request',async()=>{
  const {nodes,events}=await start(true,true)
  assert.equal(events,'request_accepted')
  assert.equal(nodes.lead.hidden,true)
})
