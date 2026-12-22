import type { Appearance } from "@codefast/theme";
import { appearances, useAppearance } from "@codefast/theme";

export function AppearanceSelect() {
  const { appearance, setAppearance, isPending } = useAppearance();

  return (
    <label>
      Appearance
      <select
        disabled={isPending}
        value={appearance}
        onChange={(event) => void setAppearance(event.target.value as Appearance)}
      >
        {appearances.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </label>
  );
}
