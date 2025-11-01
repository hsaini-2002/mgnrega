import React, { useEffect, useState } from 'react'
import { fetchDistricts } from '../services/api'
import centers from '../services/districtCenters.json'
import { useTranslation } from 'react-i18next'
import hiMap from '../services/districtTranslations.hi.json'

function toRad(d) { return d * Math.PI / 180 }
function distance(a, b) {
  const R = 6371
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const x = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2
  return 2*R*Math.asin(Math.sqrt(x))
}
function nearest(lat, lon) {
  let best = null
  let bestD = Infinity
  for (const c of centers) {
    const d = distance({lat,lon},{lat:c.lat,lon:c.lon})
    if (d < bestD) {
      bestD = d
      best = c.name
    }
  }
  return best
}

export default function DistrictSelector({ value, onChange }) {
  const { t, i18n } = useTranslation()
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    setLoading(true)
    fetchDistricts().then(d => {
      const arr = (d.districts || []).slice().sort((a,b)=>a.localeCompare(b))
      setList(arr)
    }).finally(()=>setLoading(false))
  }, [])
  function labelFor(name) {
    if (i18n.language === 'hi') return hiMap[name] || name
    return name
  }
  function detect() {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(pos => {
      const { latitude, longitude } = pos.coords
      const d = nearest(latitude, longitude)
      if (d) onChange(d)
    })
  }
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <select value={value || ''} onChange={e => onChange(e.target.value)} style={{ fontSize: 18, padding: '10px 12px', minWidth: 260 }} title={t('select_district')}>
        <option value="" disabled>{loading ? t('loading') : t('select_district')}</option>
        {list.map(d => <option key={d} value={d}>{labelFor(d)}</option>)}
      </select>
      <button onClick={detect} style={{ fontSize: 16, padding: '10px 12px' }} title={t('auto_detect')}>{t('auto_detect')}</button>
    </div>
  )
}
