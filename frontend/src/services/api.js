import axios from 'axios'

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000'
})

export function fetchDistricts() {
  return api.get('/api/districts').then(r => r.data)
}
export function fetchDistrict(name) {
  return api.get('/api/district/' + encodeURIComponent(name)).then(r => r.data)
}
export function fetchCompare(name) {
  return api.get('/api/compare/' + encodeURIComponent(name)).then(r => r.data)
}
