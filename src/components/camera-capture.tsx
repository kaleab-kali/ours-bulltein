import { useRef, useState } from "react"
import { Camera, Check, ImagePlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { saveFlyer, type Flyer } from "@/lib/db"

export function CameraCapture({
  onCapture,
}: {
  onCapture: (flyer: Flyer) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<"idle" | "saving" | "done">("idle")
  const [preview, setPreview] = useState<string | null>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setStatus("saving")
    setPreview(URL.createObjectURL(file))

    const flyer = await saveFlyer(file)
    onCapture(flyer)

    setStatus("done")
    setTimeout(() => {
      setStatus("idle")
      setPreview(null)
    }, 1500)

    e.target.value = ""
  }

  function openGallery() {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/*"
    input.onchange = (e) =>
      handleFile(e as unknown as React.ChangeEvent<HTMLInputElement>)
    input.click()
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        className="hidden"
      />

      {preview ? (
        <div className="animate-in fade-in zoom-in-95 relative aspect-[3/4] w-full max-w-xs overflow-hidden rounded-2xl border border-border shadow-xl">
          <img
            src={preview}
            alt="Captured flyer"
            className="h-full w-full object-cover"
          />
          {status === "done" && (
            <div className="animate-in fade-in absolute inset-0 flex items-center justify-center bg-black/40">
              <div className="flex size-16 items-center justify-center rounded-full bg-green-500">
                <Check className="size-8 text-white" strokeWidth={3} />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-8">
          <div className="text-center">
            <h2 className="text-2xl font-semibold tracking-tight">
              Snip a flyer
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Capture what&apos;s happening in the neighborhood
            </p>
          </div>

          <Button
            size="lg"
            onClick={() => inputRef.current?.click()}
            className="h-24 w-24 rounded-full shadow-lg shadow-primary/25 transition-transform active:scale-95"
          >
            <Camera className="!size-10" />
          </Button>

          <button
            onClick={openGallery}
            className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ImagePlus className="size-4" />
            or pick from gallery
          </button>
        </div>
      )}
    </div>
  )
}
