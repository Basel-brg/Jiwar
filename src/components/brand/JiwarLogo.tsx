interface JiwarLogoProps {
  className?: string;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
}

export function JiwarLogo({
  className = "",
  showTagline = false,
  size = "md",
}: JiwarLogoProps) {
  const iconDimensions =
    size === "sm" ? "h-9 w-9" : size === "lg" ? "h-12 w-12" : "h-10 w-10";
  const wordmarkClass =
    size === "sm" ? "text-xl" : size === "lg" ? "text-2xl" : "text-[22px]";

  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`${iconDimensions} shrink-0`}
      >
        <rect width="64" height="64" rx="15" fill="#1B4D3E" />
        <circle
          cx="32"
          cy="32"
          r="21"
          stroke="#FAF7F2"
          strokeOpacity="0.22"
          strokeWidth="2.5"
        />
        <path
          d="M32 11A21 21 0 1 1 13.8 42.5"
          stroke="#FAF7F2"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M32 17C36.5 17 40 20.5 40 25V32H24V25C24 20.5 27.5 17 32 17Z"
          stroke="#FAF7F2"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M22 32H42"
          stroke="#FAF7F2"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="32" cy="40.5" r="4.5" fill="#C85A28" />
        <circle cx="13.8" cy="42.5" r="3.5" fill="#E8A85A" />
      </svg>
      <span className="flex flex-col text-start leading-none">
        <span
          className={`${wordmarkClass} font-bold tracking-tight text-ink`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          جِوار
          <span className="ms-1.5 text-sm font-medium text-ink-muted">
            Jiwar
          </span>
        </span>
        {showTagline && (
          <span className="mt-1 text-xs font-medium text-ink-muted">
            الجمعية الذكية للأحياء
          </span>
        )}
      </span>
    </span>
  );
}
