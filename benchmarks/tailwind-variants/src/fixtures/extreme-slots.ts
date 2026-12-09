/** An oversized variant matrix over many slots, with prop selections, for the `extreme-slots` scenarios. */

import type { SlotCall } from "#workload";

/**
 * Slots variant config for extreme testing.
 */
export const config = {
  compoundSlots: [
    {
      className: "opacity-50 pointer-events-none",
      disabled: true,
      slots: ["trigger", "content", "header", "footer", "overlay"],
    },
    {
      className: "animate-pulse cursor-wait",
      loading: true,
      slots: ["trigger", "content", "icon"],
    },
    {
      className: "backdrop-blur-xl bg-white/10",
      glass: true,
      slots: ["content", "header", "footer", "overlay"],
    },
    {
      className: "text-xs p-1 gap-0.5",
      size: "xs",
      slots: ["trigger", "title", "description", "action"],
    },
    {
      className: "text-sm p-2 gap-1",
      size: "sm",
      slots: ["trigger", "title", "description", "action"],
    },
    {
      className: "text-base p-4 gap-2",
      size: "md",
      slots: ["trigger", "title", "description", "action"],
    },
    {
      className: "text-lg p-6 gap-3",
      size: "lg",
      slots: ["trigger", "title", "description", "action"],
    },
    {
      className: "text-xl p-8 gap-4",
      size: "xl",
      slots: ["trigger", "title", "description", "action"],
    },
    {
      className: "rounded-none",
      rounded: "none",
      slots: ["trigger", "content", "header", "footer"],
    },
    { className: "rounded-full", rounded: "full", slots: ["trigger", "icon", "badge"] },
    { className: "shadow-2xl", elevation: "2xl", slots: ["content", "overlay"] },
    { className: "border-2 border-primary", variant: "outline", slots: ["trigger", "content"] },
    {
      className: "bg-destructive text-destructive-foreground",
      variant: "destructive",
      slots: ["trigger", "header", "title"],
    },
    { className: "ring-2 ring-primary", selected: true, slots: ["trigger", "content"] },
    { className: "scale-105 shadow-lg", hovered: true, slots: ["trigger", "content"] },
  ],
  defaultVariants: {
    disabled: false,
    elevation: "md",
    glass: false,
    hovered: false,
    loading: false,
    rounded: "md",
    selected: false,
    size: "md",
    variant: "default",
  },
  slots: {
    action:
      "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2",
    badge: "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
    close:
      "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2",
    content: "relative z-50 grid w-full max-w-lg gap-4 border bg-background p-6 shadow-lg duration-200",
    description: "text-sm text-muted-foreground",
    footer: "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
    header: "flex flex-col space-y-1.5 text-center sm:text-left",
    icon: "h-4 w-4 shrink-0",
    overlay: "fixed inset-0 z-50 bg-black/80 backdrop-blur-sm transition-all duration-200",
    separator: "shrink-0 bg-border h-px w-full",
    title: "text-lg font-semibold leading-none tracking-tight",
    trigger:
      "inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  },
  variants: {
    disabled: {
      false: "",
      true: {
        action: "pointer-events-none opacity-50",
        close: "pointer-events-none opacity-50",
        content: "pointer-events-none",
        trigger: "pointer-events-none opacity-50 cursor-not-allowed",
      },
    },
    elevation: {
      "2xl": { content: "shadow-2xl", overlay: "backdrop-blur-md" },
      lg: { content: "shadow-lg" },
      md: { content: "shadow-md" },
      none: { content: "shadow-none" },
      sm: { content: "shadow-sm" },
      xl: { content: "shadow-xl", overlay: "backdrop-blur-sm" },
    },
    glass: {
      false: "",
      true: {
        content: "backdrop-blur-xl bg-white/20 border-white/30",
        footer: "backdrop-blur-sm bg-white/10",
        header: "backdrop-blur-sm bg-white/10",
        overlay: "backdrop-blur-md bg-black/40",
      },
    },
    hovered: {
      false: "",
      true: {
        content: "scale-[1.02] shadow-xl",
        trigger: "bg-accent text-accent-foreground",
      },
    },
    loading: {
      false: "",
      true: {
        action: "animate-pulse",
        content: "animate-pulse",
        trigger: "animate-pulse cursor-wait",
      },
    },
    rounded: {
      "2xl": { content: "rounded-2xl", trigger: "rounded-2xl" },
      full: { badge: "rounded-full", trigger: "rounded-full" },
      lg: { content: "rounded-lg", trigger: "rounded-lg" },
      md: { content: "rounded-md", trigger: "rounded-md" },
      none: { content: "rounded-none", trigger: "rounded-none" },
      sm: { content: "rounded-sm", trigger: "rounded-sm" },
      xl: { content: "rounded-xl", trigger: "rounded-xl" },
    },
    selected: {
      false: "",
      true: {
        content: "ring-2 ring-primary ring-offset-2",
        trigger: "ring-2 ring-primary",
      },
    },
    size: {
      lg: {
        action: "h-11 px-8 text-base",
        content: "max-w-2xl p-8 gap-6",
        description: "text-base",
        icon: "h-6 w-6",
        title: "text-2xl",
        trigger: "h-11 px-6 text-base",
      },
      md: {
        action: "h-10 px-4",
        content: "max-w-lg p-6 gap-4",
        trigger: "h-10 px-4",
      },
      sm: {
        action: "h-9 px-3 text-sm",
        content: "max-w-md p-4 gap-3",
        description: "text-xs",
        icon: "h-3.5 w-3.5",
        title: "text-base",
        trigger: "h-9 px-3 text-sm",
      },
      xl: {
        action: "h-12 px-10 text-lg",
        content: "max-w-3xl p-10 gap-8",
        description: "text-lg",
        icon: "h-8 w-8",
        title: "text-3xl",
        trigger: "h-12 px-8 text-lg",
      },
      xs: {
        action: "h-8 px-2 text-xs",
        content: "max-w-sm p-3 gap-2",
        description: "text-xs",
        icon: "h-3 w-3",
        title: "text-sm",
        trigger: "h-8 px-2 text-xs",
      },
    },
    variant: {
      default: "",
      destructive: {
        action: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        content: "border-destructive",
        header: "text-destructive",
        title: "text-destructive",
        trigger: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      },
      ghost: {
        action: "hover:bg-accent hover:text-accent-foreground",
        trigger: "hover:bg-accent hover:text-accent-foreground",
      },
      outline: {
        action: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        content: "border-2",
        trigger: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
      },
      secondary: {
        action: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        trigger: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
      },
    },
  },
};

export const calls: ReadonlyArray<SlotCall> = [
  { props: {} },
  { props: { size: "xs", variant: "default" } },
  { props: { size: "sm", variant: "outline" } },
  { props: { size: "md", variant: "secondary" } },
  { props: { size: "lg", variant: "destructive" } },
  { props: { size: "xl", variant: "ghost" } },
  { props: { disabled: true, size: "md" } },
  { props: { loading: true, size: "sm" } },
  { props: { glass: true, size: "lg", variant: "outline" } },
  { props: { elevation: "2xl", rounded: "xl", size: "xl" } },
  { props: { hovered: true, selected: true, size: "md" } },
  { props: { disabled: false, glass: true, loading: false, variant: "destructive" } },
  { props: { elevation: "lg", glass: true, rounded: "full", selected: true, size: "sm" } },
  { props: { disabled: true, elevation: "none", loading: true, rounded: "none", variant: "secondary" } },
  { props: { glass: true, hovered: true, rounded: "2xl", size: "xs", variant: "ghost" } },
];
