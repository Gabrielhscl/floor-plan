"use client";

import {
  Armchair,
  DoorOpen,
  FolderKanban,
  Ruler,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlannerStore } from "@/store/usePlannerStore";
import { RoomConfigForm } from "@/modules/room-config/RoomConfigForm";
import { CatalogPanel } from "@/modules/catalog/CatalogPanel";
import { OpeningsPanel } from "@/modules/openings/OpeningsPanel";
import { ProjectsPanel } from "@/modules/projects/ProjectsPanel";
import type { LeftPanelTab } from "@/domain/types/planner";

const TABS: { id: LeftPanelTab; label: string; icon: typeof Ruler }[] = [
  { id: "room", label: "Ambiente", icon: Ruler },
  { id: "catalog", label: "Móveis", icon: Armchair },
  { id: "openings", label: "Aberturas", icon: DoorOpen },
  { id: "projects", label: "Projetos", icon: FolderKanban },
];

export function LeftSidebar() {
  const activeTab = usePlannerStore((state) => state.activeTab);
  const setActiveTab = usePlannerStore((state) => state.setActiveTab);

  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-border bg-background">
      <div className="grid grid-cols-4 gap-1 border-b border-border p-1.5">
        {TABS.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            size="xs"
            variant={activeTab === id ? "secondary" : "ghost"}
            onClick={() => setActiveTab(id)}
            className="h-auto flex-col gap-1 py-1.5 text-[11px]"
          >
            <Icon className="size-3.5" />
            <span>{label}</span>
          </Button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 text-sm">
        {activeTab === "room" && <RoomConfigForm />}
        {activeTab === "catalog" && <CatalogPanel />}
        {activeTab === "openings" && <OpeningsPanel />}
        {activeTab === "projects" && <ProjectsPanel />}
      </div>
    </aside>
  );
}
