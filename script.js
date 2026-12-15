'use strict'
const byId = id => document.getElementById(id)
const track = event => (window.dataLayer ||= []).push({event})
const jobs = [['medium','Storage unit'],['big','Garage'],['room','Room cleanout']]
let slide = 0
function rotate(step) {
  slide = (slide + step + jobs.length) % jobs.length
  const [key,name] = jobs[slide]
  for (const side of ['before','after']) {
    byId(side).src = '/assets/images/' + key + '_cleanout_' + side + '.jpg'
    byId(side).alt = name + ' ' + side + ' clearing'
  }
  byId('caption').textContent = '0'+(slide+1)+' / 03  ·  '+name
}
byId('prev')?.addEventListener('click',()=>rotate(-1))
byId('next')?.addEventListener('click',()=>rotate(1))
const form = byId('lead')
const submit = form.querySelector('button')
const feedback = byId('feedback')
const draft = byId('draft')
const backup = byId('backup')
const phone = form.elements.phone
let online = false
let started = false
form.hidden = false
form.addEventListener('input',()=>{
  started = true
  backup.hidden = true
  feedback.textContent = ''
  for (const el of form.querySelectorAll('input,textarea')) el.setCustomValidity('')
})
form.addEventListener('input',()=>track('request_start'),{once:true})
document.querySelectorAll('a[href^="tel:"],a[href^="sms:"]').forEach(a=>{
  a.addEventListener('click',()=>track(a.protocol === 'tel:' ? 'call_click' : 'text_click'))
})
// Keep SMS mode when the API is absent, slow or interaction has already begun.
fetch('/api/request',{cache:'no-store'}).then(r=>r.ok && r.json()).then(data=>{
  if (started || data?.enabled !== true) return
  online = true
  byId('mode').textContent = 'Send your request online. No text message needed.'
  submit.textContent = 'Request a call →'
}).catch(()=>{})
form.addEventListener('submit',async e=>{
  e.preventDefault()
  if (submit.disabled) return
  started = true
  const data = Object.fromEntries(new FormData(form))
  const digits = data.phone.replace(/[\s().-]/g,'').replace(/^\+?1/,'')
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits)) phone.setCustomValidity('Enter a valid US area code and number.')
  if (!data.firstName.trim()) form.elements.firstName.setCustomValidity('Enter your first name.')
  if (data.items.trim().length < 3) form.elements.items.setCustomValidity('Please describe the items.')
  if (!form.reportValidity()) return
  const source = new URLSearchParams(location.search).get('utm_source')?.toLowerCase()
  data.source = ['google','facebook','bing','nextdoor','referral'].includes(source) ? source : 'website'
  const message = ['Operation Junk callback request',data.firstName+' • '+data.phone,'ZIP '+data.zip,data.items,'Call: '+data.window+' CT'].join('\n')
  if (online) {
    submit.disabled = true
    form.inert = true
    feedback.textContent = 'Sending…'
    try {
      const response = await fetch('/api/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)})
      const result = await response.json()
      if (response.ok && result.ok === true && result.id) {
        form.hidden = true
        form.reset()
        feedback.textContent = 'Callback request received. We’ll discuss timing by phone. No pickup has been booked.'
        track('request_accepted')
        return
      }
    } catch { /* Keep the details available for manual delivery. */ }
    form.inert = false
    submit.disabled = false
    online = false
    submit.textContent = 'Update text draft'
    byId('mode').textContent = 'Online delivery is unavailable. Send the draft by text.'
    feedback.textContent = 'We couldn’t confirm delivery. Please call or text to follow up.'
    track('request_unconfirmed')
  } else {
    feedback.textContent = 'Draft ready. Nothing has been sent yet.'
    track('text_prepared')
  }
  draft.value = message
  byId('send').href = 'sms:+18722225502' + (/iPhone|iPad|iPod/.test(navigator.userAgent)?'&':'?') + 'body='+encodeURIComponent(message)
  backup.hidden = false
  draft.focus()
  draft.select()
  feedback.scrollIntoView({block:'center'})
})
