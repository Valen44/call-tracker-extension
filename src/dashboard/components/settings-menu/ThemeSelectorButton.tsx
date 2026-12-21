import React from "react";
import { MoonStar, Sun } from "lucide-react";
import { type Appearence } from "@/services/settingsService";
import { cn } from "@/lib/utils";

type ThemeSelectorButtonProps = {
  valueState: [Appearence, React.Dispatch<React.SetStateAction<Appearence>>];
};

export const ThemeSelectorButton = ({ valueState }: ThemeSelectorButtonProps) => {
  const [value, setValue] = valueState;

  const options: { id: Appearence; label: React.ReactNode; title: string }[] = [
    { id: "device", label: "Auto", title: "Follow system theme" },
    { id: "light", label: <Sun className="size-3.5" />, title: "Light theme" },
    { id: "dark", label: <MoonStar className="size-3.5" />, title: "Dark theme" },
  ];

  return (
    <div className="inline-flex h-8 items-center rounded-lg bg-soft p-0.5 border border-line">
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            title={opt.title}
            aria-label={opt.title}
            aria-pressed={active}
            onClick={() => setValue(opt.id)}
            className={cn(
              "inline-flex h-full min-w-[36px] items-center justify-center rounded-[6px] px-2.5 text-[12px] font-medium transition-colors",
              active ? "bg-card text-ink shadow-xs" : "text-muted-ink hover:text-ink"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};
