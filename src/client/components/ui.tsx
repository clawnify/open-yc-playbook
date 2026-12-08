import type { ComponentChildren } from "preact";

/**
 * The page toolbar: 40px, the same height as the sidebar's brand row so their
 * rules run across as one line. An optional tile, the title in 14px / 600 with
 * its count beside it, and the page's actions at the right.
 */
export function Toolbar({ title, tile, count, children }: {
  title: string;
  tile?: ComponentChildren;
  count?: ComponentChildren;
  children?: ComponentChildren;
}) {
  return (
    <header class="toolbar">
      <div class="toolbar-title">
        {tile}
        <h1>{title}</h1>
        {count !== undefined && <span class="toolbar-count">{count}</span>}
      </div>
      {children && <div class="toolbar-actions">{children}</div>}
    </header>
  );
}

/** A section's title row: sentence case, 17px / 600, its count beside it, actions at the right. */
export function SectionHead({ title, count, children }: {
  title: string;
  count?: ComponentChildren;
  children?: ComponentChildren;
}) {
  return (
    <div class="section-head">
      <h2 class="card-title">
        {title}
        {count !== undefined && <span class="count">{count}</span>}
      </h2>
      {children}
    </div>
  );
}

/** An empty state offers a way forward: one line, then the action. Never inside a card. */
export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ComponentChildren }) {
  return (
    <div class="empty">
      <p class="empty-title">{title}</p>
      {hint && <p class="empty-hint">{hint}</p>}
      {action}
    </div>
  );
}
