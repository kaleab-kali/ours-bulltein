import { useCallback, useState } from "react"
import { Camera, LayoutGrid } from "lucide-react"
import { getFlyers, updateFlyer, type Flyer } from "@/lib/db"
import { extractFromImage, getApiKey } from "@/lib/gemini"
import { geocodeVenue } from "@/lib/geocode"
import { CameraCapture } from "@/components/camera-capture"
import { BulletinBoard } from "@/components/bulletin-board"
import { cn } from "@/lib/utils"

type View = "capture" | "board"

// Load flyers once at module level — no useEffect needed
const initialFlyers = getFlyers()

export function App() {
  const [view, setView] = useState<View>("capture")
  const [flyers, setFlyers] = useState<Flyer[]>(() => {
    // Trigger async load, update state when ready
    initialFlyers.then(setFlyers)
    return []
  })

  const runExtraction = useCallback(async (flyer: Flyer) => {
    if (!getApiKey()) return

    setFlyers((prev) =>
      prev.map((f) => (f.id === flyer.id ? { ...f, extracting: true } : f))
    )
    await updateFlyer(flyer.id, { extracting: true })

    try {
      const buffer = await flyer.image.arrayBuffer()
      const extraction = await extractFromImage(buffer, flyer.image.type)
      const location = extraction.venue
        ? await geocodeVenue(extraction.venue)
        : null
      const event = { ...extraction, location }

      await updateFlyer(flyer.id, { event, extracting: false })
      setFlyers((prev) =>
        prev.map((f) =>
          f.id === flyer.id ? { ...f, event, extracting: false } : f
        )
      )
    } catch (err) {
      console.error("Extraction failed:", err)
      await updateFlyer(flyer.id, { extracting: false })
      setFlyers((prev) =>
        prev.map((f) =>
          f.id === flyer.id ? { ...f, extracting: false } : f
        )
      )
    }
  }, [])

  const handleCapture = useCallback(
    (flyer: Flyer) => {
      setFlyers((prev) => [flyer, ...prev])
      runExtraction(flyer)
    },
    [runExtraction]
  )

  const handleDelete = useCallback((id: string) => {
    setFlyers((prev) => prev.filter((f) => f.id !== id))
  }, [])

  return (
    <div className="flex h-svh flex-col overflow-hidden bg-background">
      <header className="shrink-0 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between px-4">
          <h1 className="text-base font-semibold tracking-tight">
            <span className="text-primary">OURS</span>{" "}
            <span className="text-muted-foreground">Bulletin Board</span>
          </h1>
          {flyers.length > 0 && (
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              {flyers.length} {flyers.length === 1 ? "flyer" : "flyers"}
            </span>
          )}
        </div>
      </header>

      <main className="relative flex min-h-0 flex-1 flex-col">
        {view === "capture" ? (
          <CameraCapture onCapture={handleCapture} />
        ) : (
          <BulletinBoard flyers={flyers} onDelete={handleDelete} />
        )}
      </main>

      <nav className="shrink-0 border-t border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-md items-center justify-around">
          <NavButton
            icon={<Camera className="size-5" />}
            label="Capture"
            active={view === "capture"}
            onClick={() => setView("capture")}
          />
          <NavButton
            icon={<LayoutGrid className="size-5" />}
            label="Board"
            active={view === "board"}
            onClick={() => setView("board")}
            badge={flyers.length || undefined}
          />
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>
    </div>
  )
}

function NavButton({
  icon,
  label,
  active,
  onClick,
  badge,
}: {
  icon: React.ReactNode
  label: string
  active: boolean
  onClick: () => void
  badge?: number
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative flex flex-col items-center gap-0.5 px-6 py-1.5 text-xs transition-colors",
        active
          ? "text-primary"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      <div className="relative">
        {icon}
        {badge != null && (
          <span className="absolute -right-2.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </div>
      <span className="font-medium">{label}</span>
    </button>
  )
}

export default App
