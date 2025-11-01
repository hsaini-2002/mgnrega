import React from 'react'
import { useTranslation } from 'react-i18next'

export default function LanguageToggle() {
  const { i18n } = useTranslation()
  const isHindi = i18n.language === 'hi'
  function toggle() {
    i18n.changeLanguage(isHindi ? 'en' : 'hi')
  }
  return (
    <button onClick={toggle} style={{ fontSize: 16, padding: '8px 12px' }}>
      {isHindi ? 'EN' : 'हिं'}
    </button>
  )
}
