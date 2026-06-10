import { useEffect, useRef, useState } from "react";
import type { Profile } from "../lib/profiles";

type Props = {
  profiles: Profile[];
  activeId: string;
  onSwitch: (id: string) => void;
  onManage: () => void;
};

export function ProfileSwitcher({ profiles, activeId, onSwitch, onManage }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const active = profiles.find((p) => p.id === activeId);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div className="profile-switcher" ref={ref}>
      <button
        type="button"
        className={`profile-trigger ${open ? "profile-trigger-open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        title="Switch profile"
      >
        <span className="profile-trigger-label">Profile</span>
        <span className="profile-trigger-name">{active?.label ?? "None"}</span>
      </button>
      {open && (
        <div className="profile-menu">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`profile-menu-item ${p.id === activeId ? "profile-menu-active" : ""}`}
              onClick={() => {
                onSwitch(p.id);
                setOpen(false);
              }}
            >
              <span>{p.label}</span>
              {p.id === activeId && <span className="profile-menu-mark">active</span>}
            </button>
          ))}
          <div className="profile-menu-divider" />
          <button
            type="button"
            className="profile-menu-item profile-menu-manage"
            onClick={() => {
              onManage();
              setOpen(false);
            }}
          >
            Manage profiles
          </button>
        </div>
      )}
    </div>
  );
}
