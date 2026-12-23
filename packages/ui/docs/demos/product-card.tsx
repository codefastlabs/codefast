import SettingsCard from "./settings-card";

/** The tokens `product-styles.css` sets for a whole app, set here on one element, so only this card takes them. */
export default function ProductCard() {
  return (
    <div className="flex w-full justify-center [--primary-foreground:oklch(0.985_0_0)] [--primary:oklch(0.5_0.2_290)] [--radius:0.75rem] dark:[--primary-foreground:oklch(0.205_0_0)] dark:[--primary:oklch(0.8_0.11_290)]">
      <SettingsCard />
    </div>
  );
}
