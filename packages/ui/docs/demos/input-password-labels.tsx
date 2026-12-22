import { InputPassword } from "@codefast/ui/input-password";
import { Label } from "@codefast/ui/label";
import { useId } from "react";

export default function InputPasswordLabels() {
  const id = useId();

  return (
    <div className="grid w-72 gap-2" lang="fr">
      <Label htmlFor={id}>Mot de passe</Label>
      <InputPassword
        autoComplete="new-password"
        concealLabel="Masquer le mot de passe"
        id={id}
        revealLabel="Afficher le mot de passe"
      />
    </div>
  );
}
