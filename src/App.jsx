import React, { useState } from "react";
import "./App.css";
import sampleCSV from "./data/road_incidents.csv?raw";
import { MapContainer, TileLayer, CircleMarker, Polyline, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(",").map((h) => h.trim());

  return lines.slice(1).map((line) => {
    const values = line.split(",");
    const row = {};

    headers.forEach((header, index) => {
      row[header] = values[index]?.trim() || "";
    });

    return row;
  });
}

const navItems = [
  { name: "Dashboard", icon: "▦" },
  { name: "Live Detection", icon: "◉" },
  { name: "Live City Operations", icon: "⌖" },
  { name: "Incidents", icon: "⚑" },
  { name: "Analytics", icon: "▥" },
];

const fleetBuses = [
  {
    id: "BUS-101",
    location: "MG Road",
    nextStop: "Trinity Metro Station",
    arrival: 4,
    speed: 28,
    lastInspection: "10:42 AM",
    position: [12.9758, 77.6068],
    route: [
      [12.9716, 77.5946],
      [12.9758, 77.6068],
      [12.9784, 77.6408],
    ],
  },
  {
    id: "BUS-102",
    location: "Indiranagar",
    nextStop: "CMH Road",
    arrival: 8,
    speed: 22,
    lastInspection: "10:28 AM",
    position: [12.9784, 77.6408],
    route: [
      [12.925, 77.5838],
      [12.9784, 77.6408],
      [12.985, 77.650],
    ],
  },
  {
    id: "BUS-103",
    location: "Koramangala",
    nextStop: "Forum Mall",
    arrival: 3,
    speed: 31,
    lastInspection: "10:15 AM",
    position: [12.9352, 77.6245],
    route: [
      [12.9177, 77.6233],
      [12.9352, 77.6245],
      [12.946, 77.630],
    ],
  },
  {
    id: "BUS-104",
    location: "Whitefield",
    nextStop: "Hope Farm",
    arrival: 6,
    speed: 25,
    lastInspection: "10:08 AM",
    position: [12.9698, 77.7499],
    route: [
      [12.9591, 77.6971],
      [12.9698, 77.7499],
      [12.985, 77.760],
    ],
  },
  {
    id: "BUS-105",
    location: "Hebbal",
    nextStop: "Hebbal Flyover",
    arrival: 5,
    speed: 19,
    lastInspection: "9:45 AM",
    position: [13.0358, 77.597],
    route: [
      [12.9767, 77.5713],
      [13.0358, 77.597],
      [13.045, 77.600],
    ],
  },
];

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [incidents, setIncidents] = useState(() => parseCSV(sampleCSV));
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [video, setVideo] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [issueType, setIssueType] = useState("Pothole");
  const [inspectionSeverity, setInspectionSeverity] = useState("Medium");
  const [inspectionLocation, setInspectionLocation] = useState("");
  const [inspectionNotes, setInspectionNotes] = useState("");
  const [capturedFrames, setCapturedFrames] = useState([]);
  const [inspectionHistory, setInspectionHistory] = useState([]);
  const [mediaMode, setMediaMode] = useState("photo");
  const [submitting, setSubmitting] = useState(false);

  const [selectedBus, setSelectedBus] = useState("BUS-101");
  const [showBusPins, setShowBusPins] = useState(true);
  const [showIncidentPins, setShowIncidentPins] = useState(true);

  const total = incidents.length;
  const high = incidents.filter((i) => i.severity === "High").length;
  const resolved = incidents.filter((i) => i.status === "Resolved").length;
  const pending = incidents.filter((i) => i.status === "Pending").length;

  const roadDefects = incidents.filter((i) =>
    ["Pothole", "Road Crack"].includes(i.type)
  ).length;

  const traffic = incidents.filter((i) =>
    i.type.toLowerCase().includes("traffic")
  ).length;

  function importDataset(file) {
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const records = parseCSV(event.target.result);

        if (!records.length || !records[0].id || !records[0].type) {
          alert("Invalid CSV format. Please use the UrbanVision dataset format.");
          return;
        }

        setIncidents(records);
        setFilter("All");
        setSearchTerm("");
        setActivePage("Incidents");
      } catch {
        alert("Could not read this dataset.");
      }
    };

    reader.readAsText(file);
  }

  function updateStatus(item) {
    const nextStatus =
      item.status === "Pending"
        ? "In Progress"
        : item.status === "In Progress"
        ? "Resolved"
        : "Pending";

    const updated = { ...item, status: nextStatus };
  
    setIncidents((previous) =>
      previous.map((i) => (i.id === item.id ? updated : i))
    );

    setSelectedIncident(updated);
  }

  function deleteIncident(id) {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this incident?"
  );

  if (!confirmDelete) return;

  setIncidents((previous) =>
    previous.filter((item) => item.id !== id)
  );

  if (selectedIncident?.id === id) {
    setSelectedIncident(null);
  }
}

  function captureVideoFrame() {
  const player = document.getElementById("inspection-video");

  if (!player || !player.videoWidth) {
    alert("Please load a video first.");
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.width = player.videoWidth;
  canvas.height = player.videoHeight;

  const ctx = canvas.getContext("2d");
  ctx.drawImage(player, 0, 0, canvas.width, canvas.height);

  const frame = canvas.toDataURL("image/jpeg", 0.7);

  setCapturedFrames((previous) => [
    ...previous,
    {
      id: Date.now(),
      time: player.currentTime.toFixed(2),
      image: frame,
    },
  ]);
}

function removeFrame(id) {
  setCapturedFrames((previous) =>
    previous.filter((frame) => frame.id !== id)
  );
}

function submitInspection() {
  if (mediaMode === "photo" && !photo) {
    alert("Please upload a photo first.");
    return;
  }

  if (mediaMode === "video" && !video) {
    alert("Please upload a video first.");
    return;
  }

  if (!inspectionLocation.trim()) {
    alert("Please enter the location.");
    return;
  }

  setSubmitting(true);

  const newIncident = {
    id: `INC-${Date.now().toString().slice(-6)}`,
    type: issueType,
    location: inspectionLocation,
    severity: inspectionSeverity,
    status: "Pending",
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    confidence: "N/A",
    busId: "UPLOAD",
    lat: "",
    lng: "",
  };

  setIncidents((previous) => [newIncident, ...previous]);

  setInspectionHistory((previous) => [
    {
      id: newIncident.id,
      type: issueType,
      location: inspectionLocation,
      severity: inspectionSeverity,
      media: mediaMode,
      notes: inspectionNotes,
      frames: capturedFrames.length,
      time: newIncident.time,
    },
    ...previous,
  ]);

  setSubmitting(false);
  setActivePage("Incidents");

  alert("Inspection submitted! A new incident has been added.");

  setPhoto(null);
  setVideo(null);
  setCapturedFrames([]);
  setInspectionNotes("");
  setInspectionLocation("");
}

  function filteredData() {
    return incidents.filter((item) => {
      const matchesFilter =
        filter === "All" || item.status === filter;

      const text = `${item.id} ${item.type} ${item.location} ${item.severity} ${item.status} ${item.busId}`.toLowerCase();

      return matchesFilter && text.includes(searchTerm.toLowerCase());
    });
  }

  
function renderTable(data) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Type</th>
            <th>Location</th>
            <th>Severity</th>
            <th>Status</th>
            <th>Confidence</th>
            <th>Bus</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {data.map((item) => (
            <tr
              key={item.id}
              className="clickable-row"
              onClick={() => setSelectedIncident(item)}
            >
              <td className="id-cell">{item.id}</td>
              <td>{item.type}</td>
              <td>{item.location}</td>
              <td>
                <span className={`severity ${item.severity.toLowerCase()}`}>
                  {item.severity}
                </span>
              </td>
              <td>
                <span className={`status ${item.status.toLowerCase().replace(" ", "-")}`}>
                  {item.status}
                </span>
              </td>
              <td>{item.confidence}%</td>
              <td>{item.busId}</td>
              <td>
                <button
                  className="table-delete-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteIncident(item.id);
                  }}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {data.length === 0 && (
        <p className="empty-search">No records found.</p>
      )}
    </div>
  );
}


  function statCard(label, value, icon, color, description) {
    return (
      <div className="stat-card">
        <div className="stat-top">
          <span>{label}</span>
          <div className={`stat-icon ${color}`}>{icon}</div>
        </div>
        <h2>{value}</h2>
        <div className="stat-bottom">{description}</div>
      </div>
    );
  }

  function renderDashboard() {
    const categories = [...new Set(incidents.map((i) => i.type))];

    return (
      <>
        <div className="welcome-row">
          <div>
            <h2>City overview</h2>
            <p>Live overview of incidents collected from the mobile fleet.</p>
          </div>

          <label className="outline-button dataset-button">
            ⇧ Import dataset
            <input
              type="file"
              accept=".csv"
              hidden
              onChange={(e) => importDataset(e.target.files[0])}
            />
          </label>
        </div>

        <div className="stats-grid">
          {statCard("Total Incidents", total, "⚑", "blue", "Dataset records")}
          {statCard("Road Defects", roadDefects, "⌁", "orange", "Potholes and cracks")}
          {statCard("Traffic Alerts", traffic, "⇄", "purple", "Traffic reports")}
          {statCard("Resolved Cases", resolved, "✓", "green", "Resolved records")}
        </div>

        <div className="dashboard-grid">
          <div className="panel">
            <div className="panel-heading">
              <div>
                <h3>Incident overview</h3>
                <p>Severity distribution in dataset</p>
              </div>
            </div>

            <div className="category-chart">
              {["High", "Medium", "Low"].map((level) => {
                const count = incidents.filter(
                  (i) => i.severity === level
                ).length;

                const percentage = total ? (count / total) * 100 : 0;

                return (
                  <div className="bar-row" key={level}>
                    <span className="bar-label">{level}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${percentage}%`,
                          background:
                            level === "High"
                              ? "#EF4444"
                              : level === "Medium"
                              ? "#F59E0B"
                              : "#14B8A6",
                        }}
                      />
                    </div>
                    <span className="bar-value">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel">
            <div className="panel-heading">
              <div>
                <h3>Case status</h3>
                <p>Current dataset status</p>
              </div>
            </div>

            <div className="category-chart">
              {["Pending", "In Progress", "Resolved"].map((status) => {
                const count = incidents.filter(
                  (i) => i.status === status
                ).length;

                return (
                  <div className="bar-row" key={status}>
                    <span className="bar-label">{status}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${total ? (count / total) * 100 : 0}%`,
                          background:
                            status === "Pending"
                              ? "#F59E0B"
                              : status === "In Progress"
                              ? "#3B82F6"
                              : "#22C55E",
                        }}
                      />
                    </div>
                    <span className="bar-value">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="panel table-panel">
          <div className="panel-heading">
            <div>
              <h3>Latest incidents</h3>
              <p>Click a row to inspect a record</p>
            </div>

            <button
              className="outline-button"
              onClick={() => setActivePage("Incidents")}
            >
              View all →
            </button>
          </div>

          {renderTable(incidents.slice(0, 5))}
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Dataset categories</h3>
              <p>Incident types found in the uploaded data</p>
            </div>
          </div>

          <div className="category-chart">
            {categories.map((category) => {
              const count = incidents.filter(
                (i) => i.type === category
              ).length;

              return (
                <div className="bar-row" key={category}>
                  <span className="bar-label">{category}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${total ? (count / total) * 100 : 0}%`,
                        background: "#14B8A6",
                      }}
                    />
                  </div>
                  <span className="bar-value">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </>
    );
  }

  
function renderMap() {
  const activeBus = fleetBuses.find((bus) => bus.id === selectedBus);

  return (
    <>
      <div className="welcome-row">
        <div>
          <h2>Live City Operations</h2>
          <p>Monitor fleet movement, routes and reported road incidents.</p>
        </div>
        <span className="live-indicator">● DEMO LIVE DATA</span>
      </div>

      <div className="stats-grid">
        {statCard("Active Buses", fleetBuses.length, "▤", "blue", "Sample fleet")}
        {statCard("Road Incidents", incidents.length, "⚑", "orange", "Reported records")}
        {statCard("High Priority", high, "!", "purple", "High severity")}
        {statCard(
          "Areas Covered",
          [...new Set(incidents.map((i) => i.location))].length,
          "⌖",
          "green",
          "Unique locations"
        )}
      </div>

      <div className="operations-layout">
        <div className="panel operations-map-panel">
          <div className="panel-heading">
            <div>
              <h3>Bengaluru Operations Map</h3>
              <p>Select a bus or incident marker to inspect it</p>
            </div>
          </div>

          <div className="map-controls">
            <label>
              <input
                type="checkbox"
                checked={showBusPins}
                onChange={(e) => setShowBusPins(e.target.checked)}
              />
              Bus locations
            </label>

            <label>
              <input
                type="checkbox"
                checked={showIncidentPins}
                onChange={(e) => setShowIncidentPins(e.target.checked)}
              />
              Incident locations
            </label>
          </div>

          <div className="operations-map">
            <MapContainer
              center={[12.9716, 77.5946]}
              zoom={11}
              scrollWheelZoom={true}
              style={{ height: "500px", width: "100%" }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {showBusPins &&
                fleetBuses.map((bus) => (
                  <React.Fragment key={bus.id}>
                    <Polyline
                      positions={bus.route}
                      pathOptions={{
                        color: selectedBus === bus.id ? "#0d9488" : "#94a3b8",
                        weight: selectedBus === bus.id ? 5 : 3,
                        opacity: 0.8,
                      }}
                    />

                    <CircleMarker
                      center={bus.position}
                      radius={selectedBus === bus.id ? 11 : 8}
                      pathOptions={{
                        color: "#ffffff",
                        weight: 2,
                        fillColor: selectedBus === bus.id ? "#0d9488" : "#2563eb",
                        fillOpacity: 1,
                      }}
                      eventHandlers={{
                        click: () => setSelectedBus(bus.id),
                      }}
                    >
                      <Popup>
                        <strong>{bus.id}</strong>
                        <br />
                        Current area: {bus.location}
                        <br />
                        Next stop: {bus.nextStop}
                        <br />
                        Arrival: {bus.arrival} min
                        <br />
                        Speed: {bus.speed} km/h
                      </Popup>
                    </CircleMarker>
                  </React.Fragment>
                ))}

              {showIncidentPins &&
                incidents.map((incident) => {
                  const lat = Number(incident.lat);
                  const lng = Number(incident.lng);

                  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng) {
                    return null;
                  }

                  return (
                    <CircleMarker
                      key={incident.id}
                      center={[lat, lng]}
                      radius={7}
                      pathOptions={{
                        color: "#ffffff",
                        weight: 2,
                        fillColor:
                          incident.severity === "High"
                            ? "#ef4444"
                            : incident.severity === "Medium"
                            ? "#f59e0b"
                            : "#14b8a6",
                        fillOpacity: 0.95,
                      }}
                    >
                      <Popup>
                        <strong>{incident.id}</strong>
                        <br />
                        {incident.type}
                        <br />
                        {incident.location}
                        <br />
                        Severity: {incident.severity}
                        <br />
                        Status: {incident.status}
                      </Popup>
                    </CircleMarker>
                  );
                })}
            </MapContainer>
          </div>

          <div className="map-legend">
            <span><i className="legend-dot bus-dot"></i> Buses</span>
            <span><i className="legend-dot high-dot"></i> High severity</span>
            <span><i className="legend-dot medium-dot"></i> Medium severity</span>
            <span><i className="legend-dot low-dot"></i> Low severity</span>
          </div>
        </div>

        <div className="operations-side">
          <div className="panel">
            <div className="panel-heading">
              <div>
                <h3>Fleet status</h3>
                <p>Select a bus to inspect its details</p>
              </div>
            </div>

            <div className="bus-list">
              {fleetBuses.map((bus) => {
                const reports = incidents.filter(
                  (incident) => incident.busId === bus.id
                );

                return (
                  <button
                    key={bus.id}
                    className={`bus-item ${selectedBus === bus.id ? "selected-bus" : ""}`}
                    onClick={() => setSelectedBus(bus.id)}
                  >
                    <div className="bus-item-top">
                      <strong>{bus.id}</strong>
                      <span className="bus-online">● Active</span>
                    </div>
                    <span>{bus.location}</span>
                    <small>{reports.length} incident reports</small>
                  </button>
                );
              })}
            </div>
          </div>

          {activeBus && (
            <div className="panel bus-details">
              <div className="panel-heading">
                <div>
                  <h3>{activeBus.id}</h3>
                  <p>Selected bus information</p>
                </div>
                <span className="bus-online">● Active</span>
              </div>

              <div className="bus-detail-row">
                <span>Current location</span>
                <strong>{activeBus.location}</strong>
              </div>

              <div className="bus-detail-row">
                <span>Next stop</span>
                <strong>{activeBus.nextStop}</strong>
              </div>

              <div className="bus-detail-row">
                <span>Estimated arrival</span>
                <strong className="arrival-time">{activeBus.arrival} min</strong>
              </div>

              <div className="bus-detail-row">
                <span>Average speed</span>
                <strong>{activeBus.speed} km/h</strong>
              </div>

              <div className="bus-detail-row">
                <span>Last inspection</span>
                <strong>{activeBus.lastInspection}</strong>
              </div>

              <div className="bus-detail-row">
                <span>Incident reports</span>
                <strong>
                  {incidents.filter((i) => i.busId === activeBus.id).length}
                </strong>
              </div>

              <button
                className="primary-button bus-view-button"
                onClick={() => {
                  setSearchTerm(activeBus.id);
                  setActivePage("Incidents");
                }}
              >
                View bus incidents →
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}


  function renderIncidents() {
    return (
      <>
        <div className="welcome-row">
          <div>
            <h2>Incident management</h2>
            <p>Search, filter and update dataset records.</p>
          </div>

          <label className="outline-button dataset-button">
            ⇧ Upload CSV
            <input
              type="file"
              accept=".csv"
              hidden
              onChange={(e) => importDataset(e.target.files[0])}
            />
          </label>
        </div>

        <div className="stats-grid">
          {statCard("Total", total, "⚑", "blue", "All records")}
          {statCard("High severity", high, "!", "orange", "Needs attention")}
          {statCard("Pending", pending, "◷", "purple", "Awaiting action")}
          {statCard("Resolved", resolved, "✓", "green", "Completed")}
        </div>

        <div className="panel table-panel">
          <div className="panel-heading">
            <div>
              <h3>Incident records</h3>
              <p>{filteredData().length} matching records</p>
            </div>
          </div>

          <div className="filter-row">
            {["All", "Pending", "In Progress", "Resolved"].map((f) => (
              <button
                key={f}
                className={`filter-chip ${filter === f ? "active" : ""}`}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>

          {renderTable(filteredData())}
        </div>
      </>
    );
  }

  function renderFleet() {
    const buses = [...new Set(incidents.map((i) => i.busId))];

    return (
      <>
        <div className="welcome-row">
          <div>
            <h2>Fleet monitoring</h2>
            <p>Buses identified in the dataset.</p>
          </div>
        </div>

        <div className="stats-grid">
          {statCard("Buses", buses.length, "▤", "blue", "Unique bus IDs")}
          {statCard("Records", total, "⚑", "green", "Fleet observations")}
          {statCard("Locations", [...new Set(incidents.map((i) => i.location))].length, "⌖", "purple", "Unique areas")}
          {statCard("High alerts", high, "!", "orange", "High severity")}
        </div>

        <div className="panel table-panel">
          <div className="panel-heading">
            <div>
              <h3>Bus activity</h3>
              <p>Incident reports per bus</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bus ID</th>
                  <th>Reports</th>
                  <th>High severity</th>
                  <th>Locations visited</th>
                </tr>
              </thead>
              <tbody>
                {buses.map((bus) => {
                  const records = incidents.filter((i) => i.busId === bus);

                  return (
                    <tr key={bus}>
                      <td className="id-cell">{bus}</td>
                      <td>{records.length}</td>
                      <td>{records.filter((i) => i.severity === "High").length}</td>
                      <td>{[...new Set(records.map((i) => i.location))].join(", ")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  function renderAnalytics() {
    const categories = [...new Set(incidents.map((i) => i.type))];

    return (
      <>
        <div className="welcome-row">
          <div>
            <h2>Analytics</h2>
            <p>Calculated directly from the currently loaded dataset.</p>
          </div>
        </div>

        <div className="stats-grid">
          {statCard("Records", total, "▦", "blue", "Dataset size")}
          {statCard("High", high, "!", "orange", "High severity")}
          {statCard("Resolved", resolved, "✓", "green", "Resolved records")}
          {statCard("Resolution rate", total ? `${((resolved / total) * 100).toFixed(1)}%` : "0%", "↗", "purple", "Resolved / total")}
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Category analytics</h3>
              <p>Counts by incident category</p>
            </div>
          </div>

          <div className="category-chart">
            {categories.map((category) => {
              const count = incidents.filter(
                (i) => i.type === category
              ).length;

              return (
                <div className="bar-row" key={category}>
                  <span className="bar-label">{category}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${total ? (count / total) * 100 : 0}%`,
                        background: "#14B8A6",
                      }}
                    />
                  </div>
                  <span className="bar-value">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Severity analytics</h3>
              <p>Percentage of incidents per severity</p>
            </div>
          </div>

          <div className="category-chart">
            {["High", "Medium", "Low"].map((level) => {
              const count = incidents.filter(
                (i) => i.severity === level
              ).length;

              return (
                <div className="bar-row" key={level}>
                  <span className="bar-label">{level}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${total ? (count / total) * 100 : 0}%`,
                        background:
                          level === "High"
                            ? "#EF4444"
                            : level === "Medium"
                            ? "#F59E0B"
                            : "#14B8A6",
                      }}
                    />
                  </div>
                  <span className="bar-value">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </>
    );
  }


function renderDetection() {
  return (
    <>
      <div className="welcome-row">
        <div>
          <h2>Inspection Lab</h2>
          <p>Upload road media and create an urban incident report.</p>
        </div>
      </div>

      <div className="inspection-tabs">
        <button
          className={mediaMode === "photo" ? "inspection-tab active" : "inspection-tab"}
          onClick={() => setMediaMode("photo")}
        >
          ▧ Photo Inspection
        </button>

        <button
          className={mediaMode === "video" ? "inspection-tab active" : "inspection-tab"}
          onClick={() => setMediaMode("video")}
        >
          ◉ Video Inspection
        </button>
      </div>

      <div className="panel inspection-panel">
        <div className="inspection-upload">
          {mediaMode === "photo" ? (
            <>
              <h3>Road image inspection</h3>
              <p>Upload an image of road infrastructure for review.</p>

              <label className="primary-button inspection-select">
                Choose image
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setPhoto(URL.createObjectURL(file));
                  }}
                />
              </label>

              {photo && (
                <div className="media-preview">
                  <img src={photo} alt="Uploaded road inspection" />
                  <button
                    className="outline-button"
                    onClick={() => setPhoto(null)}
                  >
                    Remove image
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <h3>Road video inspection</h3>
              <p>Upload footage and capture frames for inspection.</p>

              <label className="primary-button inspection-select">
                Choose video
                <input
                  type="file"
                  accept="video/*"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setVideo(URL.createObjectURL(file));
                      setCapturedFrames([]);
                    }
                  }}
                />
              </label>

              {video && (
                <div className="media-preview">
                  <video
                    id="inspection-video"
                    src={video}
                    controls
                  />

                  <button
                    className="primary-button frame-button"
                    onClick={captureVideoFrame}
                  >
                    Capture current frame
                  </button>

                  <p>
                    Pause or seek to a frame in the video and capture
                    it for your report.
                  </p>
                </div>
              )}

              {capturedFrames.length > 0 && (
                <div className="captured-section">
                  <h4>Captured frames ({capturedFrames.length})</h4>

                  <div className="frame-grid">
                    {capturedFrames.map((frame) => (
                      <div className="frame-card" key={frame.id}>
                        <img src={frame.image} alt="Captured video frame" />
                        <span>{frame.time}s</span>
                        <button
                          onClick={() => removeFrame(frame.id)}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="inspection-form">
          <h3>Incident details</h3>
          <p>Fill in the information for the inspection report.</p>

          <div className="inspection-fields">
            <div className="inspection-field">
              <label>Issue category</label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
              >
                <option>Pothole</option>
                <option>Road Crack</option>
                <option>Waterlogging</option>
                <option>Damaged Signboard</option>
                <option>Traffic Congestion</option>
                <option>Road Obstruction</option>
                <option>Other</option>
              </select>
            </div>

            <div className="inspection-field">
              <label>Severity</label>
              <select
                value={inspectionSeverity}
                onChange={(e) => setInspectionSeverity(e.target.value)}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </div>

            <div className="inspection-field full-field">
              <label>Location</label>
              <input
                type="text"
                placeholder="e.g. MG Road, Bengaluru"
                value={inspectionLocation}
                onChange={(e) => setInspectionLocation(e.target.value)}
              />
            </div>

            <div className="inspection-field full-field">
              <label>Inspection notes</label>
              <textarea
                rows="4"
                placeholder="Describe the road issue, nearby landmark or observations..."
                value={inspectionNotes}
                onChange={(e) => setInspectionNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="inspection-notice">
            <strong>Current mode: Manual inspection</strong>
            <span>
              The report is based on the category and severity you
              select. Automatic AI detection is not connected yet.
            </span>
          </div>

          <button
            className="primary-button submit-inspection"
            disabled={submitting}
            onClick={submitInspection}
          >
            {submitting ? "Submitting..." : "Submit inspection →"}
          </button>
        </div>
      </div>

      {inspectionHistory.length > 0 && (
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Recent inspection submissions</h3>
              <p>Your submissions in this session</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Report ID</th>
                  <th>Type</th>
                  <th>Location</th>
                  <th>Severity</th>
                  <th>Media</th>
                  <th>Frames</th>
                </tr>
              </thead>

              <tbody>
                {inspectionHistory.map((report) => (
                  <tr key={report.id}>
                    <td className="id-cell">{report.id}</td>
                    <td>{report.type}</td>
                    <td>{report.location}</td>
                    <td>{report.severity}</td>
                    <td>{report.media}</td>
                    <td>{report.frames}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}


  function pageContent() {
  switch (activePage) {
    case "Dashboard":
      return renderDashboard();
    case "Live Detection":
      return renderDetection();
    case "Live City Operations":
      return renderMap();
    case "Incidents":
      return renderIncidents();
    case "Analytics":
      return renderAnalytics();
    default:
      return renderDashboard();
  }
}

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">U</div>
          <div>
            <h1>UrbanVision</h1>
            <span>URBAN INTELLIGENCE</span>
          </div>
        </div>

        <div className="sidebar-label">MENU</div>

        <nav>
          {navItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? "selected" : ""}`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="profile">
          <div className="avatar">UV</div>
          <div>
            <strong>UrbanVision</strong>
            <small>City Monitoring</small>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>UrbanVision</span>
            <span>/</span>
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <div className="search-box">
              <span>⌕</span>
              <input
                placeholder="Search incidents..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="top-avatar">UV</div>
          </div>
        </header>

        <div className="page-content">{pageContent()}</div>

        <footer className="footer">
          <span>UrbanVision</span> · AI-Powered Mobile Urban Intelligence Platform
          <span className="footer-right">
            Dataset · {total} records
          </span>
        </footer>

        {selectedIncident && (
          <div
            className="modal-overlay"
            onClick={() => setSelectedIncident(null)}
          >
            <div
              className="incident-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <span className="modal-label">INCIDENT DETAILS</span>
                  <h2>{selectedIncident.id}</h2>
                </div>

                <button
                  className="close-modal"
                  onClick={() => setSelectedIncident(null)}
                >
                  ×
                </button>
              </div>

              <div className="modal-body">
                {[
                  ["Type", selectedIncident.type],
                  ["Location", selectedIncident.location],
                  ["Severity", selectedIncident.severity],
                  ["Status", selectedIncident.status],
                  ["Time", selectedIncident.time],
                  ["Confidence", `${selectedIncident.confidence}%`],
                  ["Bus ID", selectedIncident.busId],
                  ["Latitude", selectedIncident.lat],
                  ["Longitude", selectedIncident.lng],
                ].map(([label, value]) => (
                  <div className="detail-row" key={label}>
                    <span>{label}</span>
                    <strong>{value || "N/A"}</strong>
                  </div>
                ))}
              </div>

              
<div className="modal-actions">
  <button
    className="delete-button"
    onClick={() => deleteIncident(selectedIncident.id)}
  >
    🗑 Delete Incident
  </button>

  <button
    className="outline-button"
    onClick={() => setSelectedIncident(null)}
  >
    Close
  </button>

  <button
    className="primary-button"
    onClick={() => updateStatus(selectedIncident)}
  >
    Update status
  </button>
</div>

            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;