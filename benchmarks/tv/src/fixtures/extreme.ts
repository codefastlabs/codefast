/** An oversized variant matrix, with prop selections, for the `extreme` scenarios. */

// Generate a large number of color variants dynamically
const generateColorVariants = () => {
  const colors = [
    "slate",
    "gray",
    "zinc",
    "neutral",
    "stone",
    "red",
    "orange",
    "amber",
    "yellow",
    "lime",
    "green",
    "emerald",
    "teal",
    "cyan",
    "sky",
    "blue",
    "indigo",
    "violet",
    "purple",
    "fuchsia",
    "pink",
    "rose",
  ];
  const shades = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];

  const variants: Record<string, string> = {};
  for (const color of colors) {
    for (const shade of shades) {
      const key = `${color}-${shade}`;
      variants[key] =
        `bg-${color}-${shade} text-${color === "yellow" || shade <= "300" ? "gray-900" : "white"} hover:bg-${color}-${Number(shade) + 100 > 950 ? 950 : Number(shade) + 100} active:bg-${color}-${Number(shade) + 200 > 950 ? 950 : Number(shade) + 200} focus:ring-${color}-500/20 border-${color}-${shade}`;
    }
  }
  return variants;
};

// Generate size variants with many options
const generateSizeVariants = () => {
  const sizes: Record<string, string> = {};
  for (let i = 1; i <= 20; i++) {
    sizes[`size-${i}`] =
      `h-${i * 2} px-${i} py-${Math.ceil(i / 2)} text-${i <= 4 ? "xs" : i <= 8 ? "sm" : i <= 12 ? "base" : i <= 16 ? "lg" : "xl"} min-w-${i * 2} gap-${Math.ceil(i / 4)}`;
  }
  return sizes;
};

// Generate compound variants with complex conditions
const generateCompoundVariants = () => {
  const compounds = [];
  const colors = ["red", "blue", "green", "yellow", "purple", "pink", "cyan", "orange"];
  const states = ["hover", "active", "disabled", "loading", "selected"];

  // Size + Color combinations
  for (let size = 1; size <= 10; size++) {
    for (const color of colors.slice(0, 5)) {
      compounds.push({
        class: `shadow-${color}-500/25 ring-${color}-500/20 transform scale-${100 + size}`,
        color: `${color}-500`,
        size: `size-${size}`,
      });
    }
  }

  // State combinations
  for (const state1 of states) {
    for (const state2 of states) {
      if (state1 !== state2) {
        compounds.push({
          [state1]: true,
          [state2]: true,
          class: `${state1}-${state2}-combined opacity-${state1 === "disabled" ? 50 : 100} cursor-${state2 === "loading" ? "wait" : "pointer"}`,
        });
      }
    }
  }

  return compounds;
};

