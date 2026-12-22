import type { Appearance } from "@codefast/theme";

export async function saveAppearance(value: Appearance): Promise<void> {
  const response = await fetch("/api/preferences", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ appearance: value }),
  });

  if (!response.ok) {
    throw new Error(`Failed to save appearance: ${response.status}`);
  }
}
