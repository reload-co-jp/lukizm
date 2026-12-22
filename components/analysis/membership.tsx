import type { Membership } from "@/lib/analysis/classify"
import { styled } from "@/lib/styled"

const List = styled(
  "ul",
  `display:grid;gap:.625rem;font-size:.875rem;
& li{display:grid;grid-template-columns:7rem minmax(0,1fr) 3rem;gap:.75rem;align-items:center}
& i{display:block;height:.625rem;border-radius:0 4px 4px 0;background:var(--morph);min-width:2px}
& b{font-weight:400;font-variant-numeric:tabular-nums;text-align:end}`
)

export const MembershipBars = ({ items }: { items: Membership[] }) => (
  <List>
    {items.map((m) => (
      <li key={m.id}>
        <span>{m.label}</span>
        <i style={{ width: `${m.share * 100}%` }} />
        <b>{Math.round(m.share * 100)}%</b>
      </li>
    ))}
  </List>
)
