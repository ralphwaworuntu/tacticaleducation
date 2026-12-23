import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { Loader2 } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60",
  {
    variants: {
      variant: {
        plain: "",
        primary: "bg-blue-700 text-white shadow-sm hover:bg-blue-800",
        outline:
          "border border-slate-300 bg-white text-slate-900 shadow-sm hover:border-brand-400 hover:bg-brand-50/50 hover:text-brand-700",
        ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
        muted: "bg-slate-100 text-slate-700 hover:bg-slate-200",
        success: "bg-green-700 text-white shadow-sm hover:bg-green-800",
        destructive: "bg-red-700 text-white shadow-sm hover:bg-red-800",
      },
      size: {
        sm: "h-11 px-3 text-sm xl:h-10 xl:px-4",
        md: "h-12 px-4 sm:h-[46px] xl:h-11 xl:px-5",
        lg: "h-12 px-6 text-base",
        icon: "h-11 w-11 px-0 xl:h-10 xl:w-10",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    const showLoading = isLoading && !asChild;

    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || showLoading}
        {...props}
      >
        {showLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            <span>{children}</span>
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";
