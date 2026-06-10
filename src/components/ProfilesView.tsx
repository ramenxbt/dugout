import { useState } from "react";
import { shortAddress } from "../lib/format";
import {
  draftToProfile,
  profileToDraft,
  type Profile,
  type ProfileDraft,
} from "../lib/profiles";
import { ProfileForm } from "./ProfileForm";

type Props = {
  profiles: Profile[];
  activeId: string;
  onChange: (profiles: Profile[]) => void;
  onSwitch: (id: string) => void;
};

export function ProfilesView({ profiles, activeId, onChange, onSwitch }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const saveEdit = (id: string) => (draft: ProfileDraft) => {
    onChange(
      profiles.map((p) => (p.id === id ? draftToProfile(draft, id) : p)),
    );
    setEditingId(null);
  };

  const addNew = (draft: ProfileDraft) => {
    const profile = draftToProfile(draft);
    onChange([...profiles, profile]);
    setAdding(false);
  };

  const remove = (id: string) => {
    onChange(profiles.filter((p) => p.id !== id));
  };

  return (
    <div className="profiles-view">
      <div className="section-head">
        <h2 className="section-title">Profiles</h2>
        {!adding && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setAdding(true);
              setEditingId(null);
            }}
          >
            Add profile
          </button>
        )}
      </div>

      {adding && (
        <div className="panel">
          <ProfileForm
            submitLabel="Add profile"
            onSubmit={addNew}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      <div className="profile-list">
        {profiles.map((p) =>
          editingId === p.id ? (
            <div className="panel" key={p.id}>
              <ProfileForm
                initial={profileToDraft(p)}
                submitLabel="Save changes"
                onSubmit={saveEdit(p.id)}
                onCancel={() => setEditingId(null)}
              />
            </div>
          ) : (
            <div className="panel profile-row" key={p.id}>
              <div className="profile-row-main">
                <div className="profile-row-name">
                  {p.label}
                  {p.id === activeId && (
                    <span className="profile-row-active">active</span>
                  )}
                </div>
                <div className="profile-row-addresses mono">
                  {p.hlAddress && <span>HL {shortAddress(p.hlAddress)}</span>}
                  {p.polymarketAddress && (
                    <span>PM {shortAddress(p.polymarketAddress)}</span>
                  )}
                </div>
                {p.notes && <div className="profile-row-notes">{p.notes}</div>}
              </div>
              <div className="profile-row-actions">
                {p.id !== activeId && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => onSwitch(p.id)}
                  >
                    Make active
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setEditingId(p.id);
                    setAdding(false);
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => remove(p.id)}
                  disabled={profiles.length === 1}
                  title={
                    profiles.length === 1
                      ? "Keep at least one profile"
                      : "Delete this profile"
                  }
                >
                  Delete
                </button>
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  );
}
