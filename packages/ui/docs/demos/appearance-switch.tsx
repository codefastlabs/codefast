import { appearances, isAppearance, useAppearance } from "@codefast/theme";
import { ToggleGroup, ToggleGroupItem } from "@codefast/ui/toggle-group";

export default function AppearanceSwitch() {
  const { appearance, setAppearance } = useAppearance();

  return (
    <ToggleGroup
      aria-label="Appearance"
      type="single"
      value={appearance}
      variant="outline"
      onValueChange={(value) => {
        // Pressing the current choice again gives an empty string, which is no appearance.
        if (isAppearance(value)) {
          void setAppearance(value);
        }
      }}
    >
      {appearances.map((name) => (
        <ToggleGroupItem className="capitalize" key={name} value={name}>
          {name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
