export function SurakshaLogo({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="suraksha-shield-grad" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#135D56" />
          <stop offset="100%" stopColor="#0C3B38" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" rx="13" fill="url(#suraksha-shield-grad)" />
      <path
        d="M22 9.5L32.5 13.8V21.5C32.5 28.1 28 33.4 22 35.5C16 33.4 11.5 28.1 11.5 21.5V13.8L22 9.5Z"
        stroke="#A7E3D7"
        strokeWidth="1.75"
        fill="rgba(255,255,255,0.06)"
      />
      <path
        d="M22 27.2C22 27.2 16.5 23.7 16.5 19.7C16.5 17.9 17.9 16.6 19.5 16.6C20.6 16.6 21.5 17.2 22 18C22.5 17.2 23.4 16.6 24.5 16.6C26.1 16.6 27.5 17.9 27.5 19.7C27.5 23.7 22 27.2 22 27.2Z"
        fill="#F4A261"
      />
    </svg>
  );
}
