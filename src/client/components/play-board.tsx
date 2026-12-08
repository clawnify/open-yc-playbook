import { useState, useMemo } from "preact/hooks";
import { Plus, ExternalLink, Trash2, Pencil, Search } from "lucide-preact";
import { TileIcon } from "@clawnify/app/client";
import { useMission } from "../context";
import { statusesFor, primaryField, type Play, type PlayConfig, type Field } from "../../shared/plays";
import { Toolbar, EmptyState } from "./ui";
import type { Item } from "../types";

/** A status as people read it: "outreach_sent" → "Outreach sent". The stored value is unchanged. */
function statusLabel(s: string) {
  const t = s.replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function PlayBoard({ play }: { play: PlayConfig }) {
  const { items, loading, addItem, updateItem, deleteItem } = useMission();
  const [search, setSearch] = useState("");
  const rows = items[play.name] ?? [];
  const statuses = statusesFor(play);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    const cols = play.searchable;
    return rows.filter((r) => cols.some((c) => String(r[c] ?? "").toLowerCase().includes(q)));
  }, [rows, search, play.searchable]);

  const grouped = useMemo(() => {
    const map: Record<string, Item[]> = {};
    for (const s of statuses) map[s] = [];
    for (const r of filtered) (map[r.status] ?? (map[r.status] = [])).push(r);
    return map;
  }, [filtered, statuses]);

  return (
    <div class="page-fill">
      <Toolbar title={play.label} tile={<TileIcon icon={play.icon} color={play.color} size={18} />}
        count={loading && rows.length === 0 ? undefined : rows.length} />
      <div class="filter-bar">
        <div class="search">
          <Search size={14} />
          <input
            class="input"
            type="search"
            aria-label={`Search ${play.label.toLowerCase()}`}
            placeholder={`Search ${play.label.toLowerCase()}…`}
            value={search}
            onInput={(e) => setSearch((e.target as HTMLInputElement).value)}
          />
        </div>
      </div>

      <div class="board-wrap">
        <p class="page-intro">
          <strong>Play {play.n}: {play.title}.</strong> {play.blurb}
        </p>
        {loading && rows.length === 0 ? (
          <BoardSkeleton columns={statuses.length} />
        ) : search.trim() && filtered.length === 0 ? (
          <EmptyState
            title={`Nothing in ${play.label} matches “${search.trim()}”`}
            hint="The search looks at every column of this play."
            action={<button class="btn btn-secondary" onClick={() => setSearch("")}>Clear search</button>}
          />
        ) : (
          <div class="board">
            {statuses.map((status) => (
              <Column
                key={status}
                play={play}
                status={status}
                items={grouped[status] ?? []}
                onAdd={(data) => addItem(play.name, { ...data, status })}
                onMove={(id, s) => updateItem(play.name, id, { status: s })}
                onEdit={(id, data) => updateItem(play.name, id, data)}
                onDelete={(id) => deleteItem(play.name, id)}
                statuses={statuses}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Loading: the columns and a few cards, as sunken shapes. */
function BoardSkeleton({ columns }: { columns: number }) {
  return (
    <div class="board" aria-busy="true" aria-label="Loading">
      {Array.from({ length: columns }, (_, i) => (
        <div key={i} class="column">
          <div class="column-head"><span class="skeleton" style={{ width: "5rem" }} /></div>
          <div class="column-cards">
            {Array.from({ length: i % 2 ? 1 : 2 }, (_, j) => (
              <div key={j} class="item-card">
                <span class="skeleton" style={{ width: "60%" }} />
                <span class="skeleton" style={{ width: "85%", height: "0.625rem" }} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Column({
  play,
  status,
  items,
  statuses,
  onAdd,
  onMove,
  onEdit,
  onDelete,
}: {
  play: Play;
  status: string;
  items: Item[];
  statuses: string[];
  onAdd: (data: Record<string, unknown>) => Promise<void> | void;
  onMove: (id: number, status: string) => void;
  onEdit: (id: number, data: Record<string, unknown>) => void;
  onDelete: (id: number) => void;
}) {
  const [adding, setAdding] = useState(false);

  return (
    <div class="column">
      <div class="column-head">
        <span class="column-label">{statusLabel(status)}</span>
        <span class="column-count">{items.length}</span>
        <button class="icon-btn" onClick={() => setAdding(true)} aria-label={`Add to ${statusLabel(status)}`}>
          <Plus size={16} />
        </button>
      </div>

      {adding && (
        <ItemForm
          play={play}
          onSubmit={async (data) => {
            await onAdd(data);
            setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      )}

      {items.length > 0 && (
        <div class="column-cards">
          {items.map((item) => (
            <Card
              key={item.id}
              play={play}
              item={item}
              statuses={statuses}
              onMove={onMove}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Card({
  play,
  item,
  statuses,
  onMove,
  onEdit,
  onDelete,
}: {
  play: Play;
  item: Item;
  statuses: string[];
  onMove: (id: number, status: string) => void;
  onEdit: (id: number, data: Record<string, unknown>) => void;
  onDelete: (id: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const primary = primaryField(play);
  const name = String(item[primary.name] ?? "—");

  if (editing) {
    return (
      <div class="item-card item-card-editing">
        <ItemForm
          play={play}
          initial={item}
          onSubmit={(data) => {
            onEdit(item.id, data);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  const meta = play.fields.filter(
    (f) => f.type !== "status" && f.name !== primary.name && f.name !== "notes" && String(item[f.name] ?? "").trim(),
  );

  return (
    <div class="item-card">
      <div class="item-name">{name}</div>

      {meta.length > 0 && (
        <div class="item-meta">
          {meta.map((f) => (
            <FieldChip key={f.name} field={f} value={item[f.name]} />
          ))}
        </div>
      )}

      {String(item.notes ?? "").trim() && <div class="item-notes">{String(item.notes)}</div>}

      <div class="item-foot">
        <select
          class="input"
          aria-label={`Status of ${name}`}
          value={item.status}
          onChange={(e) => onMove(item.id, (e.target as HTMLSelectElement).value)}
        >
          {statuses.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>

        {confirming ? (
          <span class="item-actions shown">
            <button class="btn btn-danger" onClick={() => onDelete(item.id)}>
              Delete
            </button>
            <button class="btn btn-ghost" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </span>
        ) : (
          <span class="item-actions">
            <button class="icon-btn" onClick={() => setEditing(true)} aria-label={`Edit ${name}`}>
              <Pencil size={14} />
            </button>
            <button class="icon-btn icon-btn-danger" onClick={() => setConfirming(true)} aria-label={`Delete ${name}`}>
              <Trash2 size={14} />
            </button>
          </span>
        )}
      </div>
    </div>
  );
}

function FieldChip({ field, value }: { field: Field; value: unknown }) {
  const v = String(value ?? "");
  if (field.type === "url") {
    return (
      <a class="chip" href={v} target="_blank" rel="noreferrer">
        <ExternalLink size={12} /> {field.label}
      </a>
    );
  }
  if (field.type === "select") return <span class="chip">{v}</span>;
  return (
    <span class="chip">
      {field.label}: {v}
    </span>
  );
}

function ItemForm({
  play,
  initial,
  onSubmit,
  onCancel,
}: {
  play: Play;
  initial?: Item;
  onSubmit: (data: Record<string, unknown>) => Promise<void> | void;
  onCancel: () => void;
}) {
  const editable = play.fields.filter((f) => f.type !== "status");
  const [form, setForm] = useState<Record<string, string>>(() =>
    Object.fromEntries(editable.map((f) => [f.name, String(initial?.[f.name] ?? "")])),
  );
  const [busy, setBusy] = useState(false);

  const set = (name: string, value: string) => setForm((f) => ({ ...f, [name]: value }));

  const submit = async () => {
    const primary = primaryField(play);
    if (!String(form[primary.name] ?? "").trim()) return;
    setBusy(true);
    try {
      await onSubmit(form);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="item-form">
      {editable.map((f) => (
        <label class="field" key={f.name}>
          <span>{f.label}</span>
          {f.type === "textarea" ? (
            <textarea
              class="input"
              rows={2}
              placeholder={f.placeholder}
              value={form[f.name]}
              onInput={(e) => set(f.name, (e.target as HTMLTextAreaElement).value)}
            />
          ) : f.type === "select" ? (
            <select class="input" value={form[f.name]} onChange={(e) => set(f.name, (e.target as HTMLSelectElement).value)}>
              {f.options?.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          ) : (
            <input
              class={f.type === "number" ? "input tnum" : "input"}
              type={f.type === "number" ? "number" : "text"}
              placeholder={f.placeholder}
              value={form[f.name]}
              onInput={(e) => set(f.name, (e.target as HTMLInputElement).value)}
            />
          )}
        </label>
      ))}
      <div class="form-actions">
        <button class="btn btn-primary" disabled={busy} onClick={submit}>
          {initial ? "Save" : "Add"}
        </button>
        <button class="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
