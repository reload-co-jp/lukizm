import type { ConsentState, UserProfile } from "@/lib/domain/types"
import { all, put } from "./db"

export const NO_CONSENT: ConsentState = {
  analysis: false,
  research: false,
  publication: false,
  researchId: null,
  updatedAt: null,
}

let creating: Promise<UserProfile> | null = null
export const ensureProfile = async (): Promise<UserProfile> => {
  const [existing] = await all("profile")
  if (existing) return existing
  creating ??= (async () => {
    const profile = {
      userId: crypto.randomUUID(),
      consent: NO_CONSENT,
      createdAt: new Date().toISOString(),
    }
    await put("profile", profile)
    return profile
  })().finally(() => {
    creating = null
  })
  return creating
}

export const updateConsent = async (
  change: Partial<Pick<ConsentState, "analysis" | "research" | "publication">>
) => {
  const profile = await ensureProfile()
  const consent = { ...profile.consent, ...change }
  // 撤回すると番号を破棄し、再同意しても以前の書き出しとは結び付かない
  consent.researchId = consent.research
    ? (consent.researchId ?? crypto.randomUUID())
    : null
  consent.updatedAt = new Date().toISOString()
  await put("profile", { ...profile, consent })
}
