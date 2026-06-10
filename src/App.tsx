import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { Dashboard } from "./components/Dashboard";
import { Onboarding } from "./components/Onboarding";
import { PerpsView } from "./components/PerpsView";
import { PredictionsView } from "./components/PredictionsView";
import { ProfileSwitcher } from "./components/ProfileSwitcher";
import { ProfilesView } from "./components/ProfilesView";
import { useAggregateSnapshot } from "./hooks/useAggregateSnapshot";
import { usePolymarket } from "./hooks/usePolymarket";
import { timeAgo } from "./lib/format";
import {
  loadActiveProfileId,
  loadProfiles,
  saveActiveProfileId,
  saveProfiles,
  type Profile,
} from "./lib/profiles";
import { loadSettings } from "./lib/settings";

type Tab = "dashboard" | "perps" | "predictions" | "profiles";

const TABS: { id: Tab; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "perps", label: "Perps" },
  { id: "predictions", label: "Predictions" },
  { id: "profiles", label: "Profiles" },
];

export default function App() {
  const [profiles, setProfiles] = useState<Profile[]>(() => loadProfiles());
  const [activeId, setActiveId] = useState<string>(
    () => loadActiveProfileId() ?? "",
  );
  const [tab, setTab] = useState<Tab>("dashboard");
  const settings = useMemo(() => loadSettings(), []);

  const active =
    profiles.find((p) => p.id === activeId) ?? profiles[0] ?? null;

  useEffect(() => {
    saveProfiles(profiles);
  }, [profiles]);

  useEffect(() => {
    if (active) saveActiveProfileId(active.id);
  }, [active]);

  // Array identity does not matter here: useAggregateSnapshot keys its
  // effect off the address signature, not the array reference.
  const hlWallets = active?.hlAddress
    ? [{ address: active.hlAddress, label: active.label }]
    : [];

  const hl = useAggregateSnapshot(hlWallets, settings.hlRefreshSeconds * 1000);
  const pm = usePolymarket(
    active?.polymarketAddress ?? "",
    settings.pmRefreshSeconds * 1000,
  );

  if (!active) {
    return (
      <Onboarding
        onCreate={(profile) => {
          setProfiles([profile]);
          setActiveId(profile.id);
          setTab("dashboard");
        }}
      />
    );
  }

  const lastUpdated = Math.max(hl.lastUpdated ?? 0, pm.lastUpdated ?? 0);

  return (
    <div className="app">
      <header className="header">
        <div className="wordmark">Dugout</div>
        <nav className="tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tab ${tab === t.id ? "tab-active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="header-right">
          {lastUpdated > 0 && (
            <span className="updated num">updated {timeAgo(lastUpdated)}</span>
          )}
          <ProfileSwitcher
            profiles={profiles}
            activeId={active.id}
            onSwitch={setActiveId}
            onManage={() => setTab("profiles")}
          />
        </div>
      </header>

      <main className="main">
        {tab === "dashboard" && <Dashboard profile={active} hl={hl} pm={pm} />}
        {tab === "perps" && <PerpsView profile={active} hl={hl} />}
        {tab === "predictions" && <PredictionsView profile={active} pm={pm} />}
        {tab === "profiles" && (
          <ProfilesView
            profiles={profiles}
            activeId={active.id}
            onChange={setProfiles}
            onSwitch={setActiveId}
          />
        )}
      </main>
    </div>
  );
}
