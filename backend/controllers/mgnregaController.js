const DistrictData = require('../models/DistrictData');
const path = require('path');
const fs = require('fs');


function loadDistricts() {
  try {
    const filePath = path.join(__dirname, '../utils/districts.json');
    const rawData = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(rawData);
  } catch (error) {
    console.error('Error loading districts.json:', error);
    return [];
  }
}

function setCache(res) {
  if (process.env.NODE_ENV === 'production') {
    res.set('Cache-Control', 'public, max-age=3600'); 
  } else {
    
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
  }
}

async function getDistricts(req, res) {
  try {
    
    const DISTRICTS = loadDistricts();
    
    
    const allDocs = await DistrictData.find({}).lean();
    
    
    const nameMap = new Map();
    
    
    allDocs.forEach(doc => {
      if (!doc.district_name) return;
      
      
      const normalized = doc.district_name.toLowerCase().trim().replace(/\s+/g, ' ');
      
      if (!nameMap.has(normalized)) {
        nameMap.set(normalized, {
          variants: new Map(),
          total: 0
        });
      }
      
      const entry = nameMap.get(normalized);
      entry.variants.set(doc.district_name, (entry.variants.get(doc.district_name) || 0) + 1);
      entry.total += 1;
    });
    
    
    const uniqueDistricts = [];
    for (const [normalized, data] of nameMap.entries()) {
      let mostCommonVariant = '';
      let highestCount = 0;
      
      data.variants.forEach((count, variant) => {
        if (count > highestCount) {
          highestCount = count;
          mostCommonVariant = variant;
        }
      });
      
      if (mostCommonVariant) {
        uniqueDistricts.push(mostCommonVariant);
      }
    }
    
    // Combine with static list, remove duplicates, and sort
    const unified = Array.from(new Set([...uniqueDistricts, ...DISTRICTS]));
    unified.sort((a, b) => String(a).localeCompare(String(b)));
    
    console.log('Sending districts list with', unified.length, 'districts');
    setCache(res);
    res.json({ districts: unified });
  } catch (e) {
    console.error('Error in getDistricts:', e);
    res.status(500).json({ error: 'server_error' });
  }
}


