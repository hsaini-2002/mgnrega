import React from 'react'
import { useTranslation } from 'react-i18next'

export default function AudioButton({ text }) {
  const { i18n, t } = useTranslation()
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window
  function speak() {
    if (!canSpeak) return
    const u = new SpeechSynthesisUtterance(text)
    u.lang = i18n.language === 'hi' ? 'hi-IN' : 'en-IN'
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
  }
  return (
    <button onClick={speak} disabled={!canSpeak} style={{ fontSize: 16, padding: '6px 10px' }} title={t('listen')}>
      🔊
    </button>
  )
}
