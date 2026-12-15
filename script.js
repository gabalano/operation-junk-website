'use strict'
const byId = id => document.getElementById(id)
const jobs = [['medium','Storage unit'],['big','Garage'],['room','Room cleanout']]
let slide = 0
function rotate(step) {
  slide = (slide + step + jobs.length) % jobs.length
  const [key,name] = jobs[slide]
  for (const side of ['before','after']) {
    byId(side).src = '/assets/images/' + key + '_cleanout_' + side + '.jpg'
    byId(side).alt = name + ' ' + side + ' clearing'
  }
  byId('caption').textContent = 'Example '+(slide+1)+' / 3 · '+name
}
byId('prev')?.addEventListener('click',()=>rotate(-1))
byId('next')?.addEventListener('click',()=>rotate(1))
