import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/src/lib/utils";

export function Alert({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={cn("ui-alert", className)} role="alert" {...props} />;
}

export function AlertDescription({ className, ...props }: ComponentPropsWithoutRef<"p">) {
  return <p className={cn("ui-alert-description", className)} {...props} />;
}
