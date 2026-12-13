export const countries = [
  ['JPN', 'Japan', '#ff5656'],
  ['PRK', 'North Korea', '#36cfc9'],
  ['DEU', 'Germany', '#ffec3d'],
  ['ISL', 'Iceland', '#a881ff'],
  ['ARE', 'United Arab Emirates', '#69c0ff'],
  ['IRN', 'Iran', '#ff9c6e'],
].map(([code, name, color]) => ({ code, name, color }))

export const months = 'January February March April May June July August September October November December'.split(' ')

export function calendar(data) {
  const keys = Object.values(data).flatMap(Object.keys).sort()
  const first = Number(keys[0].slice(0, 4))
  const last = Number(keys.at(-1).slice(0, 4))
  const years = Array.from({length: last - first + 1}, (_, i) => first + i)
  const maxima = countries.map(({code}) =>
    Math.max(0, ...Object.values(data[code]).map(row => row.detections ?? 0)))
  const points = []
  const events = []
  for (const year of years) {
    const annual = countries.map(({code}) => {
      const counts = Object.entries(data[code])
        .filter(([key, row]) => key.startsWith(year) && row.detections != null)
        .map(([, row]) => row.detections)
      return { max: Math.max(0, ...counts), coverage: counts.length }
    })
    months.forEach((name, month) => {
      const key = year + '-' + String(month + 1).padStart(2, '0')
      if (key > keys.at(-1)) return
      const group = []
      countries.forEach((country, index) => {
        const row = data[country.code][key] ?? {}
        const {max, coverage} = annual[index]
        const intensity = row.detections == null ? null : row.detections / (maxima[index] || 1)
        const point = {
          ...country, ...row, year, month, key, index, coverage, intensity,
          peak: coverage >= 8 && max > 0 && row.detections === max,
          positivity: row.tested ? row.positive / row.tested : null,
        }
        points.push(point)
        if (point.peak) group.push(point)
      })
      if (group.length > 1) events.push({ year, month, key, group })
    })
  }
  events.sort((a, b) => b.group.length - a.group.length || a.key.localeCompare(b.key))
  return { years, points, events, through: keys.at(-1) }
}

export function polar(angle, radius) {
  const radians = (angle - 90) * Math.PI / 180
  return [400 + Math.cos(radians) * radius, 400 + Math.sin(radians) * radius]
}

export function position(point, years) {
  const angle = 30 * point.month + (point.index + 0.5) * 5
  const turn = point.year - years[0] + angle / 360
  return polar(angle, 121 + 228 * turn / years.length)
}

export function brightness(value) {
  return 0.17 + 0.83 * Math.sqrt(value)
}
