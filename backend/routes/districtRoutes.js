const express = require('express')
const router = express.Router()
const { getDistricts, getDistrict, compareDistrict } = require('../controllers/mgnregaController')

router.get('/districts', getDistricts)
router.get('/district/:name', getDistrict)
router.get('/compare/:name', compareDistrict)

module.exports = router