export const config = {
  base: "inline-flex items-center justify-center rounded-md text-sm font-medium transition-all duration-300 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background select-none cursor-pointer antialiased transform-gpu backface-hidden will-change-transform font-sans tracking-tight leading-none whitespace-nowrap overflow-hidden text-ellipsis relative isolate",
  compoundVariants: generateCompoundVariants(),
  defaultVariants: {
    active: false,
    animation: "none",
    color: "blue-500",
    disabled: false,
    elevation: "md",
    glass: false,
    gradient: "none",
    hover: false,
    loading: false,
    outline: false,
    rounded: "md",
    selected: false,
    shadow: "md",
    size: "size-5",
  },
  variants: {
    active: {
      false: "",
      true: "ring-2 ring-offset-2 ring-primary z-10",
    },
    animation: {
      bounce: "animate-bounce",
      fade: "animate-fade-in",
      none: "",
      ping: "animate-ping",
      pulse: "animate-pulse",
      shake: "animate-shake",
      slide: "animate-slide-in",
      spin: "animate-spin",
      wiggle: "animate-wiggle",
      zoom: "animate-zoom-in",
    },
    color: generateColorVariants(),
    disabled: {
      false: "",
      true: "opacity-50 pointer-events-none cursor-not-allowed grayscale saturate-0",
    },
    elevation: {
      "2xl": "shadow-2xl ring-1 ring-black/5",
      inner: "shadow-inner",
      lg: "shadow-lg ring-1 ring-black/5",
      md: "shadow-md",
      none: "shadow-none",
      sm: "shadow-sm",
      xl: "shadow-xl ring-1 ring-black/5",
    },
    glass: {
      false: "",
      true: "backdrop-blur-xl bg-white/10 border border-white/20 shadow-xl",
    },
    gradient: {
      "blue-purple": "bg-linear-to-r from-blue-500 to-purple-600",
      "cyan-blue": "bg-linear-to-r from-cyan-400 to-blue-500",
      "green-blue": "bg-linear-to-r from-green-400 to-blue-500",
      none: "",
      "orange-red": "bg-linear-to-r from-orange-500 to-red-600",
      "pink-purple": "bg-linear-to-r from-pink-500 to-purple-600",
      "purple-pink": "bg-linear-to-r from-purple-500 to-pink-500",
      rainbow: "bg-linear-to-r from-red-500 via-yellow-500 via-green-500 via-blue-500 to-purple-500",
      sunset: "bg-linear-to-r from-orange-400 via-pink-500 to-purple-600",
      "teal-green": "bg-linear-to-r from-teal-400 to-green-500",
      "yellow-orange": "bg-linear-to-r from-yellow-400 to-orange-500",
    },
    hover: {
      false: "",
      true: "hover:scale-105 hover:shadow-lg hover:brightness-110",
    },
    loading: {
      false: "",
      true: "animate-pulse cursor-wait pointer-events-none",
    },
    outline: {
      false: "",
      true: "bg-transparent border-2 hover:bg-current/10",
    },
    rounded: {
      "2xl": "rounded-2xl",
      "3xl": "rounded-3xl",
      full: "rounded-full",
      lg: "rounded-lg",
      md: "rounded-md",
      none: "rounded-none",
      sm: "rounded-sm",
      xl: "rounded-xl",
    },
    selected: {
      false: "",
      true: "ring-2 ring-primary ring-offset-2 bg-primary/10",
    },
    shadow: {
      "2xl": "drop-shadow-2xl",
      colored: "shadow-lg shadow-current/25",
      glow: "shadow-lg shadow-current/50 blur-sm",
      lg: "drop-shadow-lg",
      md: "drop-shadow-md",
      none: "drop-shadow-none",
      sm: "drop-shadow-sm",
      xl: "drop-shadow-xl",
    },
    size: generateSizeVariants(),
  },
};

/**
 * Extreme test props covering many prop combinations.
 *
 * @remarks Distinct `color` values stay within the selection encoder's raw-axis capacity, so every
 * selection here is cacheable on both sides.
 */
export const calls = [
  {},
  { color: "red-500", size: "size-1" },
  { color: "blue-700", size: "size-10" },
  { color: "green-400", disabled: true, size: "size-5" },
  { animation: "pulse", color: "purple-600", loading: true },
  { color: "pink-500", glass: true, gradient: "pink-purple", size: "size-8" },
  { active: true, color: "cyan-500", elevation: "xl", hover: true, selected: true },
  { color: "amber-600", outline: true, rounded: "full", shadow: "glow", size: "size-12" },
  { animation: "bounce", color: "emerald-500", gradient: "green-blue", size: "size-3" },
  { color: "violet-700", disabled: false, glass: true, loading: false, size: "size-15" },
  { color: "rose-400", elevation: "2xl", gradient: "sunset", rounded: "3xl", shadow: "colored" },
  { active: true, animation: "wiggle", color: "teal-500", hover: true, size: "size-7" },
  { color: "indigo-600", gradient: "blue-purple", loading: true, outline: true, selected: true },
  {
    color: "orange-500",
    disabled: true,
    elevation: "inner",
    glass: true,
    rounded: "none",
    size: "size-20",
  },
  { animation: "zoom", color: "lime-400", gradient: "rainbow", shadow: "2xl", size: "size-1" },
  { color: "sky-500", hover: true, outline: true, rounded: "2xl", selected: false, size: "size-9" },
  {
    active: false,
    color: "fuchsia-600",
    disabled: false,
    elevation: "lg",
    glass: true,
    loading: false,
  },
  { animation: "slide", color: "red-500", gradient: "none", shadow: "lg", size: "size-11" },
  { color: "blue-700", hover: true, loading: true, outline: false, rounded: "xl", selected: true },
  {
    color: "green-400",
    disabled: true,
    elevation: "sm",
    glass: false,
    shadow: "sm",
    size: "size-4",
  },
];
