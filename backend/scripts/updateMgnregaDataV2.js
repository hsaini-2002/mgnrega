const axios = require('axios');
const mongoose = require('mongoose');
const DistrictData = require('../models/DistrictData');
require('dotenv').config();

const API_URL = process.env.DATA_GOV_API;
if (!API_URL) throw new Error('Missing DATA_GOV_API environment variable');


const MONTHS = {
  'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'may': 5, 'jun': 6,
  'jul': 7, 'aug': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dec': 12,
  'january': 1, 'february': 2, 'march': 3, 'april': 4, 'june': 6,
  'july': 7, 'august': 8, 'september': 9, 'october': 10, 'november': 11, 'december': 12
};

function getMonthNumber(monthStr) {
  if (!monthStr) return 0;
  const monthAbbr = monthStr.toLowerCase().substring(0, 3);
  return MONTHS[monthAbbr] || 0;
}

async function updateMgnregaData() {
  let client;
  try {
    
    client = await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    
    await mongoose.connection.db.dropCollection('districtdatas');
    console.log('Dropped existing collection');

    
    await DistrictData.init();
    console.log('Recreated collection with schema');

    
    console.log('Fetching data from API...');
    const response = await axios.get(API_URL, {
      timeout: 30000
    });

    const records = response.data.records || [];
    console.log(`Fetched ${records.length} records`);

    
    const operations = [];
    const processedDistricts = new Set();
    let skippedCount = 0;
    
    for (const record of records) {
      try {
        const district = (record.district_name || '').toString().trim();
        if (!district) {
          skippedCount++;
          continue;
        }

        const monthRaw = (record.month || '').toString().trim();
        const finyear = (record.fin_year || '').toString().trim();
        
        if (!monthRaw || !finyear) {
          skippedCount++;
          continue;
        }

        // Parse month and year from finyear (e.g., "2024-2025")
        const yearMatch = finyear.match(/^(\d{4})/);
        if (!yearMatch) {
          skippedCount++;
          continue;
        }
        
        const month = getMonthNumber(monthRaw);
        const year = parseInt(yearMatch[1]);
        
        if (!month) {
          console.warn(`Skipping record with unknown month: ${monthRaw}`);
          skippedCount++;
          continue;
        }
        
        // Calculate workdays (person-days)
        const workdays = Math.max(
          parseInt(record.Persondays_of_Central_Liability_so_far || 0, 10) || 0,
          parseInt(record.Total_Individuals_Worked || 0, 10) || 0 // Ensure workdays >= active workers
        );
        
        // Get active workers
        const active = Math.min(
          parseInt(record.Total_Individuals_Worked || 0, 10) || 0,
          workdays // Ensure active workers don't exceed workdays
        );
        
        
        const expenditure = (parseFloat(record.Total_Exp || 0) * 1e7) || 0;

        
        operations.push({
          updateOne: {
            filter: {
              district: district.toUpperCase(),
              month: monthRaw.toUpperCase(),
              year: year
            },
            update: {
              $set: {
                district: district.toUpperCase(),
                month: monthRaw.toUpperCase(),
                monthNumber: month,
                year,
                finyear,
                total_work_days: workdays,
                active_workers: active,
                total_expenditure: Math.round(expenditure),
                state: 'RAJASTHAN',
                updatedAt: new Date()
              },
              $setOnInsert: {
                createdAt: new Date()
              }
            },
            upsert: true
          }
        });
        
        processedDistricts.add(district.toUpperCase());
        
      } catch (error) {
        console.error('Error processing record:', error.message);
        console.error('Problematic record:', JSON.stringify(record, null, 2));
      }
    }

    console.log(`\nProcessed ${operations.length} operations`);
    console.log(`Skipped ${skippedCount} records due to missing data`);
    
    
    const BATCH_SIZE = 100;
    let processedCount = 0;
    
    while (operations.length > 0) {
      const batch = operations.splice(0, BATCH_SIZE);
      try {
        await DistrictData.bulkWrite(batch, { ordered: false });
        processedCount += batch.length;
        console.log(`Processed batch: ${processedCount}/${processedCount + operations.length}`);
      } catch (error) {
        console.error('Error in bulk write:', error.message);
        
        for (const op of batch) {
          try {
            await DistrictData.bulkWrite([op], { ordered: true });
            processedCount++;
          } catch (singleError) {
            console.error('Error processing single record:', singleError.message);
          }
        }
      }
    }

    
    const totalCount = await DistrictData.countDocuments({});
    console.log(`\nTotal documents in database: ${totalCount}`);
    console.log(`Unique districts: ${processedDistricts.size}`);
    
    
    const kotaData = await DistrictData.find({ district: 'KOTA' })
      .sort({ year: -1, monthNumber: -1 })
      .limit(3);
      
    console.log('\nLatest Kota data:');
    kotaData.forEach(doc => {
      console.log(`- ${doc.month} ${doc.year}: ${doc.total_work_days.toLocaleString()} person-days, ${doc.active_workers.toLocaleString()} workers`);
    });

  } catch (error) {
    console.error('Error:', error.message);
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Headers:', error.response.headers);
      if (error.response.data) {
        console.error('Response Data:', JSON.stringify(error.response.data, null, 2));
      }
    } else if (error.request) {
      console.error('No response received:', error.request);
    }
    throw error;
  } finally {
    if (client) {
      await mongoose.connection.close();
      console.log('\nDisconnected from MongoDB');
    }
  }
}


updateMgnregaData()
  .then(() => console.log('Data update completed successfully'))
  .catch(error => {
    console.error('Data update failed:', error);
    process.exit(1);
  });
