"use client";

import {
  Box,
  Camera,
  Check,
  Columns2,
  Download,
  Eye,
  EyeOff,
  FileText,
  Grid3X3,
  Layers,
  Redo2,
  Save,
  Sparkles,
  Square,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlannerStore } from "@/store/usePlannerStore";
import { downloadProjectJson } from "@/services/storage/projectStorage";
import {
  exportActiveViewPng,
  exportProjectPdfReport,
} from "@/services/export/projectExport";
import type { ViewMode } from "@/domain/types/planner";

const VIEW_MODES: { id: ViewMode; label: string; icon: typeof Box }[] = [
  { id: "2d", label: "2D", icon: Square },
  { id: "split", label: "Dividido", icon: Columns2 },
  { id: "3d", label: "3D", icon: Box },
];

export function TopBar() {
  const project = usePlannerStore((state) => state.project);
  const isDirty = usePlannerStore((state) => state.isDirty);
  const canUndo = usePlannerStore((state) => state.past.length > 0);
  const canRedo = usePlannerStore((state) => state.future.length > 0);
  const viewMode = usePlannerStore((state) => state.viewMode);
  const showWalls = usePlannerStore((state) => state.showWalls);
  const showGrid = usePlannerStore((state) => state.showGrid);

  const setProjectName = usePlannerStore((state) => state.setProjectName);
  const saveCurrentProject = usePlannerStore(
    (state) => state.saveCurrentProject
  );
  const undo = usePlannerStore((state) => state.undo);
  const redo = usePlannerStore((state) => state.redo);
  const applyOptimizedLayout = usePlannerStore(
    (state) => state.applyOptimizedLayout
  );
  const showToast = usePlannerStore((state) => state.showToast);
  const setViewMode = usePlannerStore((state) => state.setViewMode);
  const toggleWalls = usePlannerStore((state) => state.toggleWalls);
  const toggleGrid = usePlannerStore((state) => state.toggleGrid);

  const handleExportPng = async () => {
    const ok = await exportActiveViewPng(project.name, viewMode);
    showToast(
      ok
        ? "Imagem PNG exportada"
        : "Não foi possível capturar a imagem da cena"
    );
  };

  const handleExportPdf = async () => {
    const ok = await exportProjectPdfReport(project);
    if (!ok) {
      showToast("Permita pop-ups para gerar o relatório PDF");
    }
  };

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Layers className="size-4" />
        </div>
        <div className="flex min-w-0 flex-col leading-tight">
          <input
            type="text"
            value={project.name}
            onChange={(e) => setProjectName(e.target.value)}
            aria-label="Nome do projeto"
            className="w-32 truncate rounded-xs bg-transparent text-sm font-semibold tracking-tight outline-none focus-visible:bg-muted/60 focus-visible:px-1 sm:w-44"
          />
          <span className="text-[11px] text-muted-foreground">
            {isDirty ? "Alterações não salvas..." : "Salvo localmente"}
          </span>
        </div>

        <div className="ml-1 flex items-center gap-0.5 border-l border-border pl-2">
          <Button
            size="icon-sm"
            variant="ghost"
            disabled={!canUndo}
            onClick={undo}
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 className="size-4" />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            disabled={!canRedo}
            onClick={redo}
            title="Refazer (Ctrl+Y)"
          >
            <Redo2 className="size-4" />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-0.5">
        {VIEW_MODES.map(({ id, label, icon: Icon }) => {
          const isActive = viewMode === id;
          return (
            <Button
              key={id}
              size="xs"
              variant={isActive ? "default" : "ghost"}
              onClick={() => setViewMode(id)}
              className="gap-1.5 px-2.5"
            >
              <Icon className="size-3.5" />
              {label}
            </Button>
          );
        })}
      </div>

      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="outline"
          onClick={applyOptimizedLayout}
          title="Otimizar disposição automática dos móveis"
        >
          <Sparkles className="size-4" />
          <span className="hidden xl:inline">Otimizar</span>
        </Button>

        <Button
          size="sm"
          variant={isDirty ? "default" : "outline"}
          onClick={() => saveCurrentProject(false)}
          title="Salvar projeto (Ctrl+S)"
        >
          {isDirty ? (
            <Save className="size-4" />
          ) : (
            <Check className="size-4" />
          )}
          <span className="hidden xl:inline">
            {isDirty ? "Salvar" : "Salvo"}
          </span>
        </Button>

        <Button
          size="icon-sm"
          variant="ghost"
          onClick={handleExportPng}
          title="Exportar imagem PNG (2D/3D)"
        >
          <Camera className="size-4" />
        </Button>

        <Button
          size="icon-sm"
          variant="ghost"
          onClick={handleExportPdf}
          title="Gerar relatório e planta em PDF"
        >
          <FileText className="size-4" />
        </Button>

        <Button
          size="icon-sm"
          variant="ghost"
          onClick={() => downloadProjectJson(project)}
          title="Exportar projeto em JSON"
        >
          <Download className="size-4" />
        </Button>

        <Button
          size="icon-sm"
          variant={showGrid ? "secondary" : "ghost"}
          onClick={toggleGrid}
          title="Alternar grade de referência"
        >
          <Grid3X3 className="size-4" />
        </Button>

        <Button
          size="icon-sm"
          variant={showWalls ? "secondary" : "ghost"}
          onClick={toggleWalls}
          title="Alternar visibilidade das paredes"
        >
          {showWalls ? (
            <Eye className="size-4" />
          ) : (
            <EyeOff className="size-4" />
          )}
        </Button>
      </div>
    </header>
  );
}
