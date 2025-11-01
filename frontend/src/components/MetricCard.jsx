import React from 'react'
import AudioButton from './AudioButton'
import { useTranslation } from 'react-i18next'

function formatNumber(n) {
  if (n === null || n === undefined) return '-'
  return Number(n).toLocaleString('en-IN')
}

export default function MetricCard({ title, value, previousValue, stateAvg }) {
  const { t, i18n } = useTranslation()
  const diff = previousValue !== undefined && previousValue !== null ? value - previousValue : 0
  const pct = previousValue ? (diff / (previousValue || 1)) * 100 : 0
  let color = '#6b7280'
  let arrow = '▬'
  if (previousValue !== undefined && previousValue !== null) {
    if (diff > 0) {
      color = '#16a34a'
      arrow = '▲'
    } else if (diff < 0) {
      color = '#dc2626'
      arrow = '▼'
    }
  }
  const vs = stateAvg ? Math.round(((value - stateAvg) / (stateAvg || 1)) * 100) : null
  const text = `${title} ${formatNumber(value)}`
  return (
    <div style={{ background: 'white', borderRadius: 12, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.1)', flex: 1, minWidth: 260 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 16 }}>{title}</div>
        <AudioButton text={text} />
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>{formatNumber(value)}</div>
      <div style={{ marginTop: 6, color }}>
        {arrow} {isFinite(pct) ? Math.abs(Math.round(pct)) : 0}%
      </div>
      {stateAvg !== undefined && stateAvg !== null && (
        <div style={{ marginTop: 6, fontSize: 12 }} title={t('vs_state_avg')}>
          {t('vs_state_avg')}: {vs !== null && isFinite(vs) ? (vs > 0 ? '+' : '') + vs + '%' : '-'}
        </div>
      )}
    </div>
  )
}
