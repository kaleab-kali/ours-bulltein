const DB_NAME = "ours-bulletin"
const DB_VERSION = 2
const STORE_NAME = "flyers"

export type EventData = {
  event_name: string | null
  date: string | null
  venue: string | null
  description: string | null
  location: { lat: number; lng: number } | null
  confidence: "high" | "medium" | "low"
}

type StoredFlyer = {
  id: string
  data: ArrayBuffer
  type: string
  capturedAt: string
  event: EventData | null
  extracting: boolean
}

export type Flyer = {
  id: string
  image: Blob
  capturedAt: string
  event: EventData | null
  extracting: boolean
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)

    req.onupgradeneeded = (e) => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" })
      }
      if (e.oldVersion < 2) {
        const store = req.transaction!.objectStore(STORE_NAME)
        const cursor = store.openCursor()
        cursor.onsuccess = () => {
          const c = cursor.result
          if (!c) return
          const r = c.value as StoredFlyer
          if (r.event === undefined) {
            c.update({ ...r, event: null, extracting: false })
          }
          c.continue()
        }
      }
    }

    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function toFlyer(r: StoredFlyer): Flyer {
  return {
    id: r.id,
    image: new Blob([r.data], { type: r.type || "image/jpeg" }),
    capturedAt: r.capturedAt,
    event: r.event ?? null,
    extracting: r.extracting ?? false,
  }
}

export async function saveFlyer(image: Blob): Promise<Flyer> {
  const db = await openDB()
  const buffer = await image.arrayBuffer()
  const stored: StoredFlyer = {
    id: crypto.randomUUID(),
    data: buffer,
    type: image.type || "image/jpeg",
    capturedAt: new Date().toISOString(),
    event: null,
    extracting: false,
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite")
    tx.objectStore(STORE_NAME).put(stored)
    tx.oncomplete = () => resolve(toFlyer(stored))
    tx.onerror = () => reject(tx.error)
  })
}

export async function getFlyers(): Promise<Flyer[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly")
    const req = tx.objectStore(STORE_NAME).getAll()
    req.onsuccess = () => {
      resolve(
        (req.result as StoredFlyer[])
          .map(toFlyer)
          .sort((a, b) => +new Date(b.capturedAt) - +new Date(a.capturedAt))
      )
    }
    req.onerror = () => reject(req.error)
  })
}

export async function updateFlyer(
  id: string,
  patch: Partial<Pick<StoredFlyer, "event" | "extracting">>
): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite")
    const store = tx.objectStore(STORE_NAME)
    const req = store.get(id)
    req.onsuccess = () => {
      const record = req.result as StoredFlyer | undefined
      if (record) store.put({ ...record, ...patch })
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function deleteFlyer(id: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite")
    tx.objectStore(STORE_NAME).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}
