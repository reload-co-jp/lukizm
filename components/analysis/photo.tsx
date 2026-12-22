"use client"

import { useEffect, useRef } from "react"

/** 端末内の写真を表示する。URLは表示のたびに作り、不要になれば破棄する */
export const Photo = ({ blob, alt }: { blob: Blob; alt: string }) => {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(blob)
    if (ref.current) ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [blob])
  return (
    <img
      ref={ref}
      alt={alt}
      style={{ maxHeight: "16rem", borderRadius: "var(--radius)" }}
    />
  )
}
