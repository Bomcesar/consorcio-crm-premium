"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface CollapsibleProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

interface CollapsibleChildProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function Collapsible({ open: controlledOpen, onOpenChange, children }: CollapsibleProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;
  const setOpen = isControlled ? onOpenChange : setUncontrolledOpen;

  return (
    <div data-state={open ? "open" : "closed"}>
      {React.Children.map(children, (child) => {
        if (!React.isValidElement(child)) return child;
        return React.cloneElement(child, { open, onOpenChange: setOpen } as CollapsibleChildProps);
      })}
    </div>
  );
}

interface CollapsibleTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const CollapsibleTrigger = React.forwardRef<HTMLButtonElement, CollapsibleTriggerProps>(
  ({ open, onOpenChange, className, children, ...props }, ref) => {
    const context = React.useContext(CollapsibleContext);
    const isOpen = open ?? context?.open ?? false;
    const setOpen = onOpenChange ?? context?.onOpenChange;

    return (
      <button
        ref={ref}
        type="button"
        aria-expanded={isOpen}
        aria-controls={props["aria-controls"]}
        className={cn(
          "inline-flex h-10 w-10 items-center justify-center rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
          className
        )}
        onClick={() => setOpen?.(!isOpen)}
        {...props}
      >
        {children}
        <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", isOpen && "rotate-180")} />
      </button>
    );
  }
);
CollapsibleTrigger.displayName = "CollapsibleTrigger";

interface CollapsibleContentProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  forceMount?: boolean;
}

const CollapsibleContext = React.createContext<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
} | null>(null);

export const CollapsibleContent = React.forwardRef<HTMLDivElement, CollapsibleContentProps>(
  ({ open, onOpenChange, forceMount, className, children, ...props }, ref) => {
    const context = React.useContext(CollapsibleContext);
    const isOpen = open ?? context?.open ?? false;
    const setOpen = onOpenChange ?? context?.onOpenChange;

    return (
      <CollapsibleContext.Provider value={{ open: isOpen, onOpenChange: setOpen! }}>
        <div
          ref={ref}
          className={cn("overflow-hidden data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up", className)}
          style={{
            ...props.style,
          }}
          hidden={!isOpen && !forceMount}
          {...props}
        >
          <div className="pt-2">{children}</div>
        </div>
      </CollapsibleContext.Provider>
    );
  }
);
CollapsibleContent.displayName = "CollapsibleContent";