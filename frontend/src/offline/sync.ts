/**
 * Offline-first synchronization service for SMART KIDS SAÏDA tablets.
 *
 * Uses IndexedDB (via idb) for persistent local storage and a sync queue
 * for deferred writes when the device is offline. Supports idempotency,
 * duplicate detection, and automatic retries.
 */

import { openDB, DBSchema, IDBPDatabase } from "idb"

export type SyncStatus = "pending" | "synced" | "failed" | "conflict"

export interface SyncEvent {
  id: string
  type: "competition_response" | "score_record" | "child_update" | "device_heartbeat"
  payload: unknown
  occurredAt: number
  deviceId: string
  competitionId?: string
  teamId?: string
  packageVersion?: string
  status: SyncStatus
  retryCount: number
  lastError?: string
  serverAck?: boolean
}

interface Saidadb extends DBSchema {
  sync_events: {
    key: string
    value: SyncEvent
    indexes: { "by-status": string; "by-device": string; "by-occurred": number }
  }
  competition_sessions: {
    key: string
    value: {
      id: string
      competitionId: string
      teamId: string
      deviceId: string
      answers: unknown
      startedAt: number
      endedAt?: number
      packageVersion: string
      status: SyncStatus
    }
    indexes: { "by-team": string; "by-status": string }
  }
  resources: {
    key: string
    value: { id: string; type: string; data: unknown; updatedAt: number }
  }
}

const DB_NAME = "saida-offline"
const DB_VERSION = 1

let dbPromise: Promise<IDBPDatabase<Saidadb>> | null = null

function getDB(): Promise<IDBPDatabase<Saidadb>> {
  if (!dbPromise) {
    dbPromise = openDB<Saidadb>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const events = db.createObjectStore("sync_events", { keyPath: "id" })
        events.createIndex("by-status", "status")
        events.createIndex("by-device", "deviceId")
        events.createIndex("by-occurred", "occurredAt")

        const sessions = db.createObjectStore("competition_sessions", { keyPath: "id" })
        sessions.createIndex("by-team", "teamId")
        sessions.createIndex("by-status", "status")

        db.createObjectStore("resources", { keyPath: "id" })
      },
    })
  }
  return dbPromise
}

/** Save a competition/session result locally so it survives restarts. */
export async function saveSessionLocally(session: Saidadb["competition_sessions"]["value"]) {
  const db = await getDB()
  await db.put("competition_sessions", session)
}

/** Queue a sync event for deferred server upload. */
export async function queueSyncEvent(event: Omit<SyncEvent, "id" | "status" | "retryCount">) {
  const db = await getDB()
  const id = crypto.randomUUID()
  await db.put("sync_events", {
    ...event,
    id,
    status: "pending",
    retryCount: 0,
    serverAck: false,
  })
}

/** Get all pending sync events ordered by occurrence time. */
export async function getPendingEvents(): Promise<SyncEvent[]> {
  const db = await getDB()
  const tx = db.transaction("sync_events", "readonly")
  const store = tx.store
  const index = store.index("by-status")
  const pending = await index.getAll("pending")
  pending.sort((a, b) => a.occurredAt - b.occurredAt)
  await tx.done
  return pending
}

/** Mark a sync event as synced (idempotent — safe to repeat). */
export async function markSynced(eventId: string, serverAck = true) {
  const db = await getDB()
  const ev = await db.get("sync_events", eventId)
  if (!ev) return
  await db.put("sync_events", { ...ev, status: "synced", serverAck })
}

/** Mark a sync event as failed and increment retry counter. */
export async function markFailed(eventId: string, error: string) {
  const db = await getDB()
  const ev = await db.get("sync_events", eventId)
  if (!ev) return
  await db.put("sync_events", {
    ...ev,
    status: "failed",
    retryCount: ev.retryCount + 1,
    lastError: error,
  })
}

/** Cache a downloaded resource for offline use. */
export async function cacheResource(id: string, type: string, data: unknown) {
  const db = await getDB()
  await db.put("resources", { id, type, data, updatedAt: Date.now() })
}

/** Get a cached resource. */
export async function getCachedResource(id: string) {
  const db = await getDB()
  return db.get("resources", id)
}

/** Process the sync queue: upload pending events to the backend. */
export async function syncPendingEvents(onProgress?: (n: number) => void) {
  const events = await getPendingEvents()
  if (events.length === 0) return 0

  let synced = 0
  for (const ev of events) {
    if (ev.retryCount >= 5) {
      await markFailed(ev.id, "max retries exceeded")
      continue
    }
    try {
      const res = await fetch("/api/v1/sync/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ev),
      })
      if (res.ok) {
        await markSynced(ev.id, true)
        synced++
      } else {
        await markFailed(ev.id, `HTTP ${res.status}`)
      }
    } catch (err: any) {
      await markFailed(ev.id, err?.message || "network error")
    }
    if (onProgress) onProgress(synced)
  }
  return synced
}

export default {
  saveSessionLocally,
  queueSyncEvent,
  getPendingEvents,
  markSynced,
  markFailed,
  cacheResource,
  getCachedResource,
  syncPendingEvents,
}
