import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const resources = {
  en: {
    translation: {
      app_title: "Our Voice, Our Rights",
      select_district: "Select District",
      auto_detect: "Auto Detect",
      work_given: "Work Given",
      funds_used: "Funds Used",
      people_worked: "People Worked",
      data_from_cache: "Data from cache",
      listen: "Listen",
      language: "Language",
      last_updated: "Last updated",
      vs_state_avg: "vs state avg",
      loading: "Loading",
      no_data: "No data"
    }
  },
  hi: {
    translation: {
      app_title: "हमारी आवाज़, हमारे अधिकार",
      select_district: "जिला चुनें",
      auto_detect: "स्वतः पहचान",
      work_given: "काम दिया गया",
      funds_used: "निधि उपयोग",
      people_worked: "काम करने वाले लोग",
      data_from_cache: "कैश से डेटा",
      listen: "सुनें",
      language: "भाषा",
      last_updated: "अंतिम अपडेट",
      vs_state_avg: "राज्य औसत से",
      no_data: "डेटा उपलब्ध नहीं"
    }
  }
}

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false }
})

export default i18n
