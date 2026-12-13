import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {calendar, countries, brightness, position} from '../js/model.js'

const data = JSON.parse(readFileSync(new URL('../data/monthly.json',import.meta.url)))
const {points, years, events} = calendar(data.countries)

test('each mark belongs to its own slice and year', () => {
  for (const p of points) {
    const [x,y] = position(p,years)
    const degrees = (Math.atan2(y-400,x-400)*180/Math.PI + 450)%360
    assert.equal(Math.floor(degrees/30),p.month)
    assert.equal(Math.floor((Math.hypot(y-400,x-400)-121)*years.length/228),p.year-years[0])
  }
})

test('each country has a stable scale with a distinct low end', () => {
  assert.ok(brightness(.01) < brightness(.05) && brightness(.05) < brightness(.3))
  for (const {code} of countries) {
    const group = points.filter(p => p.code === code)
    assert.equal(Math.max(...group.map(p => p.intensity)), 1)
    for (const p of group) {
      if (p.positivity != null) assert.ok(p.positivity >= 0 && p.positivity <= 1)
      if (p.peak) assert.ok(p.coverage >= 8 && p.detections > 0)
    }
  }
})

test('observed shared peak in January 2017', () => {
  const match = events.find(e => e.key === '2017-01')
  assert.deepEqual(match.group.map(p=>p.code), ['JPN','PRK','DEU','ISL'])
})

test('ties, missing months, zeros and incomplete years', () => {
  const rows = Object.fromEntries(countries.map(c=>[c.code,{}]))
  for(let m=1;m<=8;m++) rows.JPN['2020-0'+m] = { detections: m<3 ? 5 : 0 }
  rows.IRN['2020-01'] = {detections: 90}
  const {points,events} = calendar(rows)
  assert.equal(points.filter(p=>p.peak).length,2)
  assert.equal(events.length,0)
  assert.equal(points.find(p=>p.code==='JPN' && p.month===3).intensity,0)
  assert.equal(points.find(p=>p.code==='IRN' && p.month===3).intensity,null)
})
