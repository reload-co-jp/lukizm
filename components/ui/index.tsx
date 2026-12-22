import Link from "next/link"
import type { ReactNode } from "react"
import { styled } from "@/lib/styled"

const button = `
display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:2.75rem;
padding:.5rem 1.125rem;border-radius:var(--radius);font-weight:600;font-size:.9375rem;line-height:1.4;text-decoration:none;text-align:center;
`
const primary = `${button}
background:var(--button);color:var(--button-text);border:1px solid var(--button);
&:hover:not(:disabled){opacity:.88}
&:disabled{opacity:.45}`
const secondary = `${button}
background:var(--surface);color:var(--ink);border:1px solid var(--control);
&:hover:not(:disabled){background:var(--sunken)}
&:disabled{opacity:.45}
&[aria-pressed=true]{background:var(--button);color:var(--button-text);border-color:var(--button)}`

export const Button = styled("button", primary)
export const ButtonLink = styled(Link, primary)
export const SubButton = styled("button", secondary)
export const SubButtonLink = styled(Link, secondary)
export const DangerButton = styled(
  "button",
  `${button}background:transparent;color:var(--prefer-text);border:1px solid currentColor;
&:hover:not(:disabled){background:var(--sunken)}&:disabled{opacity:.45}`
)

export const Row = styled(
  "div",
  `display:flex;flex-wrap:wrap;gap:.625rem;align-items:center`
)
export const Stack = styled(
  "div",
  `display:grid;gap:1.25rem;grid-template-columns:minmax(0,1fr);align-content:start`
)
export const Panel = styled(
  "div",
  `background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:clamp(1rem,3vw,1.5rem);min-width:0`
)
export const Columns = styled(
  "div",
  `display:grid;gap:1.5rem;grid-template-columns:minmax(0,1fr);align-items:start;
@media(min-width:56rem){grid-template-columns:minmax(0,1fr) minmax(0,1fr)}`
)
export const Grid = styled(
  "ul",
  `display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr))`
)
export const Muted = styled(
  "p",
  `color:var(--muted);font-size:.875rem;max-width:46rem`
)
export const Lead = styled("p", `max-width:44rem;font-size:1.0625rem`)
export const Num = styled("span", `font-variant-numeric:tabular-nums`)
export const Scroll = styled("div", `overflow-x:auto;max-width:100%`)
export const Table = styled(
  "table",
  `font-size:.875rem;font-variant-numeric:tabular-nums;
& th,& td{padding:.5rem .75rem .5rem 0;text-align:start;border-bottom:1px solid var(--line);vertical-align:top}
& thead th{color:var(--muted);font-weight:600;white-space:nowrap}
& tbody th{font-weight:600}`
)

const HeaderBox = styled(
  "header",
  `display:grid;gap:.75rem;margin-bottom:2.5rem;
& h1{font-size:clamp(1.625rem,4.5vw,2.25rem);letter-spacing:-.01em}`
)
export const PageHeader = ({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) => (
  <HeaderBox>
    <h1>{title}</h1>
    {children}
  </HeaderBox>
)

const SectionBox = styled(
  "section",
  `margin-top:3rem;display:grid;gap:1.25rem;grid-template-columns:minmax(0,1fr);
&>h2{font-size:1.375rem}`
)
export const Section = ({
  title,
  id,
  children,
}: {
  title: string
  id?: string
  children: ReactNode
}) => (
  <SectionBox id={id}>
    <h2>{title}</h2>
    {children}
  </SectionBox>
)

const NoteBox = styled(
  "div",
  `background:var(--sunken);border-radius:var(--radius);padding:.875rem 1.125rem;font-size:.875rem;max-width:60rem;
& strong{display:block}`
)
export const Note = ({
  title,
  children,
}: {
  title?: string
  children: ReactNode
}) => (
  <NoteBox>
    {title && <strong>{title}</strong>}
    {children}
  </NoteBox>
)

type Tone = "neutral" | "morph" | "percept" | "prefer"
const TagBox = styled(
  "span",
  `display:inline-flex;align-items:center;gap:.375rem;font-size:.8125rem;line-height:1.5;color:var(--muted);white-space:nowrap;
&::before{content:"";width:.5rem;height:.5rem;border-radius:50%;background:var(--control);flex:none}
&[data-tone=morph]::before{background:var(--morph)}
&[data-tone=percept]::before{background:var(--percept)}
&[data-tone=prefer]::before{background:var(--prefer)}`
)
export const Tag = ({
  tone = "neutral",
  children,
}: {
  tone?: Tone
  children: ReactNode
}) => <TagBox data-tone={tone}>{children}</TagBox>

const Definitions = styled(
  "dl",
  `display:grid;gap:.75rem 1.5rem;grid-template-columns:minmax(0,1fr);font-size:.875rem;
& dt{color:var(--muted)}
@media(min-width:36rem){grid-template-columns:max-content minmax(0,1fr);& dt{max-width:12rem}}
@media(max-width:35.99rem){& dd+dt{margin-top:.25rem}gap:.125rem}`
)
export const Facts = ({ items }: { items: [string, ReactNode][] }) => (
  <Definitions>
    {items.map(([term, value]) => [
      <dt key={`${term}-t`}>{term}</dt>,
      <dd key={`${term}-d`}>{value}</dd>,
    ])}
  </Definitions>
)

const EmptyBox = styled(
  "div",
  `border:1px dashed var(--control);border-radius:var(--radius);padding:2rem 1.25rem;display:grid;gap:1rem;justify-items:start;
& h2{font-size:1.125rem}`
)
export const Empty = ({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) => (
  <EmptyBox>
    <h2>{title}</h2>
    {children}
  </EmptyBox>
)

const ChoiceBox = styled(
  "div",
  `display:flex;flex-wrap:wrap;gap:.5rem;
& button{min-height:2.75rem;padding:.375rem .875rem;border-radius:var(--radius);border:1px solid var(--control);background:var(--surface);font-size:.875rem}
& button:hover{background:var(--sunken)}
& button[aria-pressed=true]{background:var(--button);color:var(--button-text);border-color:var(--button)}`
)
/** 1つを選ぶ切り替えボタン */
export const Choice = <T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly (readonly [T, string])[]
  value: T
  onChange: (value: T) => void
}) => (
  <ChoiceBox role="group" aria-label={label}>
    {options.map(([id, text]) => (
      <button
        key={id}
        type="button"
        aria-pressed={id === value}
        onClick={() => onChange(id)}
      >
        {text}
      </button>
    ))}
  </ChoiceBox>
)

export const SyntheticNote = () => (
  <Note title="掲載中の人物はすべて合成モデルです">
    乱数で作った架空の造形を、特徴量から図に描いています。実在の人物・芸能人は、画像と計測の許諾を確認できるまで掲載しません。
  </Note>
)
