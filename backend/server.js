const express = require('express')
const dotenv = require('dotenv')
dotenv.config()
const mongoose = require('mongoose')
const cors = require('cors')
const cron = require('node-cron')
const districtRoutes = require('./routes/districtRoutes')
const { updateAllDistrictData } = require('./cron/updateData')

const app = express()
app.use(cors())
app.use(express.json())

const port = process.env.PORT || 5000
const mongoUri = process.env.MONGO_URI

mongoose.set('strictQuery', true)
mongoose
  .connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => {})
  .catch(() => {})

app.use('/api', districtRoutes)

app.get('/', (req, res) => {
  res.send('ok')
})

cron.schedule('0 */6 * * *', async () => {
  try {
    await updateAllDistrictData()
  } catch (e) {}
})

app.listen(port, () => {})
