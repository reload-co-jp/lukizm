/**
 * 利用者データの保存先。すべてブラウザーのIndexedDBに置き、外部へ送信しない。
 * サーバー保存へ移行する場合は、このファイルと同じ関数を持つ実装に差し替える。
 */
import type {
  MorphologyAnalysis,
  PreferenceComparison,
  RecommendationFeedback,
  UserImage,
  UserProfile,
} from "@/lib/domain/types"

export type Collections = {
  profile: UserProfile
  comparisons: PreferenceComparison
  images: UserImage
  analyses: MorphologyAnalysis
  feedback: RecommendationFeedback
}
export type CollectionName = keyof Collections

const KEY_PATHS: Record<CollectionName, string> = {
  profile: "userId",
  comparisons: "comparisonId",
  images: "imageId",
  analyses: "analysisId",
  feedback: "feedbackId",
}

const DB_NAME = "lukizm"
const DB_VERSION = 1

const settle = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

let connection: Promise<IDBDatabase> | null = null
const open = () => {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      for (const [name, keyPath] of Object.entries(KEY_PATHS)) {
        request.result.createObjectStore(name, { keyPath })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => {
      connection = null
      reject(request.error)
    }
  })
  return connection
}

const listeners = new Set<(name: CollectionName) => void>()
export const subscribe = (listener: (name: CollectionName) => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** 書き込みはトランザクションの完了まで待ってから通知する */
const write = async (
  names: CollectionName[],
  action: (store: (name: CollectionName) => IDBObjectStore) => void
) => {
  const db = await open()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(names, "readwrite")
    tx.oncomplete = () => resolve()
    tx.onabort = tx.onerror = () => reject(tx.error)
    action((name) => tx.objectStore(name))
  })
  for (const name of names) for (const listener of listeners) listener(name)
}

export const all = async <K extends CollectionName>(
  name: K
): Promise<Collections[K][]> => {
  const db = await open()
  return settle(db.transaction(name).objectStore(name).getAll())
}

export const put = <K extends CollectionName>(name: K, value: Collections[K]) =>
  write([name], (store) => store(name).put(value))

export const remove = (name: CollectionName, id: string) =>
  write([name], (store) => store(name).delete(id))

export const clear = (...names: CollectionName[]) =>
  write(names, (store) => names.forEach((name) => store(name).clear()))

/** 写真と、その写真から求めた分析結果をまとめて削除する */
export const removeImageWithAnalyses = async (imageId: string) => {
  const linked = (await all("analyses")).filter((a) => a.imageId === imageId)
  await write(["images", "analyses"], (store) => {
    store("images").delete(imageId)
    for (const a of linked) store("analyses").delete(a.analysisId)
  })
}

export const removeEverything = () =>
  clear(...(Object.keys(KEY_PATHS) as CollectionName[]))
