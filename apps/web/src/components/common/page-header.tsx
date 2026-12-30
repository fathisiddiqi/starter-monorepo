import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

// Names the page, with the page's main actions on the right.
export function PageHeader({
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-4 gap-y-3 lg:flex-nowrap lg:gap-x-6",
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="break-words text-xl font-semibold text-foreground lg:text-2xl">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-muted-foreground lg:mt-1">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
    </div>
  );
}
