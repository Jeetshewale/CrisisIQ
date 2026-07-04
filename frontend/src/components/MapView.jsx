import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";

const SEVERITY_COLOR = {
  critical: "#e5484d",
  high: "#f5a623",
  medium: "#4c9fe8",
  low: "#6b7785",
};

function colorFor(pin) {
  const sev = pin.severity?.toLowerCase();
  return SEVERITY_COLOR[sev] || "#8b93a7";
}

export default function MapView({ pins, isAdmin, onSelect }) {
  const withCoords = pins.filter((p) => p.lat != null && p.lng != null);

  const center =
    withCoords.length > 0
      ? [withCoords[0].lat, withCoords[0].lng]
      : [17.385, 78.4867]; // fallback center (Hyderabad) if no incidents yet

  return (
    <div className="map-wrapper">
      <MapContainer center={center} zoom={11} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {withCoords.map((pin) => (
          <CircleMarker
            key={pin.id}
            center={[pin.lat, pin.lng]}
            radius={pin.priority_override === 1 ? 12 : 9}
            pathOptions={{
              color: colorFor(pin),
              fillColor: colorFor(pin),
              fillOpacity: 0.75,
              weight: pin.priority_override ? 3 : 1,
            }}
            eventHandlers={{
              click: () => onSelect?.(pin),
            }}
          >
            <Popup>
              <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12.5 }}>
                <strong>{pin.incident_type || "Unclassified incident"}</strong>
                <br />
                Severity: {pin.severity || "pending"}
                <br />
                Status: {pin.status}
                {isAdmin && pin.priority_override && (
                  <>
                    <br />
                    Manually prioritized: P{pin.priority_override}
                  </>
                )}
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
