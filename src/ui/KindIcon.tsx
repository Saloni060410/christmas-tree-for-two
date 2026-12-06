import type { ReactNode } from 'react'

const PATHS: Record<string, ReactNode> = {
  ball: <><circle cx="12" cy="14" r="6.5" /><path d="M10 7.5h4M12 4v3.5" /></>,
  star: <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5l-5.4 3 1.2-6L3.3 9.3l6.1-.7z" />,
  bell: <><path d="M5.5 17.5c1.6-1.6 2.3-3.6 2.3-6.5a4.2 4.2 0 018.4 0c0 2.9.7 4.9 2.3 6.5z" /><path d="M12 5V3M10.4 19.8a1.7 1.7 0 003.2 0" /></>,
  candy: <><path d="M8 21V9.5a4 4 0 018 0" /><path d="M8 17l3.2-1.6M8 13l3.2-1.6" /></>,
  heart: <path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0112 7.3a4.2 4.2 0 017.5 2.5C19.5 15.4 12 20 12 20z" />,
  bow: <><path d="M12 12L4.5 7.5v9zM12 12l7.5-4.5v9z" /><circle cx="12" cy="12" r="1.6" /></>,
  santa: <><path d="M7 11l5-7.5 5 7.5" /><circle cx="12" cy="3.3" r="1" /><path d="M6 11h12M7.5 11v3.2a4.5 4.5 0 009 0V11" /></>,
  snowman: <><circle cx="12" cy="7.5" r="3" /><circle cx="12" cy="16.2" r="4.8" /><path d="M9.6 4.2h4.8" /></>,
  sock: <path d="M8.5 3h6.5v9.5l4 3.2a3.2 3.2 0 01-2.1 5.6H9.5a2 2 0 01-2-2z" />,
  letter: <><rect x="3" y="6" width="18" height="13" rx="2.2" /><path d="M3.8 7.6l8.2 6 8.2-6" /></>,
}

export function KindIcon({ kind, size = 22 }: { kind: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[kind] ?? PATHS.ball}
    </svg>
  )
}
