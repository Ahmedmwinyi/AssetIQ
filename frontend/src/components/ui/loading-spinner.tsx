import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "default" | "dots" | "pulse" | "bars";
  className?: string;
  text?: string;
}

const sizeClasses = {
  sm: "h-4 w-4",
  md: "h-8 w-8",
  lg: "h-12 w-12",
  xl: "h-16 w-16",
};

const textSizes = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
  xl: "text-lg",
};

export function LoadingSpinner({
  size = "md",
  variant = "default",
  className,
  text,
}: LoadingSpinnerProps) {
  if (variant === "dots") {
    return (
      <div className={cn("flex flex-col items-center gap-3", className)}>
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={cn(
                "rounded-full bg-primary animate-bounce",
                size === "sm" && "h-1.5 w-1.5",
                size === "md" && "h-2.5 w-2.5",
                size === "lg" && "h-3 w-3",
                size === "xl" && "h-4 w-4",
              )}
              style={{
                animationDelay: `${i * 0.15}s`,
                animationDuration: "0.6s",
              }}
            />
          ))}
        </div>
        {text && (
          <p
            className={cn(
              "text-muted-foreground animate-pulse",
              textSizes[size],
            )}
          >
            {text}
          </p>
        )}
      </div>
    );
  }

  if (variant === "pulse") {
    return (
      <div className={cn("flex flex-col items-center gap-3", className)}>
        <div className="relative flex items-center justify-center">
          <div
            className={cn(
              "absolute rounded-full bg-primary/30 animate-ping",
              sizeClasses[size],
            )}
          />
          <div
            className={cn(
              "rounded-full bg-primary",
              size === "sm" && "h-2 w-2",
              size === "md" && "h-4 w-4",
              size === "lg" && "h-6 w-6",
              size === "xl" && "h-8 w-8",
            )}
          />
        </div>
        {text && (
          <p className={cn("text-muted-foreground", textSizes[size])}>{text}</p>
        )}
      </div>
    );
  }

  if (variant === "bars") {
    return (
      <div className={cn("flex flex-col items-center gap-3", className)}>
        <div className="flex items-end gap-1 h-8">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={cn(
                "rounded-sm bg-primary animate-pulse",
                size === "sm" && "w-1",
                size === "md" && "w-1.5",
                size === "lg" && "w-2",
                size === "xl" && "w-2.5",
              )}
              style={{
                height: `${60 + Math.sin(i * 0.8) * 40}%`,
                animationDelay: `${i * 0.1}s`,
                animationDuration: "0.8s",
              }}
            />
          ))}
        </div>
        {text && (
          <p className={cn("text-muted-foreground", textSizes[size])}>{text}</p>
        )}
      </div>
    );
  }

  // Default spinner - clean rotating circle
  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <div className="relative">
        <div
          className={cn(
            "rounded-full border-2 border-muted",
            sizeClasses[size],
          )}
        />
        <div
          className={cn(
            "absolute inset-0 rounded-full border-2 border-transparent border-t-primary animate-spin",
            sizeClasses[size],
          )}
        />
      </div>
      {text && (
        <p className={cn("text-muted-foreground", textSizes[size])}>{text}</p>
      )}
    </div>
  );
}

// Full page loading component
export function PageLoader({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center animate-fade-in">
      <div className="flex flex-col items-center gap-4">
        <LoadingSpinner size="lg" variant="dots" />
        <p className="text-sm text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

// Overlay loading component
export function LoadingOverlay({ text }: { text?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm animate-fade-in">
      <div className="flex flex-col items-center gap-4 rounded-lg bg-card p-8 shadow-lg border border-border">
        <LoadingSpinner size="xl" variant="bars" />
        {text && <p className="text-muted-foreground font-medium">{text}</p>}
      </div>
    </div>
  );
}

// Inline loading for buttons, etc.
export function InlineLoader({ className }: { className?: string }) {
  return <LoadingSpinner size="sm" className={className} />;
}
