import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/src/lib/utils";

type ButtonProps = ComponentPropsWithoutRef<"button"> & {
  variant?: "default" | "secondary";
};

export function Button({ className, variant = "default", ...props }: ButtonProps) {
  return <button className={cn("ui-button", `ui-button-${variant}`, className)} {...props} />;
}
