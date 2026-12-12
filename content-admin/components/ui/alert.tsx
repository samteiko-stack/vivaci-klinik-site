import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const alertVariants = cva(
  "relative w-full rounded-lg border px-4 py-3 text-sm grid gap-1 has-[>svg]:grid-cols-[1rem_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5",
  { variants: { variant: { default: "bg-card text-card-foreground", destructive: "text-destructive bg-card [&_[data-slot=alert-description]]:text-destructive/90" } }, defaultVariants: { variant: "default" } }
)
function Alert({ className, variant, ...props }: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return <div data-slot="alert" role="alert" className={cn(alertVariants({ variant }), className)} {...props} />
}
function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-title" className={cn("col-start-2 font-medium tracking-tight", className)} {...props} />
}
function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-description" className={cn("col-start-2 text-muted-foreground text-sm [&_p]:leading-relaxed", className)} {...props} />
}
export { Alert, AlertTitle, AlertDescription }
