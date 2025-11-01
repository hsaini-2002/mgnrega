const dotenv = require('dotenv')
dotenv.config()
const mongoose = require('mongoose')
const DistrictData = require('../models/DistrictData')
const { fetchDistrictMonthlyData } = require('../utils/fetchData')

async function connectIfNeeded() {
  if (mongoose.connection.readyState === 1) return
  const uri = process.env.MONGO_URI
  if (!uri) throw new Error('missing mongo uri')
  await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true })
}

async function updateAllDistrictData() {
  await connectIfNeeded()
  const state = process.env.STATE || ''
  const records = await fetchDistrictMonthlyData(state)
  if (!Array.isArray(records) || records.length === 0) return
  for (const rec of records) {
    if (!rec.district_name || !rec.year || !rec.month) continue
    await DistrictData.findOneAndUpdate(
      { district_name: rec.district_name, year: rec.year, month: rec.month },
      { district_name: rec.district_name, year: rec.year, month: rec.month, total_work_days: Number(rec.total_work_days || 0), total_expenditure: Number(rec.total_expenditure || 0), active_workers: Number(rec.active_workers || 0), last_updated: new Date(), raw_response: rec.raw_response || {} },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  }
}

if (require.main === module) {
  updateAllDistrictData().then(() => process.exit(0)).catch(() => process.exit(1))
}

module.exports = { updateAllDistrictData }
