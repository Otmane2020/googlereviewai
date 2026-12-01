import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  // Same shape as ClipMotion's buttons: 16px radius, bold label, press feedback.
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-bold ring-offset-background transition-all duration-150 ease-out focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "cm-grad text-white border-0 shadow-[0_10px_28px_rgba(37,99,235,0.3)] hover:brightness-110 hover:shadow-[0_14px_34px_rgba(37,99,235,0.4)]",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-lg shadow-destructive/25",
        outline: "border border-border bg-transparent text-foreground hover:border-sky-300/50 hover:bg-primary/10",
        secondary: "border border-border bg-muted text-foreground hover:bg-muted/70",
        ghost: "text-foreground hover:bg-primary/10",
        link: "text-primary underline-offset-4 hover:underline",
        google: "keep-white bg-white text-slate-800 border border-slate-200 hover:brightness-95 shadow-sm font-semibold",
        hero: "cm-grad text-white border-0 rounded-full shadow-[0_12px_30px_rgba(37,99,235,0.34)] hover:brightness-110 hover:shadow-[0_16px_36px_rgba(37,99,235,0.44)]",
        heroOutline: "bg-transparent text-foreground border border-white/25 rounded-full hover:bg-white/10 hover:border-white/50 font-semibold",
      },
      size: {
        default: "h-11 px-5 py-2",
        sm: "h-9 rounded-xl px-3",
        lg: "h-[54px] px-8 text-[17px]",
        xl: "h-14 px-10 text-lg",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
