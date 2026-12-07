import type { ComponentChildren } from 'preact';

function Svg({ children, size = 24 }: { children: ComponentChildren; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const IconHome = () => (
  <Svg>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V20h5v-6h4v6h5V9.5" />
  </Svg>
);

export const IconDumbbell = () => (
  <Svg>
    <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />
  </Svg>
);

export const IconBowl = () => (
  <Svg>
    <path d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z" />
    <path d="M8 4.5c0 1.5 1.5 1.5 1.5 3M12 3.5c0 1.5 1.5 1.5 1.5 3M16 4.5c0 1.5 1.5 1.5 1.5 3" />
  </Svg>
);

export const IconScale = () => (
  <Svg>
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
    <path d="M8 10a4 4 0 0 1 8 0" />
    <path d="M12 10l1.8-2" />
  </Svg>
);

export const IconChart = () => (
  <Svg>
    <path d="M4 19h16" />
    <path d="M5 15l4-4 3 3 6-7" />
    <path d="M15 7h3v3" />
  </Svg>
);

export const IconSettings = () => (
  <Svg>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </Svg>
);

export const IconBack = () => (
  <Svg size={26}>
    <path d="M15 5l-7 7 7 7" />
  </Svg>
);

export const IconCamera = () => (
  <Svg size={20}>
    <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </Svg>
);

export const IconPlus = () => (
  <Svg size={20}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
