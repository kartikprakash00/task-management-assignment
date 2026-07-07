"use client";

import * as React from "react";

type ButtonVariant = "default" | "teal" | "outline" | "destructive" | "ghost";
type ButtonSize = "default" | "sm" | "icon";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: ButtonSize;
  variant?: ButtonVariant;
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const variantClasses: Record<ButtonVariant, string> = {
  default:
    "bg-slate-950 text-white hover:bg-slate-800 disabled:bg-slate-400 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300 dark:disabled:bg-slate-700 dark:disabled:text-slate-400",
  teal:
    "bg-teal-700 text-white hover:bg-teal-800 disabled:bg-slate-400 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300 dark:disabled:bg-slate-700 dark:disabled:text-slate-400",
  outline:
    "border border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-cyan-400 dark:hover:bg-slate-700",
  destructive:
    "border border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:bg-red-50 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-900/60 dark:disabled:bg-slate-900",
  ghost:
    "bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white",
};

const sizeClasses: Record<ButtonSize, string> = {
  default: "h-11 px-4",
  sm: "h-9 px-3",
  icon: "h-8 w-8",
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, size = "default", type = "button", variant = "default", ...props }, ref) => (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-md text-sm font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-teal-100 cursor-pointer disabled:cursor-not-allowed dark:focus-visible:ring-cyan-900",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      ref={ref}
      type={type}
      {...props}
    />
  ),
);
Button.displayName = "Button";

export { Button };
