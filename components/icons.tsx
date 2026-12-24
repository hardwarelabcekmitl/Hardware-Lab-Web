// ไอคอนชุดเดียวทั้งเว็บ วาดเอง ตาราง 24 เส้นหนา 1.75 (กำหนดใน .icon ของ app.css)
// เพิ่มไอคอนใหม่ให้เพิ่ม <symbol> ที่นี่ ห้ามผสมไอคอนจากชุดอื่น

export function Icon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <svg
      className={className ? `icon ${className}` : "icon"}
      aria-hidden="true"
    >
      <use href={`#i-${name}`} />
    </svg>
  );
}

export function IconSprite() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="0"
      height="0"
      style={{ position: "absolute" }}
      aria-hidden="true"
    >
      <symbol id="i-home" viewBox="0 0 24 24">
        <path d="m3.5 11 8.5-7 8.5 7" />
        <path d="M6 9.5V20h12V9.5" />
        <path d="M10 20v-5.5h4V20" />
      </symbol>
      <symbol id="i-users" viewBox="0 0 24 24">
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
        <circle cx="17.5" cy="9" r="2.5" />
        <path d="M17 14.6c2.4.2 4 1.7 4.5 4.4" />
      </symbol>
      <symbol id="i-user" viewBox="0 0 24 24">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20.5c.8-4 3.9-6 8-6s7.2 2 8 6" />
      </symbol>
      <symbol id="i-layers" viewBox="0 0 24 24">
        <path d="M12 3 3 8l9 5 9-5-9-5Z" />
        <path d="m3 12.5 9 5 9-5" />
        <path d="m3 17 9 5 9-5" />
      </symbol>
      <symbol id="i-branch" viewBox="0 0 24 24">
        <circle cx="6" cy="5.5" r="2" />
        <circle cx="6" cy="18.5" r="2" />
        <circle cx="18" cy="8" r="2" />
        <path d="M6 7.5v9" />
        <path d="M18 10c0 3.5-3 4.5-6 4.5H6" />
      </symbol>
      <symbol id="i-calendar" viewBox="0 0 24 24">
        <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
        <path d="M3.5 10h17M8 3v4M16 3v4" />
      </symbol>
      <symbol id="i-image" viewBox="0 0 24 24">
        <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
        <circle cx="9" cy="10" r="1.6" />
        <path d="m4 17.5 5-4.5 3.5 3 3-2.5 4.5 4" />
      </symbol>
      <symbol id="i-sliders" viewBox="0 0 24 24">
        <path d="M4 7h9M19 7h1M4 17h3M13 17h7" />
        <circle cx="16" cy="7" r="2.5" />
        <circle cx="10" cy="17" r="2.5" />
      </symbol>
      <symbol id="i-search" viewBox="0 0 24 24">
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </symbol>
      <symbol id="i-x" viewBox="0 0 24 24">
        <path d="m6 6 12 12M18 6 6 18" />
      </symbol>
      <symbol id="i-pencil" viewBox="0 0 24 24">
        <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
        <path d="m14.5 7.5 3 3" />
      </symbol>
      <symbol id="i-cap" viewBox="0 0 24 24">
        <path d="M2.5 9.5 12 5l9.5 4.5L12 14 2.5 9.5Z" />
        <path d="M6.5 11.6v4.2c1.4 1.5 3.3 2.2 5.5 2.2s4.1-.7 5.5-2.2v-4.2" />
        <path d="M21.5 9.5v5" />
      </symbol>
      <symbol id="i-heart" viewBox="0 0 24 24">
        <path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z" />
      </symbol>
      <symbol id="i-check" viewBox="0 0 24 24">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </symbol>
      <symbol id="i-sprout" viewBox="0 0 24 24">
        <path d="M12 20.5v-8.5" />
        <path d="M12 13c0-3.2-2.2-5.2-6.5-5.2 0 3.7 2.2 5.2 6.5 5.2Z" />
        <path d="M12 10.5c0-3.3 2.3-5.8 7-5.8 0 3.8-2.3 5.8-7 5.8Z" />
      </symbol>
      <symbol id="i-circle" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="7.5" />
      </symbol>
      <symbol id="i-chevron" viewBox="0 0 24 24">
        <path d="m6 9 6 6 6-6" />
      </symbol>
      <symbol id="i-code" viewBox="0 0 24 24">
        <path d="m8 7.5-4.5 4.5L8 16.5M16 7.5l4.5 4.5-4.5 4.5" />
        <path d="m13.5 5-3 14" />
      </symbol>
      <symbol id="i-chart" viewBox="0 0 24 24">
        <path d="M4 4v16h16" />
        <path d="M8.5 16v-4M13 16V8M17.5 16v-6.5" />
      </symbol>
      <symbol id="i-chip" viewBox="0 0 24 24">
        <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />
        <rect x="10" y="10" width="4" height="4" rx=".5" />
        <path d="M10 6.5v-3M14 6.5v-3M10 20.5v-3M14 20.5v-3M6.5 10h-3M6.5 14h-3M20.5 10h-3M20.5 14h-3" />
      </symbol>
      <symbol id="i-trophy" viewBox="0 0 24 24">
        <path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0V4Z" />
        <path d="M7.5 6h-3c0 2.9 1.2 4.5 3.4 4.8M16.5 6h3c0 2.9-1.2 4.5-3.4 4.8" />
        <path d="M12 14v3.5M9.5 17.5h5M8.5 20.5h7" />
      </symbol>
      <symbol id="i-instagram" viewBox="0 0 24 24">
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17 7h.01" />
      </symbol>
      <symbol id="i-mail" viewBox="0 0 24 24">
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="m4 7.5 8 6 8-6" />
      </symbol>
      <symbol id="i-logout" viewBox="0 0 24 24">
        <path d="M9.5 4.5H6A1.5 1.5 0 0 0 4.5 6v12A1.5 1.5 0 0 0 6 19.5h3.5" />
        <path d="m15 8 4 4-4 4M19 12H9.5" />
      </symbol>
      <symbol id="i-expand" viewBox="0 0 24 24">
        <path d="M14.5 4.5h5v5M9.5 19.5h-5v-5M19.5 4.5 13.5 10.5M4.5 19.5l6-6" />
      </symbol>
      <symbol id="i-chevron-left" viewBox="0 0 24 24">
        <path d="m14.5 6-6 6 6 6" />
      </symbol>
      <symbol id="i-chevron-right" viewBox="0 0 24 24">
        <path d="m9.5 6 6 6-6 6" />
      </symbol>
      <symbol id="i-file" viewBox="0 0 24 24">
        <path d="M13.5 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5l-5-5Z" />
        <path d="M13.5 3.5v5h5" />
        <path d="M9 13h6M9 16.5h4" />
      </symbol>
      <symbol id="i-book" viewBox="0 0 24 24">
        <path d="M4.5 5.5A1.5 1.5 0 0 1 6 4h12.5v13H6a1.5 1.5 0 0 0-1.5 1.5v-13Z" />
        <path d="M4.5 18.5A1.5 1.5 0 0 0 6 20h12.5v-3" />
        <path d="M8.5 8h6" />
      </symbol>
      <symbol id="i-link" viewBox="0 0 24 24">
        <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
        <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
      </symbol>
      <symbol id="i-upload" viewBox="0 0 24 24">
        <path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9" />
        <path d="M4.5 15v3A1.5 1.5 0 0 0 6 19.5h12a1.5 1.5 0 0 0 1.5-1.5v-3" />
      </symbol>
      <symbol id="i-send" viewBox="0 0 24 24">
        <path d="M5 12 19.5 5 15 19.5l-3.2-6.3L5 12Z" />
        <path d="m11.8 13.2 7.7-8.2" />
      </symbol>
      <symbol id="i-chat" viewBox="0 0 24 24">
        <path d="M5 5.5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-4.5 3.5v-3.5H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z" />
      </symbol>
      <symbol id="i-reply" viewBox="0 0 24 24">
        <path d="M10 7 5 12l5 5" />
        <path d="M5 12h9a5 5 0 0 1 5 5v1" />
      </symbol>
      <symbol id="i-github" viewBox="0 0 24 24">
        <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
      </symbol>
      <symbol id="i-linkedin" viewBox="0 0 24 24">
        <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
        <path d="M8 10.5V16M8 7.5v.01M11.5 16v-5.5M11.5 13a2.5 2.5 0 0 1 5 0v3" />
      </symbol>
      <symbol id="i-facebook" viewBox="0 0 24 24">
        <path d="M17 3.5h-2.5A4 4 0 0 0 10.5 7.5V10H8v3.5h2.5v7H14v-7h2.6l.4-3.5h-3V7.8c0-.5.4-.8.8-.8H17Z" />
      </symbol>
      <symbol id="i-globe" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5Z" />
      </symbol>
      <symbol id="i-pin" viewBox="0 0 24 24">
        <path d="M19 10c0 5.2-7 10.5-7 10.5S5 15.2 5 10a7 7 0 0 1 14 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </symbol>
      <symbol id="i-clock" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </symbol>
      <symbol id="i-plus" viewBox="0 0 24 24">
        <path d="M12 5v14M5 12h14" />
      </symbol>
      <symbol id="i-list" viewBox="0 0 24 24">
        <path d="m4 6.5 1.6 1.6L8.5 5" />
        <path d="M11.5 6.5H20" />
        <path d="m4 12.5 1.6 1.6 2.9-3.1" />
        <path d="M11.5 12.5H20" />
        <circle cx="6" cy="18.5" r="1.6" />
        <path d="M11.5 18.5H20" />
      </symbol>
      <symbol id="i-flag" viewBox="0 0 24 24">
        <path d="M6 20.5v-16" />
        <path d="M6 5.5h11l-2.2 3.5 2.2 3.5H6" />
      </symbol>
      <symbol id="i-bell" viewBox="0 0 24 24">
        <path d="M6.5 16.5v-5.2a5.5 5.5 0 0 1 11 0v5.2l1.5 2H5l1.5-2Z" />
        <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
      </symbol>
      <symbol id="i-eye" viewBox="0 0 24 24">
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
        <circle cx="12" cy="12" r="3" />
      </symbol>
      <symbol id="i-download" viewBox="0 0 24 24">
        <path d="M12 4.5v11M7.5 11 12 15.5 16.5 11" />
        <path d="M4.5 15v3A1.5 1.5 0 0 0 6 19.5h12a1.5 1.5 0 0 0 1.5-1.5v-3" />
      </symbol>
      <symbol id="i-arrow" viewBox="0 0 24 24">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </symbol>
      <symbol id="i-undo" viewBox="0 0 24 24">
        <path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6" />
      </symbol>
      <symbol id="i-redo" viewBox="0 0 24 24">
        <path d="m15 7 5 5-5 5M20 12H10a6 6 0 0 0-6 6" />
      </symbol>
      <symbol id="i-help" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.5v.01" />
      </symbol>
      <symbol id="i-rotate" viewBox="0 0 24 24">
        <path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5" />
      </symbol>
      <symbol id="i-turn-left" viewBox="0 0 24 24">
        <path d="M5 13a7 7 0 0 1 12-5M5 13l-2.5-3M5 13l3.5-2" />
      </symbol>
      <symbol id="i-turn-right" viewBox="0 0 24 24">
        <path d="M19 13a7 7 0 0 0-12-5M19 13l2.5-3M19 13l-3.5-2" />
      </symbol>
      <symbol id="i-copy" viewBox="0 0 24 24">
        <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
        <path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
      </symbol>
      <symbol id="i-trash" viewBox="0 0 24 24">
        <path d="M4.5 7h15M9 7V4.5h6V7M6.5 7l.8 12.5h9.4L17.5 7" />
      </symbol>
      <symbol id="i-marquee" viewBox="0 0 24 24">
        <path d="M4.5 8V4.5H8M16 4.5h3.5V8M19.5 16v3.5H16M8 19.5H4.5V16M9 12l2 2 4-4" />
      </symbol>
    </svg>
  );
}
