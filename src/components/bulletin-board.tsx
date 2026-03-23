import { useState } from "react"
import { ImageOff, Loader2, MapPin, LayoutGrid, Trash2 } from "lucide-react"
import { type Flyer, deleteFlyer } from "@/lib/db"
import { Button } from "@/components/ui/button"
import { MapView } from "@/components/map-view"
import { cn } from "@/lib/utils"

type BoardMode = "flyers" | "map"

function useBlobUrl(blob: Blob) {
  const [url] = useState(() => URL.createObjectURL(blob))
  return url
}

function timeAgo(iso: string): string {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return "just now"
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function FlyerCard({
  flyer,
  onDelete,
}: {
  flyer: Flyer
  onDelete: (id: string) => void
}) {
  const url = useBlobUrl(flyer.image)
  const [expanded, setExpanded] = useState(false)
  const { event, extracting } = flyer

  return (
    <>
      <button
        onClick={() => setExpanded(true)}
        className="group animate-in fade-in slide-in-from-bottom-2 relative w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all hover:shadow-md active:scale-[0.98]"
      >
        <div className="aspect-[3/4]">
          <img
            src={url}
            alt="Flyer"
            className="h-full w-full object-cover"
            loading="lazy"
          />
          {extracting && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <Loader2 className="size-6 animate-spin text-white" />
            </div>
          )}
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent p-3 pt-10">
          {event?.event_name ? (
            <>
              <p className="truncate text-sm font-semibold text-white">
                {event.event_name}
              </p>
              {event.date && (
                <p className="truncate text-xs text-white/80">{event.date}</p>
              )}
            </>
          ) : (
            <p className="text-xs text-white/70">
              {extracting ? "Extracting..." : timeAgo(flyer.capturedAt)}
            </p>
          )}
        </div>
      </button>

      {expanded && (
        <Lightbox
          flyer={flyer}
          url={url}
          onClose={() => setExpanded(false)}
          onDelete={onDelete}
        />
      )}
    </>
  )
}

function Lightbox({
  flyer,
  url,
  onClose,
  onDelete,
}: {
  flyer: Flyer
  url: string
  onClose: () => void
  onDelete: (id: string) => void
}) {
  const { event, extracting } = flyer

  return (
    <div
      className="animate-in fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-in zoom-in-95 relative max-h-[85vh] max-w-lg overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={url}
          alt="Flyer"
          className="max-h-[60vh] w-full object-contain"
        />
        <div className="absolute right-3 top-3">
          <Button
            variant="destructive"
            size="icon-sm"
            onClick={() => {
              onDelete(flyer.id)
              onClose()
            }}
            className="rounded-full bg-red-500/80 backdrop-blur-sm hover:bg-red-500"
          >
            <Trash2 className="!size-4" />
          </Button>
        </div>
        <div className="bg-card p-4">
          {event ? (
            <div className="space-y-1">
              {event.event_name && (
                <p className="text-sm font-semibold">{event.event_name}</p>
              )}
              {event.date && (
                <p className="text-xs text-muted-foreground">{event.date}</p>
              )}
              {event.venue && (
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3" />
                  {event.venue}
                </p>
              )}
              {event.description && (
                <p className="mt-2 text-xs leading-relaxed text-foreground/80">
                  {event.description}
                </p>
              )}
              <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                Confidence: {event.confidence}
              </p>
            </div>
          ) : extracting ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              Extracting event details...
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Details TBC — {new Date(flyer.capturedAt).toLocaleString()}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export function BulletinBoard({
  flyers,
  onDelete,
}: {
  flyers: Flyer[]
  onDelete: (id: string) => void
}) {
  const [mode, setMode] = useState<BoardMode>("flyers")

  function handleDelete(id: string) {
    deleteFlyer(id)
    onDelete(id)
  }

  if (flyers.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex size-20 items-center justify-center rounded-full bg-muted">
          <ImageOff className="size-8 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">No flyers yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Head to the Capture tab and start snipping!
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-center gap-1 px-4 py-2">
        {(["flyers", "map"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors",
              mode === m
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            {m === "flyers" ? (
              <LayoutGrid className="size-3.5" />
            ) : (
              <MapPin className="size-3.5" />
            )}
            {m === "flyers" ? "Flyers" : "Map"}
          </button>
        ))}
      </div>

      {mode === "flyers" ? (
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <div className="columns-2 gap-3 space-y-3 sm:columns-3 lg:columns-4 xl:columns-5">
            {flyers.map((flyer) => (
              <FlyerCard
                key={flyer.id}
                flyer={flyer}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </div>
      ) : (
        <MapView flyers={flyers} />
      )}
    </div>
  )
}