function toTitleCase(str) {
  if (!str) return '';
  return str.toLowerCase().split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

async function getDistrict(req, res) {
  const name = decodeURIComponent(req.params.name)
  try {
    // Normalize the input name (trim and convert to lowercase for comparison)
    const normalizedInput = name.trim().toLowerCase().replace(/\s+/g, ' ');
    
    // First try to find any matching district (case insensitive, with or without spaces)
    const allDocs = await DistrictData.find({}).lean();
    
    // Find all matching documents with flexible matching
    const matchingDocs = allDocs.filter(doc => {
      const docName = doc.district || '';
      const normalizedDocName = docName.toLowerCase().replace(/\s+/g, ' ');
      
      // Check for exact match (case insensitive, ignoring extra spaces)
      if (normalizedDocName === normalizedInput) return true;
      
      // Check for match without spaces
      if (normalizedDocName.replace(/\s+/g, '') === normalizedInput.replace(/\s+/g, '')) return true;
      
      // Check if either is a substring of the other
      if (normalizedDocName.includes(normalizedInput) || normalizedInput.includes(normalizedDocName)) {
        return true;
      }
      
      return false;
    });
    
    // Group by exact district name to find the most common variant
    const nameCounts = {};
    matchingDocs.forEach(doc => {
      const name = doc.district;
      nameCounts[name] = (nameCounts[name] || 0) + 1;
    });
    
    // Get the most common name variant
    const mostCommonName = Object.entries(nameCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)[0];
    
    // If we found a match, get all documents with that exact name
    let docs = [];
    if (mostCommonName) {
      docs = await DistrictData.find({ 
        district: mostCommonName 
      }).sort({ year: 1, monthNumber: 1 }).lean();
    }
    
    if (!docs.length) {
      // Try to find similar district names for better error reporting
      const similarDistricts = await DistrictData.aggregate([
        {
          $project: {
            district: 1,
            similarity: {
              $indexOfCP: [
                { $toLower: '$district' },
                name.toLowerCase()
              ]
            }
          }
        },
        { $match: { similarity: { $ne: -1 } } },
        { $limit: 5 }
      ]);
      
      setCache(res);
      return res.json({ 
        district: toTitleCase(name),
        error: 'district_not_found',
        suggestions: similarDistricts.map(d => toTitleCase(d.district_name)),
        latest: null, 
        history: [], 
        fromCache: true, 
        state: process.env.STATE || '' 
      });
    }
    
    // Map FY year -> calendar year
    const docsWithDisplayYear = docs.map(d => {
      const displayYear = (d.monthNumber && d.monthNumber <= 3) ? (d.year + 1) : d.year; // Jan–Mar belong to next calendar year
      return { ...d, displayYear };
    });

    // Sort by calendar chronology (oldest -> newest)
    docsWithDisplayYear.sort((a, b) => {
      if (a.displayYear !== b.displayYear) return a.displayYear - b.displayYear;
      return (a.monthNumber || 0) - (b.monthNumber || 0);
    });

    // Build last 12 entries for history with corrected year
    const historyDocs = docsWithDisplayYear.slice(-12);
    const history = historyDocs.map(d => ({
      year: d.displayYear,
      month: d.month,
      monthNumber: d.monthNumber,
      total_work_days: d.total_work_days,
      total_expenditure: d.total_expenditure,
      active_workers: d.active_workers,
      updatedAt: d.updatedAt,
      last_updated: d.updatedAt
    }));

    // Latest is the newest item after sorting
    const latestBase = docsWithDisplayYear[docsWithDisplayYear.length - 1] || null;
    const latest = latestBase ? {
      year: latestBase.displayYear,
      month: latestBase.month,
      monthNumber: latestBase.monthNumber,
      total_work_days: latestBase.total_work_days,
      total_expenditure: latestBase.total_expenditure,
      active_workers: latestBase.active_workers,
      updatedAt: latestBase.updatedAt,
      last_updated: latestBase.updatedAt
    } : null;

    const fromCache = false;
    
    // Get the properly formatted district name from the first document
    const formattedDistrictName = toTitleCase(docs[0].district || name);
    
    setCache(res);
    res.json({ 
      district: formattedDistrictName, 
      latest, 
      history, 
      fromCache, 
      state: docs[0]?.state || 'Rajasthan'
    });
  } catch (e) {
    res.status(500).json({ error: 'server_error' })
  }
}

async function compareDistrict(req, res) {
  const name = decodeURIComponent(req.params.name)
  try {
    const latestDoc = await DistrictData.findOne({ 
      district_name: { $regex: `^${name}$`, $options: 'i' } 
    }).sort({ year: -1, month: -1 }).lean()
    
    if (!latestDoc) {
      setCache(res)
      return res.json({ 
        district: toTitleCase(name), 
        state: process.env.STATE || '', 
        compare: null 
      })
    }
    
    const y = latestDoc.year
    const m = latestDoc.month
    const dv = { 
      total_work_days: latestDoc.total_work_days, 
      total_expenditure: latestDoc.total_expenditure, 
      active_workers: latestDoc.active_workers 
    }
    
    // Get all districts for the same month/year for average calculation
    const monthDocs = await DistrictData.find({ year: y, month: m }).lean()
    const n = monthDocs.length || 1
    
    const sum = monthDocs.reduce((a, d) => {
      a.total_work_days += d.total_work_days
      a.total_expenditure += d.total_expenditure
      a.active_workers += d.active_workers
      return a
    }, { total_work_days: 0, total_expenditure: 0, active_workers: 0 })
    
    const avg = { 
      total_work_days: Math.round(sum.total_work_days / n), 
      total_expenditure: Math.round(sum.total_expenditure / n), 
      active_workers: Math.round(sum.active_workers / n) 
    }
    
    setCache(res)
    res.json({ 
      district: toTitleCase(latestDoc.district_name), 
      state: process.env.STATE || '', 
      month: m, 
      year: y, 
      district_values: dv, 
      state_average: avg 
    })
  } catch (e) {
    console.error('Error in compareDistrict:', e)
    res.status(500).json({ error: 'server_error' })
  }
}

module.exports = { getDistricts, getDistrict, compareDistrict }
