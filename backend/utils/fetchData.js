const axios = require('axios')

function parseMonth(v) {
  if (v === undefined || v === null) return null
  if (typeof v === 'number') return v
  const s = String(v).toLowerCase()
  const map = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 }
  const key = s.slice(0, 3)
  return map[key] || null
}

function parseYear(v) {
  if (v === undefined || v === null) return null
  if (typeof v === 'number') return v
  const s = String(v)
  const n = parseInt(s.slice(0, 4))
  if (!isNaN(n)) return n
  const m = s.match(/(20\d{2})/)
  return m ? parseInt(m[1]) : null
}

async function fetchDistrictMonthlyData(state) {
  const url = process.env.DATA_GOV_API
  if (!url) {
    console.error('Error: DATA_GOV_API environment variable is not set')
    return []
  }

  try {
    const sanitized = typeof url === 'string' ? url.replace(/(api-key=)[^&]*/i, '$1***') : url
    console.log('Fetching data from:', sanitized)
    const resp = await axios.get(url, { 
      timeout: 20000,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'MGNREGA-Dashboard/1.0'
      }
    })

    console.log('API Response Status:', resp.status)
    console.log('Content-Type:', resp.headers['content-type'])
    
    
    const responsePreview = JSON.stringify(resp.data).substring(0, 500)
    console.log('Response preview:', responsePreview + (responsePreview.length === 500 ? '...' : ''))
    
    // Handle different response formats
    let records = []
    if (Array.isArray(resp.data)) {
      records = resp.data
    } else if (resp.data && Array.isArray(resp.data.records)) {
      records = resp.data.records
    } else if (resp.data && resp.data.data) {
      records = resp.data.data
    }
    
    console.log(`Found ${records.length} records in response`)
    
    if (records.length === 0) {
      console.warn('No records found in the API response. Please check the API URL and filters.')
      console.log('Full response keys:', Object.keys(resp.data).join(', '))
    } else {
      // Log all available fields from the first record
      console.log('Available fields in the first record:', Object.keys(records[0]).join(', '))
      console.log('Sample record with all fields:', JSON.stringify(records[0], null, 2))
    }
    
    const out = []
    for (const [index, r] of records.entries()) {
      try {
        // Log the first record's structure for debugging
        if (index === 0) {
          console.log('Sample record structure:', JSON.stringify(r, null, 2))
        }
        
        
        const toTitleCase = (str) => {
          if (!str) return '';
          return str.toLowerCase().split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
        };
        
        const district = toTitleCase(r.district_name || r.district);
        const monthRaw = r.month;
        const finyear = r.fin_year || r.finyear;
        
        // Calculate workdays (person-days) - always use Persondays_of_Central_Liability_so_far
        // This represents the total person-days of work provided
        const workdays = Math.max(
          parseInt(r.Persondays_of_Central_Liability_so_far || 0, 10),
          parseInt(r.Total_Individuals_Worked || 0, 10) // Ensure workdays >= active workers
        );
        
        // Get expenditure (in crores, so we'll multiply by 1e7 to convert to rupees)
        const expenditure = parseFloat(r.Total_Exp || 0) * 1e7;
        
        
        const active = Math.min(
          parseInt(r.Total_Individuals_Worked || 0, 10),
          workdays 
        );
        
        
        if (district && district.toLowerCase() === 'kota') {
          console.log('Kota District Data (Processed):', {
            district,
            workdays,
            active,
            month: monthRaw,
            year: finyear,
            calculated: {
              avgDaysPerWorker: workdays / Math.max(1, active)
            },
            raw: {
              Persondays_of_Central_Liability_so_far: r.Persondays_of_Central_Liability_so_far,
              Total_Individuals_Worked: r.Total_Individuals_Worked,
              Total_Households_Worked: r.Total_Households_Worked,
              Average_days_of_employment_provided_per_Household: r.Average_days_of_employment_provided_per_Household,
              Total_No_of_Active_Workers: r.Total_No_of_Active_Workers,
              Total_No_of_Workers: r.Total_No_of_Workers
            }
          });
        }
        
        const month = parseMonth(monthRaw)
        const year = typeof finyear === 'number' ? finyear : parseYear(finyear)
        
        if (!district || !month || !year) {
          console.log('Skipping record - missing required fields:', { 
            district, 
            month: { raw: monthRaw, parsed: month },
            year: { raw: finyear, parsed: year }
          })
          continue
        }
        
        const record = { 
          district_name: String(district).trim(),
          year,
          month,
          total_work_days: Math.max(0, Number(workdays) || 0),
          total_expenditure: Math.max(0, Number(expenditure) || 0),
          active_workers: Math.max(0, Number(active) || 0),
          last_updated: new Date(),
          raw_response: r
        }
        
        out.push(record)
        
      } catch (recordError) {
        console.error(`Error processing record ${index}:`, recordError)
        console.error('Problematic record:', JSON.stringify(r, null, 2))
      }
    }
    
    console.log(`Successfully processed ${out.length} valid records out of ${records.length} total records`)
    
    if (out.length === 0 && records.length > 0) {
      console.warn('No valid records were processed. This might indicate a parsing issue.')
      console.log('Sample of unprocessed record:', JSON.stringify(records[0], null, 2))
    }
    
    return out
    
  } catch (e) {
    console.error('Error in fetchDistrictMonthlyData:', e.message)
    if (e.response) {
      console.error('Response status:', e.response.status)
      console.error('Response headers:', e.response.headers)
      if (e.response.data) {
        try {
          console.error('Response data:', JSON.stringify(e.response.data, null, 2))
        } catch (parseError) {
          console.error('Response data (raw):', e.response.data)
        }
      }
    } else if (e.request) {
      console.error('No response received. Request details:', {
        url: e.config?.url,
        method: e.config?.method,
        headers: e.config?.headers
      })
    } else {
      console.error('Error details:', e)
    }
    return []
  }
}

module.exports = { fetchDistrictMonthlyData }
