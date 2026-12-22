import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { Footer, Header, Main } from "./layout"

vi.mock("next/navigation", () => ({ usePathname: () => "/people/syn-001/" }))

describe("Header", () => {
  it("現在の区分だけを示す", () => {
    render(<Header />)
    expect(screen.getByRole("link", { name: "人物" })).toHaveAttribute(
      "aria-current",
      "page"
    )
    expect(screen.getByRole("link", { name: "比較" })).not.toHaveAttribute(
      "aria-current"
    )
  })
})

describe("Main", () => {
  it("本文をmain要素に表示する", () => {
    render(
      <Main>
        <span>body</span>
      </Main>
    )
    expect(screen.getByRole("main")).toHaveTextContent("body")
  })
})

describe("Footer", () => {
  it("データ管理への導線を置く", () => {
    render(<Footer />)
    expect(
      screen.getByRole("link", { name: "写真とデータの管理" })
    ).toBeInTheDocument()
  })
})
