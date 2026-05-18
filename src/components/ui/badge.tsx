import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/src/lib/utils";

type BadgeProps = ComponentPropsWithoutRef<"span"> & {
  variant?: "neutral" | "success" | "warning" | "error";
};

export function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  return <span className={cn("ui-badge", `ui-badge-${variant}`, className)} {...props} />;
}
