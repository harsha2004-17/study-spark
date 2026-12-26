import { Sun, Moon, Laptop } from "lucide-react";
import { useTheme } from "@/context/ThemeProvider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ThemeToggleProps {
  variant?: "default" | "capsule";
}

export function ThemeToggle({ variant = "default" }: ThemeToggleProps) {
  const { currentTheme, setTheme } = useTheme();
  const isCapsule = variant === "capsule";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={
            isCapsule
              ? "relative h-8 w-8 sm:h-9 sm:w-9 shrink-0 rounded-full border border-[#FAF7F2]/20 bg-[#FAF7F2]/5 text-[#FAF7F2] hover:bg-[#FAF7F2]/15 hover:text-[#FAF7F2] transition-colors focus-visible:ring-2 focus-visible:ring-[#84C7A0]"
              : "relative h-10 w-10 shrink-0 rounded-full border border-border bg-background hover:bg-accent hover:text-accent-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring"
          }
          aria-label="Toggle theme"
        >
          <Sun className="h-[1.05rem] w-[1.05rem] rotate-0 scale-100 transition-all duration-300 dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-[1.05rem] w-[1.05rem] rotate-90 scale-0 transition-all duration-300 dark:rotate-0 dark:scale-100" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-36 min-w-[8rem] bg-popover text-popover-foreground border border-border rounded-xl shadow-lg p-1"
      >
        <DropdownMenuItem
          onClick={() => setTheme("light")}
          className={`flex items-center gap-2 px-2.5 py-2 text-sm rounded-lg transition-colors cursor-pointer focus:bg-accent focus:text-accent-foreground ${
            currentTheme === "light" ? "bg-accent font-semibold text-accent-foreground" : "text-muted-foreground"
          }`}
        >
          <Sun className="h-4 w-4" />
          <span>Light</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme("dark")}
          className={`flex items-center gap-2 px-2.5 py-2 text-sm rounded-lg transition-colors cursor-pointer focus:bg-accent focus:text-accent-foreground ${
            currentTheme === "dark" ? "bg-accent font-semibold text-accent-foreground" : "text-muted-foreground"
          }`}
        >
          <Moon className="h-4 w-4" />
          <span>Dark</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme("system")}
          className={`flex items-center gap-2 px-2.5 py-2 text-sm rounded-lg transition-colors cursor-pointer focus:bg-accent focus:text-accent-foreground ${
            currentTheme === "system" ? "bg-accent font-semibold text-accent-foreground" : "text-muted-foreground"
          }`}
        >
          <Laptop className="h-4 w-4" />
          <span>System</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
