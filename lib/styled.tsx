import type { ComponentProps, ElementType } from "react"

const hash = (text: string) => {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = (h * 33) ^ text.charCodeAt(i)
  return (h >>> 0).toString(36)
}

/**
 * 依存ライブラリーのないCSS-in-JS。React 19の<style href precedence>が
 * 重複の除去とheadへの移動を行うため、サーバー・クライアントの両方で使える。
 * CSSはネスト記法(&:hover、@media など)で書く。
 */
export const styled = <T extends ElementType>(tag: T, css: string) => {
  const name = `s${hash(css)}`
  const Tag = tag as ElementType
  const Styled = ({
    className,
    ...props
  }: ComponentProps<T> & { className?: string }) => (
    <>
      <style href={name} precedence="component">
        {`.${name}{${css}}`}
      </style>
      <Tag className={className ? `${name} ${className}` : name} {...props} />
    </>
  )
  Styled.displayName = `styled(${typeof tag === "string" ? tag : "component"})`
  return Styled
}
