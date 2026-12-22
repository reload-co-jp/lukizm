"use client"

import { useEffect, useMemo, useState } from "react"
import type { ConsentState } from "@/lib/domain/types"
import { all, subscribe, type CollectionName, type Collections } from "./db"
import { NO_CONSENT } from "./profile"

type State<T> = { items: T[]; ready: boolean; error: boolean }

/** 端末内のデータを読み、変更があれば読み直す */
export const useCollection = <K extends CollectionName>(
  name: K
): State<Collections[K]> => {
  const [state, setState] = useState<State<Collections[K]>>({
    items: [],
    ready: false,
    error: false,
  })
  useEffect(() => {
    let active = true
    const load = () =>
      all(name).then(
        (items) => active && setState({ items, ready: true, error: false }),
        () => active && setState({ items: [], ready: true, error: true })
      )
    void load()
    const stop = subscribe((changed) => {
      if (changed === name) void load()
    })
    return () => {
      active = false
      stop()
    }
  }, [name])
  return state
}

export const useConsent = (): { consent: ConsentState; ready: boolean } => {
  const { items, ready } = useCollection("profile")
  return { consent: items[0]?.consent ?? NO_CONSENT, ready }
}

/** 最新の顔・身体の分析結果 */
export const useLatestAnalysis = () => {
  const { items, ready, error } = useCollection("analyses")
  return useMemo(() => {
    const sorted = items.toSorted((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    )
    return {
      face: sorted.find((a) => a.featureType === "face") ?? null,
      body: sorted.find((a) => a.featureType === "body") ?? null,
      ready,
      error,
    }
  }, [items, ready, error])
}
