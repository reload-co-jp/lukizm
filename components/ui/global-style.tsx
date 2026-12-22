/**
 * 色の役割: 青=形態(計測)、黄土=認識(主観)、紅=好み。
 * 3つを混同しないという研究方針を、画面全体で同じ色に対応させる。
 */
const css = `
*,*::before,*::after{box-sizing:border-box}
:root{
  color-scheme:light dark;
  --bg:light-dark(#f2f4f7,#0f141d);
  --surface:light-dark(#ffffff,#161c27);
  --sunken:light-dark(#e8ecf1,#1f2734);
  --ink:light-dark(#18202e,#e8ecf3);
  --muted:light-dark(#556072,#a2adbf);
  --line:light-dark(#d3d9e2,#303a4a);
  --control:light-dark(#7d889a,#7b879b);
  --morph:light-dark(#2f55d4,#6f8ff5);
  --percept:light-dark(#a87000,#b98516);
  --prefer:light-dark(#c23a68,#e0608c);
  --morph-text:light-dark(#2748bd,#9db3ff);
  --percept-text:light-dark(#7d5300,#e0ad47);
  --prefer-text:light-dark(#a92c57,#f593b3);
  --button:light-dark(#18202e,#e8ecf3);
  --button-text:light-dark(#ffffff,#10151f);
  --figure:light-dark(#f7f8fa,#222b39);
  --figure-shade:light-dark(#e3e8ee,#2c3747);
  --eye:light-dark(#ffffff,#c9d2df);
  --iris:light-dark(#18202e,#10151f);
  --radius:6px;
}
html{-webkit-text-size-adjust:100%;scroll-padding-top:1rem}
body{margin:0;background:var(--bg);color:var(--ink);font-family:"Hiragino Sans","Noto Sans JP","Yu Gothic UI",Meiryo,system-ui,sans-serif;font-size:1rem;line-height:1.75;overflow-wrap:anywhere}
h1,h2,h3,h4{line-height:1.4;margin:0;text-wrap:balance;word-break:auto-phrase}
p,ul,ol,dl,dd,figure,fieldset{margin:0;padding:0}
fieldset{border:0;min-width:0}
ul,ol{list-style:none}
a{color:var(--morph-text);text-underline-offset:.2em}
button,input,select{font:inherit;color:inherit}
button{cursor:pointer}
button:disabled{cursor:not-allowed}
img,svg{display:block;max-width:100%}
table{border-collapse:collapse;width:100%}
:focus-visible{outline:3px solid var(--morph);outline-offset:2px}
@media (prefers-reduced-motion:no-preference){a,button{transition:background-color .15s,border-color .15s}}
`

export const GlobalStyle = () => (
  <style href="global" precedence="base">
    {css}
  </style>
)
