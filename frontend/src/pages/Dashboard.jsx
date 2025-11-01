import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import DistrictSelector from '../components/DistrictSelector'
import MetricCard from '../components/MetricCard'
import ChartSection from '../components/ChartSection'
import LanguageToggle from '../components/LanguageToggle'
import { fetchDistrict, fetchCompare } from '../services/api'

export default function Dashboard() {
  const { t } = useTranslation()
  const [district, setDistrict] = useState('')
  const [data, setData] = useState(null)
  const [compare, setCompare] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('district')
    if (saved) setDistrict(saved)
  }, [])

  useEffect(() => {
    if (!district) return
    localStorage.setItem('district', district)
    setLoading(true)
    Promise.all([fetchDistrict(district), fetchCompare(district)])
      .then(([d, c]) => {
        setData(d)
        setCompare(c)
      })
      .finally(() => setLoading(false))
  }, [district])

  const latest = data && data.latest ? data.latest : null
  const history = data && data.history ? data.history : []
  const prev = history.length > 1 ? history[history.length - 2] : null
  const cache = data && data.fromCache

  return (
    <div style={{ background: '#f3f4f6', minHeight: '100vh' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{t('app_title')}</div>
          <LanguageToggle />
        </div>
        <div style={{ marginTop: 12 }}>
          <DistrictSelector value={district} onChange={setDistrict} />
        </div>
        {cache && (
          <div style={{ marginTop: 8, display: 'inline-block', background: '#fde68a', color: '#92400e', padding: '6px 10px', borderRadius: 8, fontSize: 12 }} title={t('data_from_cache')}>
            {t('data_from_cache')}
          </div>
        )}
        <div style={{ marginTop: 12 }}>
          {loading && <div style={{ padding: 16 }}>{t('loading')}...</div>}
          {!loading && latest && (
            <>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <MetricCard title={t('work_given')} value={latest.total_work_days} previousValue={prev ? prev.total_work_days : null} stateAvg={compare && compare.state_average ? compare.state_average.total_work_days : null} />
                <MetricCard title={t('funds_used')} value={latest.total_expenditure} previousValue={prev ? prev.total_expenditure : null} stateAvg={compare && compare.state_average ? compare.state_average.total_expenditure : null} />
                <MetricCard title={t('people_worked')} value={latest.active_workers} previousValue={prev ? prev.active_workers : null} stateAvg={compare && compare.state_average ? compare.state_average.active_workers : null} />
              </div>
              <ChartSection history={history} />
              <div style={{ marginTop: 8, fontSize: 12 }}>
                {t('last_updated')}: {latest.last_updated ? new Date(latest.last_updated).toLocaleString() : '-'}
              </div>
            </>
          )}
          {!loading && !latest && <div style={{ padding: 16 }}>{t('no_data')}</div>}
        </div>
      </div>
    </div>
  )
}
