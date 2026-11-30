import React from "react";
import Link from "next/link";

export interface BrandLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "light" | "dark";
  href?: string;
  showIconOnly?: boolean;
}

export function BrandLogo({
  className = "",
  size = "md",
  variant = "light",
  href = "/",
  showIconOnly = false,
}: BrandLogoProps) {
  const wordSizeClasses = { sm: "text-lg", md: "text-2xl", lg: "text-3xl", xl: "text-4xl" };

  const iconSizeClasses = {
    sm: "h-7 sm:h-8 w-auto",
    md: "h-9 sm:h-10 w-auto",
    lg: "h-11 sm:h-12 w-auto",
    xl: "h-14 sm:h-16 w-auto",
  };

  const content = (
    <div
      className={`group inline-flex items-center gap-1.5 select-none cursor-pointer shrink-0 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.99] ${className}`}
    >
      <img
        src="/brand/bellix-ribbon-icon.png"
        alt={showIconOnly && !href ? "Bellix" : ""}
        width={217}
        height={260}
        className={`${iconSizeClasses[size]} object-contain drop-shadow-[0_2px_12px_rgba(236,72,153,0.25)]`}
        loading="eager"
        decoding="async"
      />
      {!showIconOnly && (
        <span className={`font-black tracking-tight ${wordSizeClasses[size]} ${variant === "dark" ? "text-[#0b0f0d]" : "text-white"}`}>
          Bellix<span className={variant === "dark" ? "text-[#5530ad]" : "text-[#d0f471]"}>.us</span>
        </span>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-block shrink-0 select-none" aria-label="Bellix.us Home">
        {content}
      </Link>
    );
  }

  return content;
}
