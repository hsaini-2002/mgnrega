# Our Voice, Our Rights – MGNREGA District Dashboard

## Overview

Our Voice, Our Rights – MGNREGA District Dashboard is a MERN web app that helps citizens quickly understand how MGNREGA is performing in their district. It fetches monthly data from data.gov.in, caches it in MongoDB for reliability, and presents clear, bilingual charts and metric cards with audio support.

## Features

- District-wise MGNREGA data visualization
- Bilingual (English + Hindi) support
- Audio narration for low-literacy users
- Auto-detect district by location
- Works offline via MongoDB caching
- Trend and comparison charts

## Tech Stack

- MongoDB, Express.js, React, Node.js (MERN)
- Recharts for charts
- i18next for translations
- Web Speech API for audio

## System Architecture

- A scheduled job or update script fetches MGNREGA data from data.gov.in and stores it in MongoDB.
- Express API serves district data to the frontend and marks responses as fromCache when applicable.
- React renders district metrics and a month-wise chart. Financial-year logic is applied: Apr–Dec map to the start year; Jan–Mar map to the next year.
- In production, Nginx serves the React build and proxies /api to the Node backend.

## Caching & Reliability

- If the public API is slow or down, the backend returns cached MongoDB data with a fromCache flag.
- Each record carries a last_updated timestamp (from MongoDB) displayed on the dashboard.
- Cache headers are set to balance freshness and performance.

## User Experience & Accessibility

- Clear metric cards and color-coded charts
- Large, touch-friendly UI
- Simple labels: Work Given, Funds Used, People Worked
- Hindi/English toggle with i18next
- Optional audio readout via Web Speech API

## Geolocation Feature

- On load, the app can request the browser’s location and map it to the nearest district center.
- The selected district can always be changed manually via the dropdown.

## How to Run Locally

```bash
git clone <repo_url>
cd mgnrega
cd backend && npm install
cd ../frontend && npm install
npm run dev
```

Open http://localhost:3000

## Environment Variables (.env)

```
PORT=5000
MONGO_URI=<your_connection_string>
DATA_GOV_API=<data_gov_api_endpoint>
STATE=Rajasthan
```

