const paths = {
  dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  fairs: "M4 10l8-6 8 6v10H4z M9 20v-6h6v6",
  program: "M3 6h18v15H3z M7 3v6 M17 3v6 M3 11h18 M7 15h4",
  map: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15",
  staffing: "M8 5H5v16h14V5h-3 M8 3h8v5H8z M8 12h8 M8 16h8",
  planning: "M3 4h18v16H3z M3 10h18 M9 10v10 M15 10v10",
  team: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-4 M16 3a4 4 0 0 1 0 8",
  artisans: "M12 3 3 8v2h18V8z M5 10v9 M10 10v9 M14 10v9 M19 10v9 M3 21h18",
  statistics: "M4 4v16h16 M8 16v-4 M12 16V9 M16 16V6",
  bell: "M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  eyeOff: "M3 3l18 18 M10 10a3 3 0 0 0 4 4 M7 7c-3 2-5 5-5 5s4 7 10 7a10 10 0 0 0 5-1.5 M10 5.2A10 10 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3 3.5",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1 1 M18 18l1 1 M5 19l1-1 M18 6l1-1",
  moon: "M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z",
  cloud: "M7 17h11a4 4 0 0 0 0-8h-1A5 5 0 0 0 7 8a4.5 4.5 0 0 0 0 9Z",
  rain: "M7 15h11a3 3 0 0 0 0-6h-1A5 5 0 0 0 7 8a3.5 3.5 0 0 0 0 7Z M9 18l-1 3 M13 18l-1 3 M17 18l-1 3",
  storm: "M7 15h11a3 3 0 0 0 0-6h-1A5 5 0 0 0 7 8a3.5 3.5 0 0 0 0 7Z M13 14l-3 5h4l-3 4",
  snow: "M12 3v18 M4 8l16 8 M4 16l16-8",
  fog: "M5 8h14 M3 12h18 M5 16h14",
  unknown: "M9 8a3 3 0 1 1 4 3c-1 .5-1 1-1 2 M12 17h.01",
  close: "M6 6l12 12 M18 6L6 18",
  arrowRight: "M4 12h15m-6-6 6 6-6 6",
  pin: "M19 9a7 7 0 1 0-14 0c0 5 7 11 7 11s7-6 7-11Z M12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z M15 15l5 5",
  more: "M5 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z M19 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 11v5 M12 7.5h.01",
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z",
  lock: "M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18",
  calendarAdd: "M3 6h18v15H3z M7 3v6 M17 3v6 M3 11h18 M12 14v5 M9.5 16.5h5",
};

export type IconName = keyof typeof paths;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
