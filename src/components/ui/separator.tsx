import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/src/lib/utils";

export function Separator({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={cn("ui-separator", className)} role="separator" {...props} />;
}
