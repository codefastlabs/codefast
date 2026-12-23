import { Button } from "@codefast/ui/button";
import { DirectionProvider } from "@codefast/ui/direction";
import { Label } from "@codefast/ui/label";
import { Slider } from "@codefast/ui/slider";
import { Switch } from "@codefast/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@codefast/ui/toggle-group";
import { ArrowRightIcon } from "lucide-react";
import { useState } from "react";

const TEXT = {
  ar: { direction: "rtl", next: "التالي", notifications: "الإشعارات", volume: "مستوى الصوت" },
  en: { direction: "ltr", next: "Next", notifications: "Notifications", volume: "Volume" },
} as const;

export default function ReadingDirection() {
  const [language, setLanguage] = useState<keyof typeof TEXT>("ar");
  const text = TEXT[language];

  return (
    <div className="grid w-72 max-w-full gap-6">
      <ToggleGroup
        aria-label="Language"
        type="single"
        value={language}
        variant="outline"
        onValueChange={(value) => {
          if (value === "ar" || value === "en") {
            setLanguage(value);
          }
        }}
      >
        <ToggleGroupItem lang="ar" value="ar">
          العربية
        </ToggleGroupItem>
        <ToggleGroupItem value="en">English</ToggleGroupItem>
      </ToggleGroup>
      <DirectionProvider dir={text.direction}>
        {/* An app sets `dir` and `lang` on `<html>`. This demo turns only its own box around. */}
        <div className="grid gap-5 rounded-lg border p-4" dir={text.direction} lang={language}>
          <div className="flex items-center justify-between">
            <Label htmlFor="reading-direction-notifications">{text.notifications}</Label>
            <Switch defaultChecked id="reading-direction-notifications" />
          </div>
          <div className="grid gap-3">
            <span className="text-sm font-medium" id="reading-direction-volume">
              {text.volume}
            </span>
            <Slider aria-labelledby="reading-direction-volume" defaultValue={[30]} />
          </div>
          <Button className="ms-auto">
            {text.next}
            <ArrowRightIcon className="rtl:rotate-180" data-icon="inline-end" />
          </Button>
        </div>
      </DirectionProvider>
    </div>
  );
}
