const test=require('node:test')
const assert=require('node:assert/strict')
const handler=require('../api/request')
const sample={firstName:'Test',phone:'(312) 555-0142',zip:'60193',items:'Sofa upstairs',window:'Morning'}
const run=async(method='POST',body=sample,origin='https://test.invalid')=>{
  const res={setHeader(){},status(n){this.code=n;return this},json(x){return [this.code,x]}}
  return handler({method,headers:{host:'test.invalid',origin,'content-type':'application/json'},body},res)
}
test('disabled until explicitly enabled',async()=>{
  delete process.env.OJ_INTAKE
  assert.deepEqual(await run('GET'),[200,{enabled:false}])
  assert.equal((await run())[0],503)
})
test('validate, normalize, redact, handle failure and throttle',async()=>{
  process.env.OJ_INTAKE='on'
  process.env.OJ_LEAD_WEBHOOK='https://mock.invalid/'
  assert.deepEqual(await run('GET'),[200,{enabled:true}])
  assert.equal((await run('POST',sample,'https://other.invalid'))[0],403)
  assert.equal((await run('POST',{...sample,phone:'123'}))[0],422)
  assert.equal((await run('POST',{...sample,website:'spam'}))[0],400)
  let payload
  global.fetch=async(_,opts)=>{payload=JSON.parse(opts.body);return {ok:true}}
  const [code,result]=await run('POST',{...sample,source:'private data',smsOptIn:true})
  assert.equal(code,200)
  assert.equal(payload.phone,'+13125550142')
  assert.equal(payload.smsOptIn,false)
  assert.equal(payload.source,'website')
  assert.deepEqual(result,{ok:true,id:payload.id})
  global.fetch=async()=>({ok:false})
  assert.equal((await run())[0],502)
  global.fetch=async()=>{throw Error('offline')}
  assert.equal((await run())[0],502)
  assert.equal((await run())[0],429)
})
