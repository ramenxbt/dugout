import { useState } from "react";
import {
  extractPolymarketAddress,
  validateDraft,
  type ProfileDraft,
} from "../lib/profiles";

type Props = {
  initial?: ProfileDraft;
  submitLabel: string;
  onSubmit: (draft: ProfileDraft) => void;
  onCancel?: () => void;
};

const EMPTY: ProfileDraft = {
  label: "",
  hlAddress: "",
  polymarketAddress: "",
  notes: "",
};

export function ProfileForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [draft, setDraft] = useState<ProfileDraft>(initial ?? EMPTY);
  const [error, setError] = useState<string | null>(null);

  const set = (patch: Partial<ProfileDraft>) =>
    setDraft((d) => ({ ...d, ...patch }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateDraft(draft);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    onSubmit(draft);
  };

  return (
    <form className="profile-form" onSubmit={submit}>
      <label className="field">
        <span className="field-label">Profile name</span>
        <input
          className="input"
          type="text"
          value={draft.label}
          placeholder="Main"
          onChange={(e) => set({ label: e.target.value })}
          autoFocus
        />
      </label>

      <label className="field">
        <span className="field-label">Hyperliquid address</span>
        <input
          className="input mono"
          type="text"
          value={draft.hlAddress}
          placeholder="0x..."
          spellCheck={false}
          onChange={(e) => set({ hlAddress: e.target.value })}
        />
        <span className="field-help">
          The wallet you trade with on Hyperliquid or Bullpen. Optional.
        </span>
      </label>

      <label className="field">
        <span className="field-label">Polymarket address</span>
        <input
          className="input mono"
          type="text"
          value={draft.polymarketAddress}
          placeholder="0x... or a polymarket.com profile link"
          spellCheck={false}
          onChange={(e) =>
            set({ polymarketAddress: extractPolymarketAddress(e.target.value) })
          }
        />
        <span className="field-help">
          This is the address in your Polymarket profile URL
          (polymarket.com/profile/0x...). Paste the whole link if that is
          easier. Optional.
        </span>
      </label>

      <label className="field">
        <span className="field-label">Notes</span>
        <input
          className="input"
          type="text"
          value={draft.notes}
          placeholder="Optional"
          onChange={(e) => set({ notes: e.target.value })}
        />
      </label>

      {error && <div className="form-error">{error}</div>}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary">
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
