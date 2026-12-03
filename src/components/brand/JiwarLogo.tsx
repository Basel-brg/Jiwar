interface JiwarLogoProps {
  variant?: "horizontal" | "vertical" | "mark" | "simple";
  tone?: "primary" | "reverse" | "mono-ink" | "mono-white";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  showTagline?: boolean;
  className?: string;
}

export function JiwarLogo({
  variant = "horizontal",
  tone = "primary",
  size = "md",
  className = "",
}: JiwarLogoProps) {
  // Page 4 Rule: Horizontal minimum height is 40px; below 40px ("xs"), fall back to "simple"
  let resolvedVariant = variant;
  if (size === "xs" && variant === "horizontal") {
    resolvedVariant = "simple";
  }

  // Map mono tones for simple variant (simple only has primary and reverse)
  let resolvedTone = tone;
  if (resolvedVariant === "simple") {
    if (tone === "mono-white") resolvedTone = "reverse";
    if (tone === "mono-ink") resolvedTone = "primary";
  }

  const svgPath = `/brand/svg/jiwar-${resolvedVariant}-${resolvedTone}.svg`;

  let sizeClasses = "";
  let width = 1060;
  let height = 240;

  if (resolvedVariant === "horizontal") {
    width = 1060;
    height = 240;
    if (size === "sm") sizeClasses = "h-10 w-auto"; // min 40px per page 4
    else if (size === "md") sizeClasses = "h-11 w-auto";
    else if (size === "lg") sizeClasses = "h-12 sm:h-14 w-auto";
    else if (size === "xl") sizeClasses = "h-16 w-auto";
    else sizeClasses = "h-10 w-auto";
  } else if (resolvedVariant === "vertical") {
    width = 685;
    height = 590;
    // Page 4 Rule: Vertical with tagline requires minimum width 280px
    if (size === "xs" || size === "sm") sizeClasses = "w-[280px] h-auto";
    else if (size === "md") sizeClasses = "w-[300px] sm:w-[320px] h-auto";
    else if (size === "lg") sizeClasses = "w-[340px] sm:w-[380px] h-auto";
    else if (size === "xl") sizeClasses = "w-[420px] sm:w-[460px] h-auto";
    else sizeClasses = "w-[280px] h-auto";
  } else if (resolvedVariant === "mark") {
    width = 580;
    height = 392;
    if (size === "xs") sizeClasses = "h-8 w-auto";
    else if (size === "sm") sizeClasses = "h-10 w-auto";
    else if (size === "md") sizeClasses = "h-14 w-auto";
    else if (size === "lg") sizeClasses = "h-20 w-auto";
    else if (size === "xl") sizeClasses = "h-24 w-auto";
    else sizeClasses = "h-14 w-auto";
  } else if (resolvedVariant === "simple") {
    width = 280;
    height = 280;
    if (size === "xs") sizeClasses = "h-6 w-6";
    else if (size === "sm") sizeClasses = "h-8 w-8";
    else if (size === "md") sizeClasses = "h-10 w-10";
    else if (size === "lg") sizeClasses = "h-12 w-12";
    else if (size === "xl") sizeClasses = "h-16 w-16";
    else sizeClasses = "h-10 w-10";
  }

  return (
    <span
      className={`inline-flex items-center select-none shrink-0 ${className}`}
    >
      <img
        src={svgPath}
        alt="جوار — Jiwar"
        width={width}
        height={height}
        decoding="async"
        className={`select-none shrink-0 object-contain ${sizeClasses}`}
      />
    </span>
  );
}
