import type { JSX } from 'preact';

type P = JSX.SVGAttributes<SVGSVGElement>;
const base = { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;

export const Chevron = (p: P) => (
  <svg {...base} {...p} class={`chev ${p.class ?? ''}`}>
    <path d="M6 3.5 10.5 8 6 12.5" />
  </svg>
);
export const Search = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="7" cy="7" r="4.5" />
    <path d="m10.5 10.5 3 3" />
  </svg>
);
export const Close = (p: P) => (
  <svg {...base} {...p}>
    <path d="m4 4 8 8M12 4l-8 8" />
  </svg>
);
export const Plus = (p: P) => (
  <svg {...base} {...p}>
    <path d="M8 3v10M3 8h10" />
  </svg>
);
export const Refresh = (p: P) => (
  <svg {...base} {...p}>
    <path d="M13 8a5 5 0 1 1-1.5-3.6" />
    <path d="M13 2.5v3h-3" />
  </svg>
);
export const Folder = (p: P) => (
  <svg viewBox="0 0 16 16" fill="currentColor" {...p}>
    <path d="M1.5 4A1.5 1.5 0 0 1 3 2.5h3.2c.4 0 .8.16 1.06.44L8.5 4.2H13A1.5 1.5 0 0 1 14.5 5.7v6.8A1.5 1.5 0 0 1 13 14H3a1.5 1.5 0 0 1-1.5-1.5V4Z" opacity=".9" />
  </svg>
);
/** 開いたフォルダ。奥の板の手前に、右へ傾いたふたが見える */
export const FolderOpen = (p: P) => (
  <svg viewBox="0 0 16 16" fill="currentColor" {...p}>
    <path d="M1.5 4A1.5 1.5 0 0 1 3 2.5h3.2c.4 0 .8.16 1.06.44L8.5 4.2H12A1.5 1.5 0 0 1 13.5 5.7V6H5.1c-.9 0-1.7.57-2 1.42L1.5 12V4Z" opacity=".5" />
    <path d="M4.05 7.75A1.5 1.5 0 0 1 5.47 6.75h8.6a1 1 0 0 1 .95 1.32l-1.63 4.9A1.5 1.5 0 0 1 11.97 14H3a1 1 0 0 1-.95-1.32l2-4.93Z" opacity=".9" />
  </svg>
);
export const Pin = (p: P) => (
  <svg viewBox="0 0 16 16" fill="currentColor" {...p}>
    <path d="M9.5 1.5 14.5 6.5l-1.3.5-.9-.2-3 3 .3 2.4-1 .9L5.7 10.2 2.5 13.4l-.9-.9L4.8 9.3 1.9 6.4l.9-1 2.4.3 3-3-.2-.9z" />
  </svg>
);
export const Audio = (p: P) => (
  <svg {...base} {...p}>
    <path d="M2.5 6h2.5l3-2.5v9L5 10H2.5z" />
    <path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.5 3.5a6 6 0 0 1 0 9" />
  </svg>
);
export const Muted = (p: P) => (
  <svg {...base} {...p}>
    <path d="M2.5 6h2.5l3-2.5v9L5 10H2.5z" />
    <path d="m10.5 6 3 4M13.5 6l-3 4" />
  </svg>
);
export const Gear = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="8" cy="8" r="2.2" />
    <path d="M8 1.8v1.7M8 12.5v1.7M1.8 8h1.7M12.5 8h1.7M3.6 3.6l1.2 1.2M11.2 11.2l1.2 1.2M3.6 12.4l1.2-1.2M11.2 4.8l1.2-1.2" />
  </svg>
);
export const Star = (p: P) => (
  <svg viewBox="0 0 16 16" fill="currentColor" {...p}>
    <path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" />
  </svg>
);
export const PullRequest = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="4" cy="3.5" r="1.6" />
    <circle cx="4" cy="12.5" r="1.6" />
    <circle cx="12" cy="12.5" r="1.6" />
    <path d="M4 5.1v5.8M12 10.9V7a2 2 0 0 0-2-2H8.5M10 3 8.5 5 10 7" />
  </svg>
);
/** GitHub のマーク（塗り）。Pull Requests の見出しに使う */
export const GitHubMark = (p: P) => (
  <svg viewBox="0 0 16 16" fill="currentColor" {...p}>
    <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
  </svg>
);
/** しおり（塗り）。Bookmarks の見出しに使う（星は「お気に入りに出しているフォルダ」の印なので使わない） */
export const BookmarkMark = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4.5 2.5h7a.5.5 0 0 1 .5.5v10.5L8 10.5l-4 3V3a.5.5 0 0 1 .5-.5Z" fill="currentColor" />
  </svg>
);
/** 重なった 2 枚の四角。手前を塗り、奥は線。Tabs の見出しに使う */
export const TabsMark = (p: P) => (
  <svg {...base} {...p}>
    <rect x="2.5" y="5.5" width="8" height="8" rx="1.5" fill="currentColor" />
    <path d="M5.5 5.5V4A1.5 1.5 0 0 1 7 2.5h5A1.5 1.5 0 0 1 13.5 4v5a1.5 1.5 0 0 1-1.5 1.5h-1.5" />
  </svg>
);
