import { brightness, calendar, countries, months, polar, position } from './model.js'

const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const number = n => n == null ? '—' : n.toLocaleString('en-US')
const percent = n => n == null ? '—' : n > 0 && n < 0.001 ? '<0.1%' : (100 * n).toFixed(1) + '%'
const label = p => months[p.month] + ' ' + p.year
const descriptions = {
  intensity: 'Deeper colors mean more detections relative to each country’s busiest month.',
  peaks: 'Full-color dots mark each country’s highest monthly count that year. At least eight reported months are required.',
  shared: 'See where two or more countries had their annual peak in the same month. Each needs eight reported months.',
  positivity: 'The share of tested specimens positive for flu. Some countries report detections without test totals.',
}

function button(parent, text, click) {
  const b = document.createElement('button')
  b.textContent = text
  b.onclick = click
  $(parent).append(b)
  return b
}

function shape(type, attrs) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', type)
  for (const [k,v] of Object.entries(attrs)) el.setAttribute(k, v)
  $('#plot').append(el)
  return el
}

function start(data) {
  const { years, points, events } = calendar(data.countries)
  const first = years[0], last = years.at(-1)
  let mode = 'intensity', low = first, high = last, anchor = first
  let pin = null, preview = null, hoverCountry = null, story = 0
  const selected = new Set()
  const included = p => !selected.size || selected.has(p.code)
  const inRange = p => p.year >= low && p.year <= high
  const value = p => mode === 'positivity' ? p.positivity : p.intensity
  const format = p => mode === 'positivity' ? percent(p.positivity) : number(p.detections)
  const span = () => low === high ? String(low) : low + ' – ' + high
  const activeMonth = (p, focus) => !focus || p.month === focus.month
  const byMonth = new Map()
  for (const point of points) {
    if (!byMonth.has(point.key)) byMonth.set(point.key, [])
    byMonth.get(point.key).push(point)
  }

  $('#source').textContent = 'WHO FluNet · Retrieved ' + new Date(data.retrieved + 'T12:00Z')
    .toLocaleDateString('en-GB', {dateStyle:'long', timeZone:'UTC'}) +
    '. Observations through ' + label(points.at(-1)) + '. Recent weeks may be incomplete.'

  const workspace = $('#workspace')
  const comparison = $('#comparison')
  function setComparison(open) {
    comparison.hidden = !open
    $('#compare').setAttribute('aria-expanded', open)
    workspace.classList.toggle('comparing', open)
    if (open && matchMedia('(max-width: 760px), (max-height: 540px)').matches) {
      comparison.scrollIntoView({block: 'nearest'})
    }
  }

  $('#enter').onclick = event => {
    workspace.classList.toggle('instant', event.detail === 0)
    workspace.classList.add('exploring')
    $('#enter').hidden = true
    if (!event.detail) monthButtons[0].focus({preventScroll: true})
  }
  $('#compare').onclick = () => setComparison(comparison.hidden)
  $('#exit').onclick = event => {
    setComparison(false)
    workspace.classList.toggle('instant', event.detail === 0)
    workspace.classList.remove('exploring')
    $('#enter').hidden = false
    $('#reset').click()
    if (!event.detail) $('#enter').focus({preventScroll: true})
  }

  function togglePin(target) {
    pin = pin === target || (target && !target.key && target.month === pin?.month) ? null : target
    preview = null
    render()
  }

  function highlight(el, target) {
    el.onpointerenter = e => {
      if (e.pointerType === 'touch') return
      preview = target
      render()
    }
    el.onpointerleave = () => { preview = null; render() }
    el.onclick = () => togglePin(target)
  }

  const legend = countries.map(country => {
    const b = button('#legend', '', () => {
      if (selected.has(country.code)) selected.delete(country.code)
      else selected.add(country.code)
      if (selected.size === countries.length) selected.clear()
      if (pin?.code && !included(pin)) pin = null
      hoverCountry = null
      render()
    })
    b.innerHTML = '<i></i><span>' + country.name + '</span><small></small>'
    b.style.setProperty('--color', country.color)
    b.onpointerenter = e => {
      if (e.pointerType !== 'touch') { hoverCountry = country.code; render() }
    }
    b.onpointerleave = () => { hoverCountry = null; render() }
    return b
  })

  const slices = months.map((_, month) => ({month}))
  const wedge = shape('path', {fill:'#00000008', d:'M400 294 V48 A352 352 0 0 1 576 95.16 L453 308.2 A106 106 0 0 0 400 294'})
  const monthButtons = months.map((name, month) => {
    const [x,y] = polar(month * 30 + 15, 380)
    const b = button('#months', name)
    b.setAttribute('aria-label', name)
    b.dataset.short = name.slice(0,3)
    b.style.setProperty('--dx', (x - 400) / 380)
    b.style.setProperty('--dy', (y - 400) / 380)
    b.style.left = x / 8 + '%'
    b.style.top = y / 8 + '%'
    const target = slices[month]
    highlight(b, target)
    const a = polar(month * 30, 106), z = polar(month * 30, 352)
    shape('line', {x1:a[0], y1:a[1], x2:z[0], y2:z[1]})
    return b
  })
  const dotRadius = Math.min(5, 90 / years.length)
  for (const p of points) {
    if (p.intensity == null && p.positivity == null) continue
    const [cx, cy] = position(p, years)
    p.dot = shape('circle', {cx, cy, r:dotRadius, fill:p.color, stroke:p.color})
    p.x = cx
    p.y = cy
  }

  function range(a,b) {
    low = Math.min(a,b)
    high = Math.max(a,b)
    if (pin?.year && !inRange(pin)) pin = null
    preview = null
    render()
  }
  // Use the nearest visible mark, so taps also work in the space between dots.
  const plot = $('#plot')
  function targetAt(event) {
    const rect = plot.getBoundingClientRect()
    const x = (event.clientX - rect.left) * 800 / rect.width
    const y = (event.clientY - rect.top) * 800 / rect.height
    const radius = Math.hypot(x - 400, y - 400)
    if (radius < 106 || radius > 355) return null
    const angle = (Math.atan2(y - 400, x - 400) * 180 / Math.PI + 450) % 360
    const month = Math.floor(angle / 30)
    let target = slices[month], distance = (event.pointerType === 'touch' ? 13 : 9) ** 2
    for (const p of points) {
      if (p.month !== month || !inRange(p) || !included(p) || value(p) == null) continue
      const d = (x - p.x) ** 2 + (y - p.y) ** 2
      if (d < distance) { target = p; distance = d }
    }
    return target
  }
  plot.onpointermove = event => {
    if (!$('#enter').hidden || dragging || event.pointerType === 'touch') return
    const target = targetAt(event)
    if (pin && target?.month !== pin.month) {
      if (preview) { preview = null; render() }
      return
    }
    if (preview !== target) { preview = target; render() }
  }
  plot.onpointerleave = () => { preview = null; render() }
  plot.onclick = event => togglePin(targetAt(event))
  let dragging = false
  $('#time').style.setProperty('--period', (2021 - first + .5) * 100 / years.length + '%')
  const yearButtons = years.map(year => {
    const b = button('#years', year, e => {
      if (e.detail) return // pointer selection starts on press
      if (!e.shiftKey) anchor = year
      range(anchor, year)
    })
    b.dataset.year = year
    if (year >= 2020 && year <= 2022) b.classList.add('pandemic')
    b.onpointerdown = e => {
      if (e.button !== 0) return
      dragging = true
      if (!e.shiftKey) anchor = year
      range(anchor, year)
    }
    b.onkeydown = e => {
      const delta = {ArrowLeft:-1, ArrowRight:1}[e.key]
      if (!delta) return
      e.preventDefault()
      const next = Math.max(first, Math.min(last, year + delta))
      if (!e.shiftKey) anchor = next
      range(anchor, next)
      yearButtons[next-first].focus()
    }
    return b
  })
  window.addEventListener('pointermove', e => {
    if (!dragging) return
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-year]')
    if (target) {
      const year = Number(target.dataset.year)
      if (low !== Math.min(year, anchor) || high !== Math.max(year, anchor)) range(anchor, year)
    }
  })
  window.addEventListener('pointerup', () => dragging = false)
  window.addEventListener('pointercancel', () => dragging = false)
  $('#allYears').onclick = () => { anchor = first; range(first,last) }
  $('#reset').onclick = () => {
    selected.clear()
    pin = null
    mode = 'intensity'
    anchor = first
    range(first,last)
  }
  $('#pandemicRange').onclick = () => {
    $('#context').close()
    $('#reset').click()
    anchor = 2019
    range(anchor,2023)
  }
  for (const b of $$('#modes button')) b.onclick = () => {
    mode = b.dataset.mode
    if (pin?.code && value(pin) == null) pin = null
    render()
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('dialog[open]')) {
      if (pin || preview) {
        pin = preview = null
        render()
      } else if (!comparison.hidden) {
        setComparison(false)
        $('#compare').focus()
      } else if ($('#enter').hidden) {
        $('#exit').click()
      }
    }
  })

  function showStory() {
    const event = events[story]
    if (!event) { $('#story').hidden = true; return }
    const names = new Intl.ListFormat('en').format(event.group.map(p => p.name))
    $('#finding').textContent = names + ' recorded their annual highs in ' + label(event) + '.'
  }
  $('#next').onclick = () => {
    const following = pin === events[story]
    story = (story + 1) % events.length
    showStory()
    if (following) $('#locate').click()
  }
  $('#locate').onclick = () => {
    const event = events[story]
    selected.clear()
    pin = event
    mode = 'shared'
    anchor = event.year
    range(anchor,event.year)
    $('#chart').scrollIntoView({block:'nearest'})
  }
  showStory()

  function inspect(focus) {
    const filtered = points.filter(p => inRange(p) && included(p) && activeMonth(p,focus)
      && (!focus?.year || focus.year === p.year))
    $('#scope').textContent = focus?.year ? label(focus) : (focus ? months[focus.month] + ' · ' : '') + span()
    const labels = $$('#records th').map(th => th.textContent)
    $('tbody').innerHTML = filtered.map(p => {
      const ratio = p.tested ? number(p.positive) + ' / ' + number(p.tested) : '—'
      const peak = p.coverage < 8 || p.intensity == null ? '—' : p.peak ? 'Yes' : 'No'
      return '<tr>' + [label(p), p.name, number(p.detections), number(p.weeks), p.coverage,
        peak, ratio, number(p.testWeeks), percent(p.positivity)].map((v,i) =>
          '<td data-label="' + labels[i] + '">' + v + '</td>').join('') + '</tr>'
    }).join('')
  }
  for (const button of $$('[data-dialog]')) button.onclick = () => {
    if (button.dataset.dialog === 'records') inspect(pin)
    $('#' + button.dataset.dialog).showModal()
  }

  let previousMode
  function render() {
    const focus = preview ?? pin
    wedge.style.display = focus ? '' : 'none'
    if (focus) wedge.setAttribute('transform', 'rotate(' + focus.month * 30 + ' 400 400)')
    const specific = focus?.year ? focus : focus && low === high ?
      { ...focus, year:low, key:low + '-' + String(focus.month+1).padStart(2,'0') } : null
    const group = byMonth.get(specific?.key) ?? []
    const overlapping = new Set(events.filter(e => selected.size < 2 ||
      e.group.filter(included).length > 1).map(e => e.key))
    const bright = p => mode === 'peaks' ? p.peak : mode === 'shared' ? p.peak && overlapping.has(p.key) : false
    const binary = mode === 'shared' || mode === 'peaks'
    if (previousMode !== mode) {
      previousMode = mode
      for (const b of $$('#modes button')) b.setAttribute('aria-pressed', b.dataset.mode === mode)
      $('#description').textContent = descriptions[mode]
      $('#story').hidden = mode !== 'shared' || !events.length
    }
    let count = 0, peaks = 0
    for (const p of points) {
      if (!p.dot) continue
      const val = value(p)
      const visible = val != null && inRange(p) && included(p)
      const matches = activeMonth(p,focus) && (!focus?.year || p.year === focus.year)
      if (visible && matches) { count++; if (bright(p)) peaks++ }
      const muted = !inRange(p) || !matches || (hoverCountry ? hoverCountry !== p.code : !visible)
      const chosen = p === focus
      const intensity = binary ? (bright(p) ? 1 : .15) : val === 0 ? .45 : brightness(val)
      const opacity = val == null ? 0 : muted ? .065 : chosen ? 1 : intensity
      if (p.opacity !== opacity) { p.dot.style.opacity = opacity; p.opacity = opacity }
      const style = [specific && matches && bright(p) && visible ? 'spot' : '', val === 0 ? 'zero' : '', chosen ? 'chosen' : '', visible ? '' : 'off'].join(' ')
      if (p.style !== style) { p.dot.setAttribute('class',style); p.style = style }
    }
    legend.forEach((b,i) => {
      b.setAttribute('aria-pressed', included(countries[i]))
      b.classList.toggle('emphasis', countries[i].code === focus?.code)
      b.querySelector('small').textContent = specific ? (group[i] ? format(group[i]) : '—') : ''
    })
    $('#reset').hidden = !selected.size && !pin && mode === 'intensity' && low === first && high === last
    $('#allYears').disabled = low === first && high === last
    yearButtons.forEach((b,i) => {
      b.setAttribute('aria-pressed', years[i] >= low && years[i] <= high)
      b.classList.toggle('inspecting', specific?.year === years[i])
    })
    monthButtons.forEach((b,i) => {
      b.setAttribute('aria-pressed', pin?.month === i)
      b.classList.toggle('dim', !!focus && focus.month !== i)
    })
    let title = span(), main = mode === 'intensity' ? '' : $('#modes [aria-pressed=true]').textContent, detail = ''
    if (focus?.code) {
      title = focus.name
      main = format(focus)
      detail = (mode === 'positivity' ? 'positive' : 'detections') + ' <b>' + months[focus.month].slice(0,3) + ' ' + focus.year + '</b>'
    } else if (focus) {
      title = specific ? label(specific) : months[focus.month]
      main = binary ? peaks + (peaks === 1 ? ' peak' : ' peaks') : count + (count === 1 ? ' report' : ' reports')
      detail = 'View data'
    } else if (!count) {
      main = 'No reports'
    } else if (binary) {
      detail = peaks + (peaks === 1 ? ' peak' : ' peaks')
    }
    const compactTitle = title === 'United Arab Emirates' ? 'UAE' : title
    $('#center').innerHTML = '<span>' + compactTitle + '</span>' +
      (main ? '<strong>' + main + '</strong>' : '') + (detail ? '<small>' + detail + '</small>' : '')
    $('#center').classList.toggle('active', !!focus || !count)
    $('#center').setAttribute('aria-label', [title, main, $('#center small')?.textContent, detail === 'View data' ? '' : 'View data'].filter(Boolean).join(' '))
  }
  $('#status').hidden = true
  $('#workspace').hidden = false
  render()
}

fetch('./data/monthly.json').then(response => {
  if (!response.ok) throw Error(response.statusText)
  return response.json()
}).then(start).catch(error => {
  console.error(error)
  $('#status').textContent = 'Observations unavailable. Reload the page to try again.'
})

if (location.hostname.endsWith('.vercel.app')) {
  const analytics = document.createElement('script')
  analytics.src = '/_vercel/insights/script.js'
  document.head.append(analytics)
}
