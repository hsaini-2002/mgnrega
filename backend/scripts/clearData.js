const mongoose = require('mongoose');
require('dotenv').config();

async function clearData() {
  try {
    
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('Connected to MongoDB');
    
    
    const DistrictData = require('../models/DistrictData');
    
    
    const result = await DistrictData.deleteMany({});
    
    console.log(`Deleted ${result.deletedCount} records from the database`);
    
    
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
    
  } catch (error) {
    console.error('Error clearing data:', error);
    process.exit(1);
  }
}

clearData();
