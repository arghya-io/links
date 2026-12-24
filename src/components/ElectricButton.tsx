import { useState, type ReactNode } from "react";
import { Zap } from "lucide-react";

interface ElectricButtonProps {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  download?: boolean;
  type?: "button" | "submit";
  disabled?: boolean;
  color?: "lime" | "pink" | "cyan" | "amber" | "white";
  showBolt?: boolean;
  className?: string;
}

const BG_MAP = {
  lime: "bg-[#c6ff00] text-[#0a0a0d]",
  pink: "bg-[#ff2e93] text-white",
  cyan: "bg-[#00f0ff] text-[#0a0a0d]",
  amber: "bg-[#ffd600] text-[#0a0a0d]",
  white: "bg-white text-[#0a0a0d]",
} as const;

export function ElectricButton({
  children,
  onClick,
  href,
  download,
  type = "button",
  disabled,
  color = "lime",
  showBolt = true,
  className = "",
}: ElectricButtonProps) {
  const [zapping, setZapping] = useState(false);

  const triggerZap = () => {
    setZapping(false);
    window.requestAnimationFrame(() => setZapping(true));
    window.setTimeout(() => setZapping(false), 420);
  };

  const cls = `bolt-btn px-5 py-3 text-sm sm:text-base rounded-xl ${BG_MAP[color]} ${
    zapping ? "bolt-zapping" : ""
  } ${disabled ? "opacity-50 pointer-events-none" : ""} ${className}`;

  if (href) {
    return (
      <a
        href={href}
        download={download}
        className={cls}
        onClick={() => {
          triggerZap();
          onClick?.();
        }}
      >
        {showBolt && <Zap className="bolt-icon h-4 w-4 shrink-0 fill-current" aria-hidden />}
        <span>{children}</span>
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      className={cls}
      onClick={() => {
        triggerZap();
        onClick?.();
      }}
    >
      {showBolt && <Zap className="bolt-icon h-4 w-4 shrink-0 fill-current" aria-hidden />}
      <span>{children}</span>
    </button>
  );
}
