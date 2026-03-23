import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import type { Flyer } from "@/lib/db"

// Fix leaflet's default marker icon paths for bundlers
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png"
import markerIcon from "leaflet/dist/images/marker-icon.png"
import markerShadow from "leaflet/dist/images/marker-shadow.png"

L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
})

const ITHACA: [number, number] = [42.4440, -76.5019]

export function MapView({ flyers }: { flyers: Flyer[] }) {
  const located = flyers.filter((f) => f.event?.location)

  if (located.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-muted">
          <span className="text-2xl">📍</span>
        </div>
        <h3 className="text-base font-semibold">No locations yet</h3>
        <p className="text-sm text-muted-foreground">
          Events appear here once their venues are identified
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-hidden rounded-lg">
      <MapContainer
        center={ITHACA}
        zoom={14}
        className="h-full w-full"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {located.map((f) => {
          const { lat, lng } = f.event!.location!
          const { event_name, date, venue } = f.event!
          return (
            <Marker key={f.id} position={[lat, lng]}>
              <Popup>
                <div className="max-w-[200px] text-xs">
                  <p className="font-semibold">
                    {event_name ?? "Unknown Event"}
                  </p>
                  {date && <p className="text-gray-600">{date}</p>}
                  {venue && <p className="text-gray-500">{venue}</p>}
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>
    </div>
  )
}
