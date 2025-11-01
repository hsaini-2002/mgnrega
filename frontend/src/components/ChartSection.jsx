import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';

// Format large numbers with K, M, B suffixes
const formatYAxis = (tick) => {
  if (tick >= 1000000000) {
    return (tick / 1000000000).toFixed(1) + 'B';
  }
  if (tick >= 1000000) {
    return (tick / 1000000).toFixed(1) + 'M';
  }
  if (tick >= 1000) {
    return (tick / 1000).toFixed(1) + 'K';
  }
  return tick;
};
// Format tooltip values with commas for thousands
const formatTooltipValue = (value, name) => {
  if (name === 'Total Expenditure (₹)') {
    return `₹${value.toLocaleString('en-IN')}`;
  }
  return value.toLocaleString('en-IN');
};

function labelFor(item) {
  const monthNames = {
    'JAN': 'Jan', 'FEB': 'Feb', 'MAR': 'Mar', 'APR': 'Apr', 'MAY': 'May', 'JUN': 'Jun',
    'JUL': 'Jul', 'AUG': 'Aug', 'SEP': 'Sep', 'OCT': 'Oct', 'NOV': 'Nov', 'DEC': 'Dec',
    'JANUARY': 'Jan', 'FEBRUARY': 'Feb', 'MARCH': 'Mar', 'APRIL': 'Apr', 'JUNE': 'Jun',
    'JULY': 'Jul', 'AUGUST': 'Aug', 'SEPTEMBER': 'Sep', 'OCTOBER': 'Oct', 'NOVEMBER': 'Nov', 'DECEMBER': 'Dec'
  };
  
  let month = item.month;
  
  // If month is a number (1-12)
  if (typeof month === 'number') {
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${names[month - 1]} ${item.year}`;
  }
  
  // If month is a string (e.g., 'JAN', 'JANUARY')
  if (typeof month === 'string') {
    const monthUpper = month.toUpperCase();
    if (monthNames[monthUpper]) {
      return `${monthNames[monthUpper]} ${item.year}`;
    }
  }
  
  // Fallback to raw values if format is unexpected
  return `${month || 'N/A'} ${item.year || ''}`.trim();
}

export default function ChartSection({ history }) {
  // Calculate max value for Y-axis domain with 20% padding
  const maxValue = useMemo(() => {
    if (!history || history.length === 0) return 1000;
    const maxWork = Math.max(...history.map(d => d.total_work_days || 0));
    const maxFunds = Math.max(...history.map(d => d.total_expenditure || 0));
    const maxPeople = Math.max(...history.map(d => d.active_workers || 0));
    return Math.max(maxWork, maxFunds / 1000, maxPeople) * 1.2; // Add 20% padding
  }, [history]);

  // Process the data and sort in correct order (oldest to newest)
  const processedData = (history || [])
    .map(d => {
      const monthStr = String(d.month || '').toUpperCase();
      const monthNumber = d.monthNumber || getMonthNumber(monthStr);
      const year = typeof d.year === 'number' ? d.year : parseInt(d.year, 10) || new Date().getFullYear();

      return {
        ...d,
        name: labelFor({ month: monthNumber, year }),
        'Person-Days': d.total_work_days || 0,
        'Total Expenditure (₹)': d.total_expenditure || 0,
        'Active Workers': d.active_workers || 0,
        _year: year,
        _monthNumber: monthNumber
      };
    })
    .filter(d => d._year && d._monthNumber) // keep valid dates only
    .sort((a, b) => {
      if (a._year !== b._year) return a._year - b._year;
      return a._monthNumber - b._monthNumber;
    });

  // Latest is the last item (rightmost after ascending sort)
  const latestDataPoint = processedData[processedData.length - 1] || null;
    
  // Helper function to get month number from month string
  function getMonthNumber(monthStr) {
    if (!monthStr) return 0;
    const monthAbbr = String(monthStr).substring(0, 3).toUpperCase();
    const monthMap = {
      'JAN': 1, 'FEB': 2, 'MAR': 3, 'APR': 4, 'MAY': 5, 'JUN': 6,
      'JUL': 7, 'AUG': 8, 'SEP': 9, 'OCT': 10, 'NOV': 11, 'DEC': 12
    };
    return monthMap[monthAbbr] || 0;
  }

  return (
    <div style={{ 
      background: 'white', 
      borderRadius: 12, 
      padding: '16px 24px', 
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)', 
      marginTop: 16 
    }}>
      <div style={{ width: '100%', height: 400, position: 'relative' }}>
        {/* Latest data indicator */}
        {processedData.length > 0 && (
          <div style={{
            position: 'absolute',
            top: 10,
            right: 10,
            background: '#f8f9fa',
            padding: '4px 8px',
            borderRadius: 4,
            fontSize: 12,
            fontWeight: 500,
            color: '#495057',
            border: '1px solid #e9ecef',
            zIndex: 10
          }}>
            Latest: {latestDataPoint ? `${latestDataPoint.month} ${latestDataPoint.year}` : 'N/A'}
          </div>
        )}
        <ResponsiveContainer>
          <LineChart 
            // Data is sorted oldest -> newest so latest is rightmost
            data={processedData}
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="name" 
              tick={{ fontSize: 12, textAnchor: 'end', angle: -45, height: 50 }}
              height={60}
              interval={0}
              allowDuplicatedCategory={true}
            />
            <YAxis 
              yAxisId="left"
              orientation="left"
              tickFormatter={formatYAxis}
              domain={[0, maxValue]}
              tick={{ fontSize: 12 }}
              width={80}
            />
            <YAxis 
              yAxisId="funds"
              orientation="right"
              tickFormatter={formatYAxis}
              domain={[0, maxValue * 1000]} // Scale for the expenditure values
              tick={{ fontSize: 12 }}
              width={80}
            />
            <Tooltip 
              formatter={(value, name) => [
                formatTooltipValue(value, name),
                name
              ]}
              labelFormatter={(label, payload) => {
                if (!payload || !payload.length) return `Date: ${label}`;
                const d = payload[0].payload || {};
                const monthNum = d._monthNumber || d.monthNumber;
                const year = d._year || d.year;
                if (monthNum && year) {
                  const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
                  const monthLabel = names[Math.max(1, Math.min(12, monthNum)) - 1];
                  return `Date: ${monthLabel} ${year}`;
                }
                return `Date: ${label}`;
              }}
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                border: '1px solid #ccc',
                borderRadius: '4px',
                padding: '10px'
              }}
            />
            <Legend />
            <Line 
              yAxisId="left"
              type="monotone" 
              dataKey="Person-Days" 
              stroke="#8884d8" 
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              name="Person-Days"
            />
            <Line 
              type="monotone" 
              dataKey="Total Expenditure (₹)" 
              stroke="#82ca9d" 
              strokeWidth={2}
              dot={false}
              yAxisId="funds"
              activeDot={{ r: 4 }}
              name="Total Expenditure"
            />
            <Line 
              yAxisId="left"
              type="monotone" 
              dataKey="Active Workers" 
              stroke="#ffc658" 
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              name="Active Workers"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
