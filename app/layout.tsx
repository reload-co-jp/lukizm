import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Footer, Header, Main } from "@/components/elements/layout"
import { GlobalStyle } from "@/components/ui/global-style"

export const metadata: Metadata = {
  metadataBase: new URL("https://lukizm.reload.co.jp"),
  title: {
    default: "Lukizm — 造形の図鑑と好みの探索",
    template: "%s | Lukizm",
  },
  description:
    "顔と身体の造形を特徴量で表し、自分の造形と好みを調べるための図鑑・研究サイト。",
}

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="ja">
    <body>
      <GlobalStyle />
      <Header />
      <Main>{children}</Main>
      <Footer />
    </body>
  </html>
)
export default RootLayout
