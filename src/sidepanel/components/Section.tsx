import type { ComponentChildren } from 'preact';

interface Props {
  title: string;
  /** あれば、見出しの文字の代わりに出す。title は読み上げとツールチップに使う */
  icon?: ComponentChildren;
  count?: number;
  /** 件数をアクセント色のバッジにして目立たせる（畳んでいても気づけるように） */
  countAlert?: boolean;
  collapsed: boolean;
  onToggle: () => void;
  actions?: ComponentChildren;
  meta?: ComponentChildren;
  children: ComponentChildren;
}

export function Section({ title, icon, count, countAlert, collapsed, onToggle, actions, meta, children }: Props) {
  return (
    <section class={`section ${collapsed ? 'collapsed' : ''}`}>
      <div class="section-head">
        <button class="section-toggle" onClick={onToggle} aria-expanded={!collapsed}>
          {icon ? (
            <span class="section-icon" role="img" aria-label={title} title={title}>
              {icon}
            </span>
          ) : (
            <span>{title}</span>
          )}
          {count !== undefined && <span class={`section-count ${countAlert ? 'alert' : ''}`}>{count}</span>}
          {meta && <span class="pr-meta" style="margin-left:auto">{meta}</span>}
        </button>
        {actions && <div class="section-actions">{actions}</div>}
      </div>
      <div class="section-body">
        <div>{children}</div>
      </div>
    </section>
  );
}
