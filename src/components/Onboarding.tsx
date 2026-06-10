import { draftToProfile, type Profile, type ProfileDraft } from "../lib/profiles";
import { ProfileForm } from "./ProfileForm";

type Props = {
  onCreate: (profile: Profile) => void;
};

export function Onboarding({ onCreate }: Props) {
  const submit = (draft: ProfileDraft) => {
    onCreate(draftToProfile(draft));
  };

  return (
    <div className="onboarding">
      <div className="onboarding-card">
        <div className="onboarding-title">Welcome to Dugout</div>
        <p className="onboarding-sub">
          One window for your Hyperliquid perps and Polymarket predictions.
          Paste an address or two and Dugout starts watching. Read-only: no
          keys, no signing, ever.
        </p>
        <ProfileForm submitLabel="Start tracking" onSubmit={submit} />
      </div>
    </div>
  );
}
