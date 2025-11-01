const mongoose = require('mongoose');

const DistrictDataSchema = new mongoose.Schema({
  district: { 
    type: String, 
    required: true,
    uppercase: true,
    trim: true
  },
  month: { 
    type: String, 
    required: true,
    trim: true
  },
  monthNumber: {
    type: Number,
    required: true,
    min: 1,
    max: 12
  },
  year: { 
    type: Number, 
    required: true 
  },
  finyear: {
    type: String,
    trim: true
  },
  total_work_days: { 
    type: Number, 
    default: 0 
  },
  total_expenditure: { 
    type: Number, 
    default: 0 
  },
  active_workers: { 
    type: Number, 
    default: 0 
  },
  state: {
    type: String,
    default: 'Rajasthan'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});


DistrictDataSchema.index({ 
  district: 1, 
  year: 1, 
  month: 1 
}, { 
  unique: true 
});


DistrictDataSchema.index({
  district: 'text',
  state: 'text'
});


DistrictDataSchema.statics.findByDistrict = function(district) {
  return this.find({
    district: new RegExp(`^${district}$`, 'i')
  }).sort({ year: -1, month: -1 });
};

module.exports = mongoose.model('DistrictData', DistrictDataSchema);
