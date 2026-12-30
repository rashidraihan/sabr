// Sabr's own tab icons. Each has a move that plays when its tab is opened (class "go").
import type { ReactNode } from "react";

const P = ({ d }: { d: string }) => <path d={d} />;

const ICONS: Record<string, ReactNode> = {
  today: (
    <>
      <P d="M19 12v8H4V5h11" />
      <path className="draw" pathLength={1} strokeWidth="3" d="M8 11.5l4 4L21 5" />
    </>
  ),
  habits: (
    <>
      <g className="clash-l">
        <P d="M4 4l12 12M13.500 18.500l5-5M16 16l4 4" />
      </g>
      <g className="clash-r">
        <P d="M20 4L8 16M10.500 18.500l-5-5M8 16l-4 4" />
      </g>
      <path className="spark" stroke="#e0a82e" d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </>
  ),
  calendar: (
    <>
      <P d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5" />
      <g className="lock-on">
        <circle cx="12" cy="15" r="2.6" />
      </g>
    </>
  ),
  streaks: (
    <>
      {Array.from({ length: 9 }, (_, i) => (
        <rect
          key={i}
          className="ignite"
          style={{ animationDelay: `${((i % 3) + 2 - Math.floor(i / 3)) * 70}ms` }}
          x={3 + (i % 3) * 6.5}
          y={3 + Math.floor(i / 3) * 6.5}
          width="5"
          height="5"
          rx="1"
          fill="currentColor"
          stroke="none"
        />
      ))}
    </>
  ),
  profile: (
    <>
      <P d="M12 2l9 5v7l-9 8-9-8V7z" />
      <g className="rise">
        <P d="M8 13l4-4 4 4M8 17l4-4 4 4" />
      </g>
    </>
  ),
};

export function TabIcon({ name, className }: { name: string; className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}
