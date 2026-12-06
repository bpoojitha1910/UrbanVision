# UrbanVision – AI-Powered Urban Intelligence Platform

**SIH26124 | Smart Automation**

## Overview
UrbanVision is an AI-powered urban monitoring platform that uses public transport buses as mobile sensing units to identify road conditions, traffic congestion and potential safety hazards. It provides a centralized dashboard for monitoring incidents, visualizing affected locations and analysing urban data.

## Problem Statement
Traditional urban monitoring relies on fixed CCTV cameras, manual road inspections and citizen complaints. These methods can delay the identification of road damage, traffic congestion and unsafe road conditions.

UrbanVision aims to use bus-mounted cameras and intelligent data analysis to improve urban monitoring and support faster decision-making by city authorities.

## Key Features

- **Dashboard:** Displays incident statistics, severity distribution and recent reports.
- **Live Detection:** Supports road image and video uploads for inspection.
- **Incident Management:** Allows users to view, search, filter, update and delete incident records.
- **Live City Operations:** Provides map-based visualization of bus locations, routes and reported incidents.
- **Fleet Monitoring:** Displays bus details, locations, routes and estimated arrival information.
- **Analytics:** Visualizes incident categories, severity and available urban monitoring statistics.

## Technology Stack

- React
- Vite
- JavaScript
- CSS
- CSV Dataset
- Leaflet / React Leaflet (if integrated)

## Project Structure

```text
UrbanVision/
├── public/
├── src/
│   ├── data/
│   │   └── road_incidents.csv
│   ├── App.jsx
│   ├── App.css
│   └── main.jsx
├── package.json
└── README.md
```

## Installation and Setup

1. Clone the repository:

```bash
git clone <your-github-repository-url>
```

2. Navigate to the project folder:

```bash
cd urbanvision
```

3. Install dependencies:

```bash
npm install
```

4. Start the development server:

```bash
npm run dev
```

5. Open the local URL displayed in the terminal.

## Current Prototype Status

The current prototype includes an interactive dashboard, media upload interface, incident management, sample incident dataset, fleet monitoring interface, map-based visualization and basic analytics.

AI-based automatic road damage detection, real-time vehicle tracking, advanced traffic analysis and number plate recognition are planned enhancements.

**Note:** Sample incident and fleet information is used for demonstration and does not represent verified live city data.

## Future Enhancements

- Integration of YOLO for automated road damage and vehicle detection.
- OpenCV-based video processing.
- Vehicle classification and traffic density estimation.
- Pedestrian safety monitoring.
- Number plate recognition.
- Real-time GPS-based fleet tracking.
- Traffic congestion heatmaps and advanced analytics.
- Backend and database integration for persistent data storage.

## Objective

To develop a centralized urban intelligence platform that uses public transport fleets to improve road monitoring, traffic management and public safety.
