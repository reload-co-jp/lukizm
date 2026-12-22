"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { styled } from "@/lib/styled"

const NAV = [
  ["/morphology/", "造形図鑑"],
  ["/people/", "人物"],
  ["/compare/", "比較"],
  ["/preference/", "好み"],
  ["/profile/", "自分"],
  ["/research/", "研究"],
] as const

const HeaderBox = styled(
  "header",
  `background:var(--surface);border-bottom:1px solid var(--line);
&>div{max-width:76rem;margin:auto;padding:.5rem clamp(1rem,4vw,2rem);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;column-gap:2rem}
& nav{margin-inline:-.5rem;max-width:calc(100% + 1rem)}
& ul{display:flex;flex-wrap:wrap}
& nav a{display:flex;align-items:center;min-height:2.75rem;padding:0 .5rem;color:var(--ink);text-decoration:none;font-size:.875rem;border-bottom:3px solid transparent;white-space:nowrap}
& nav a:hover{border-color:var(--line)}
& nav a[aria-current]{border-color:var(--ink);font-weight:600}
@media(min-width:48rem){& nav a{padding:0 .75rem}}`
)
const Brand = styled(
  Link,
  `font-weight:700;font-size:1.25rem;letter-spacing:.01em;color:var(--ink);text-decoration:none;min-height:2.75rem;display:inline-flex;align-items:center`
)
const SkipLink = styled(
  "a",
  `position:absolute;left:1rem;top:-4rem;background:var(--button);color:var(--button-text);padding:.5rem 1rem;z-index:1;&:focus{top:.5rem}`
)

export const Header = () => {
  const path = usePathname() ?? "/"
  return (
    <HeaderBox>
      <SkipLink href="#main">本文へ移動</SkipLink>
      <div>
        <Brand href="/">Lukizm</Brand>
        <nav aria-label="主要メニュー">
          <ul>
            {NAV.map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={
                    path.startsWith(href.slice(0, -1)) ? "page" : undefined
                  }
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </HeaderBox>
  )
}

const MainBox = styled(
  "main",
  `max-width:76rem;margin:auto;padding:clamp(1.5rem,5vw,3rem) clamp(1rem,4vw,2rem) 5rem;min-height:70dvh`
)
export const Main = ({ children }: { children: ReactNode }) => (
  <MainBox id="main">{children}</MainBox>
)

const FooterBox = styled(
  "footer",
  `border-top:1px solid var(--line);font-size:.875rem;color:var(--muted);
&>div{max-width:76rem;margin:auto;padding:1.5rem clamp(1rem,4vw,2rem);display:grid;gap:.75rem}
& ul{display:flex;flex-wrap:wrap;gap:.25rem 1.25rem}
& a{color:inherit;display:inline-block;padding:.375rem 0}`
)
export const Footer = () => (
  <FooterBox>
    <div>
      <ul>
        <li>
          <Link href="/about/">Lukizmについて</Link>
        </li>
        <li>
          <Link href="/settings/privacy/">写真とデータの管理</Link>
        </li>
      </ul>
      <p>
        結果は研究段階の推定です。医療上の診断、本人確認、性格や能力の判断には使えません。
      </p>
    </div>
  </FooterBox>
)
