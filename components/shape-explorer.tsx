"use client"

import { useState } from "react"
import { outlineMembership } from "@/lib/analysis/classify"
import { featureById, formatFeature, referenceValues } from "@/lib/data/master"
import { styled } from "@/lib/styled"
import { FaceFigure } from "./figures/face-figure"

const CONTROLS = [
  "faceAspect",
  "jawRatio",
  "jawAngle",
  "eyeOpenness",
  "eyeSpacing",
  "lipThickness",
]

const Box = styled(
  "div",
  `background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);display:grid;grid-template-columns:minmax(0,1fr);
&>figure{padding:1rem 1rem 0;max-width:24rem;width:100%;margin:auto}
@media(min-width:34rem){grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);align-items:center;&>figure{padding:1.25rem}}`
)
const Controls = styled(
  "div",
  `padding:1rem 1.25rem 1.25rem;display:grid;gap:.375rem;
& label{display:grid;grid-template-columns:1fr auto;font-size:.8125rem;line-height:1.5}
& output{font-variant-numeric:tabular-nums;font-weight:600}
& input{grid-column:1/-1;width:100%;height:1.75rem;margin:0;accent-color:var(--morph)}
& p{font-size:.8125rem;color:var(--muted);border-top:1px solid var(--line);padding-top:.625rem}
& p strong{color:var(--ink)}
& button{justify-self:start;background:none;border:0;padding:.5rem 0;color:var(--morph-text);text-decoration:underline;font-size:.8125rem}`
)

export const ShapeExplorer = () => {
  const [values, setValues] = useState(() => referenceValues("face"))
  const [active, setActive] = useState("faceAspect")
  const [nearest] = outlineMembership(values)
  return (
    <Box>
      <figure>
        <FaceFigure
          values={values}
          highlight={active}
          label="特徴量から描いた顔の図"
        />
      </figure>
      <Controls>
        {CONTROLS.map((id) => {
          const f = featureById(id)
          return (
            <label key={id}>
              <span>{f.name}</span>
              <output>{formatFeature(id, values[id])}</output>
              <input
                type="range"
                min={f.reference - 2.2 * f.scale}
                max={f.reference + 2.2 * f.scale}
                step={f.scale / 20}
                value={values[id]}
                onFocus={() => setActive(id)}
                onChange={(e) => {
                  setActive(id)
                  setValues({ ...values, [id]: Number(e.target.value) })
                }}
              />
            </label>
          )
        })}
        <p>
          最も近い輪郭の原型: <strong>{nearest.label}</strong>(暫定)
        </p>
        <button
          type="button"
          onClick={() => setValues(referenceValues("face"))}
        >
          基準の形に戻す
        </button>
      </Controls>
    </Box>
  )
}
