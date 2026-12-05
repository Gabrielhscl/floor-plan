"use client";

import { SlidersHorizontal } from "lucide-react";
import { PropertiesPanel } from "@/modules/properties/PropertiesPanel";

export function RightPanel() {
  return (
    <aside className="flex w-72 shrink-0 flex-col border-l border-border bg-background">
      <div className="flex h-10 items-center gap-2 border-b border-border px-3">
        <SlidersHorizontal className="size-3.5 text-muted-foreground" />
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Propriedades
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-3 text-xs">
        <PropertiesPanel />
      </div>
    </aside>
  );
}
