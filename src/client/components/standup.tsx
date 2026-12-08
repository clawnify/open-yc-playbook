import { useState } from "preact/hooks";
import { ChevronRight } from "lucide-preact";
import { TileIcon } from "@clawnify/app/client";
import { useMission } from "../context";
import { PLAYS } from "../../shared/plays";
import { Toolbar, SectionHead, EmptyState } from "./ui";
import type { Metric } from "../types";

const PLAY_BY_NAME = Object.fromEntries(PLAYS.map((p) => [p.name, p]));

function currentMonday(): string {
  const d = new Date();
  const day = (d.getDay() + 6) % 7; // days since Monday
  d.setDate(d.getDate() - day);
  return d.toISOString().slice(0, 10);
}

export function Standup() {
  const { stats, standup, setView, metrics, saveMetric } = useMission();
  const goal = stats?.goal ?? 100;
  const customers = stats?.customers ?? 0;
  const pct = Math.min(100, goal ? Math.round((customers / goal) * 100) : 0);

  const week = currentMonday();
  const thisWeek = metrics.find((m) => m.week_start === week);

  return (
    <div class="page">
      <Toolbar title="Standup" />
      {!stats ? <StandupSkeleton /> : (
        <div class="content">
          <p class="page-intro">Your highest-leverage moves to the first {goal} customers.</p>

          {/* The one number that matters: a quota, so a tile with its progress bar. */}
          <div class="tile">
            <div class="tile-value">
              {customers}
              <span class="unit"> / {goal}</span>
            </div>
            <div class="tile-label">Customers won</div>
            <div class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={customers}
              aria-label="Customers won">
              <div class="progress-fill" style={{ width: `${pct}%` }} />
            </div>
            <div class="tile-meta">
              {thisWeek ? `+${thisWeek.new_customers} this week` : "No number logged this week yet"}
            </div>
          </div>

          {/* Today's moves */}
          <section>
            <SectionHead title="Today's moves" count={standup.length || undefined} />
            {standup.length === 0 ? (
              <EmptyState
                title="Nothing waiting"
                hint="Add prospects, launches, backlinks or trends and the next move shows up here."
                action={<button class="btn btn-secondary" onClick={() => setView("prospects")}>Open Warm outbound</button>}
              />
            ) : (
              <div class="card moves">
                {standup.map((m) => {
                  const play = PLAY_BY_NAME[m.play];
                  return (
                    <button class="move" key={`${m.play}-${m.status}`} onClick={() => setView(m.play)}>
                      {play && <TileIcon icon={play.icon} color={play.color} size={18} />}
                      <span class="move-body">
                        <span class="move-action">{m.action}</span>
                        <span class="move-sub">
                          {m.count} in {play?.label ?? m.play}
                        </span>
                      </span>
                      <span class="move-count">{m.count}</span>
                      <ChevronRight size={16} class="move-arrow" />
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <WeeklyNumber week={week} current={thisWeek} onSave={saveMetric} />
        </div>
      )}
    </div>
  );
}

/** Loading: the tile and the list of moves, as sunken bars. */
function StandupSkeleton() {
  return (
    <div class="content" aria-busy="true" aria-label="Loading">
      <span class="skeleton" style={{ width: "18rem" }} />
      <div class="tile">
        <span class="skeleton" style={{ width: "4rem", height: "1rem" }} />
        <span class="skeleton" style={{ width: "7rem", marginTop: "0.625rem" }} />
        <span class="skeleton" style={{ height: "0.375rem", marginTop: "0.875rem" }} />
      </div>
      <div class="card moves">
        {[70, 55, 62, 48].map((w, i) => (
          <div key={i} class="move">
            <span class="skeleton" style={{ width: "1.125rem", height: "1.125rem", borderRadius: "0.3rem" }} />
            <span class="move-body" style={{ gap: "0.375rem" }}>
              <span class="skeleton" style={{ width: `${w}%` }} />
              <span class="skeleton" style={{ width: "6rem", height: "0.625rem" }} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function WeeklyNumber({
  week,
  current,
  onSave,
}: {
  week: string;
  current?: Metric;
  onSave: (data: Partial<Metric>) => Promise<void>;
}) {
  const fields: { key: keyof Metric; label: string }[] = [
    { key: "new_customers", label: "New customers" },
    { key: "leads_added", label: "Leads added" },
    { key: "outreach_sent", label: "Outreach sent" },
    { key: "posts_published", label: "Posts published" },
  ];
  const [form, setForm] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, String(current?.[f.key] ?? "")])),
  );
  const [saving, setSaving] = useState(false);

  const submit = () => {
    setSaving(true);
    onSave({
      week_start: week,
      ...Object.fromEntries(fields.map((f) => [f.key, parseInt(form[f.key], 10) || 0])),
    })
      .finally(() => setSaving(false));
  };

  return (
    <section>
      <SectionHead title="This week's number" count={`Week of ${week}`} />
      <div class="card card-zone">
        <div class="metric-form">
          {fields.map((f) => (
            <label class="field" key={f.key}>
              <span>{f.label}</span>
              <input
                class="input"
                type="number"
                value={form[f.key]}
                onInput={(e) => setForm({ ...form, [f.key]: (e.target as HTMLInputElement).value })}
              />
            </label>
          ))}
        </div>
        <div class="form-actions">
          <button class="btn btn-primary" disabled={saving} onClick={submit}>
            {saving ? "Saving…" : "Save week"}
          </button>
        </div>
      </div>
    </section>
  );
}
