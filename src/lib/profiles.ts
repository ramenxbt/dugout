import { isValidAddress } from "./hl";

// A profile groups the addresses one person wants tracked together.
// Either address is optional, but a profile needs at least one.
export type Profile = {
  id: string;
  label: string;
  hlAddress?: string;
  polymarketAddress?: string;
  notes?: string;
};

const KEY = "dugout.profiles";
const ACTIVE_KEY = "dugout.active-profile";

export function newProfileId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `p-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

// Accepts a raw 0x address or a polymarket.com profile URL and returns the
// address candidate. The Polymarket profile URL looks like
// polymarket.com/profile/0xabc... and the address in it is the proxy wallet.
export function extractPolymarketAddress(input: string): string {
  const m = input.match(/polymarket\.com\/profile\/(0x[a-fA-F0-9]{40})/i);
  if (m) return m[1];
  return input.trim();
}

export type ProfileDraft = {
  label: string;
  hlAddress: string;
  polymarketAddress: string;
  notes: string;
};

// Returns a plain-English problem with the draft, or null if it is valid.
export function validateDraft(draft: ProfileDraft): string | null {
  if (!draft.label.trim()) return "Give the profile a name.";
  const hl = draft.hlAddress.trim();
  const pm = extractPolymarketAddress(draft.polymarketAddress);
  if (!hl && !pm) {
    return "Add a Hyperliquid address, a Polymarket address, or both.";
  }
  if (hl && !isValidAddress(hl)) {
    return "That Hyperliquid address does not look right. It should be 0x followed by 40 hex characters.";
  }
  if (pm && !isValidAddress(pm)) {
    return "That Polymarket address does not look right. Paste the address from your Polymarket profile URL.";
  }
  return null;
}

export function draftToProfile(draft: ProfileDraft, id?: string): Profile {
  const hl = draft.hlAddress.trim();
  const pm = extractPolymarketAddress(draft.polymarketAddress);
  return {
    id: id ?? newProfileId(),
    label: draft.label.trim(),
    hlAddress: hl || undefined,
    polymarketAddress: pm || undefined,
    notes: draft.notes.trim() || undefined,
  };
}

export function profileToDraft(p: Profile): ProfileDraft {
  return {
    label: p.label,
    hlAddress: p.hlAddress ?? "",
    polymarketAddress: p.polymarketAddress ?? "",
    notes: p.notes ?? "",
  };
}

function isStoredProfile(p: unknown): p is Profile {
  if (!p || typeof p !== "object") return false;
  const o = p as Record<string, unknown>;
  if (typeof o.id !== "string" || typeof o.label !== "string") return false;
  const hl = typeof o.hlAddress === "string" ? o.hlAddress : "";
  const pm = typeof o.polymarketAddress === "string" ? o.polymarketAddress : "";
  if (!hl && !pm) return false;
  if (hl && !isValidAddress(hl)) return false;
  if (pm && !isValidAddress(pm)) return false;
  return true;
}

export function loadProfiles(): Profile[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredProfile);
  } catch {
    return [];
  }
}

export function saveProfiles(profiles: Profile[]): void {
  localStorage.setItem(KEY, JSON.stringify(profiles));
}

export function loadActiveProfileId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

export function saveActiveProfileId(id: string): void {
  localStorage.setItem(ACTIVE_KEY, id);
}

export function upsertProfile(profiles: Profile[], next: Profile): Profile[] {
  const idx = profiles.findIndex((p) => p.id === next.id);
  if (idx === -1) return [...profiles, next];
  const out = [...profiles];
  out[idx] = next;
  return out;
}

export function removeProfile(profiles: Profile[], id: string): Profile[] {
  return profiles.filter((p) => p.id !== id);
}
