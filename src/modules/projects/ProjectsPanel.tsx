"use client";

import { useRef, useState } from "react";
import {
  Copy,
  Download,
  FolderPlus,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlannerStore } from "@/store/usePlannerStore";
import { downloadProjectJson } from "@/services/storage/projectStorage";
import { formatDimension } from "@/domain/geometry/units";

export function ProjectsPanel() {
  const currentProject = usePlannerStore((state) => state.project);
  const savedProjects = usePlannerStore((state) => state.savedProjects);

  const createNewProject = usePlannerStore((state) => state.createNewProject);
  const openProject = usePlannerStore((state) => state.openProject);
  const duplicateProject = usePlannerStore((state) => state.duplicateProject);
  const deleteProject = usePlannerStore((state) => state.deleteProject);
  const importProjectFromJson = usePlannerStore(
    (state) => state.importProjectFromJson
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [newProjectName, setNewProjectName] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createNewProject(newProjectName);
    setNewProjectName("");
    setFeedback({ type: "success", text: "Novo projeto criado." });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importProjectFromJson(text);
      if (result.ok) {
        setFeedback({
          type: "success",
          text: `Projeto "${result.projectName}" importado.`,
        });
      } else {
        setFeedback({ type: "error", text: result.error });
      }
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Projetos e Versões
        </h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Salvo localmente no navegador. Duplique um projeto para testar
          diferentes disposições do mesmo cômodo.
        </p>
      </div>

      {/* Criar novo projeto */}
      <form onSubmit={handleCreate} className="flex gap-1.5">
        <input
          type="text"
          value={newProjectName}
          onChange={(e) => setNewProjectName(e.target.value)}
          placeholder="Nome do novo projeto..."
          className="h-8 min-w-0 flex-1 rounded-md border border-input bg-background px-2.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
        />
        <Button size="sm" type="submit" title="Criar novo projeto">
          <FolderPlus className="size-3.5" />
        </Button>
      </form>

      {/* Importar / Exportar JSON */}
      <div className="grid grid-cols-2 gap-1.5">
        <Button
          size="xs"
          variant="outline"
          onClick={() => downloadProjectJson(currentProject)}
        >
          <Download className="size-3.5" />
          Exportar JSON
        </Button>
        <Button
          size="xs"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="size-3.5" />
          Importar JSON
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImportFile}
          className="hidden"
        />
      </div>

      {feedback && (
        <p
          className={`rounded-md border px-2.5 py-1.5 text-[11px] ${
            feedback.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          }`}
        >
          {feedback.text}
        </p>
      )}

      {/* Lista de projetos salvos */}
      <div className="space-y-2 border-t border-border pt-3">
        <p className="text-[11px] font-medium text-muted-foreground">
          Salvos ({savedProjects.length})
        </p>

        {savedProjects.map((proj) => {
          const isCurrent = proj.id === currentProject.id;
          return (
            <div
              key={proj.id}
              className={`space-y-1.5 rounded-lg border p-2.5 text-xs transition-colors ${
                isCurrent
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-ring/60"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => openProject(proj.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate font-semibold">{proj.name}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {formatDimension(proj.room.width, proj.room.displayUnit)} ×{" "}
                    {formatDimension(proj.room.length, proj.room.displayUnit)} •{" "}
                    {proj.furniture.length} móveis
                  </p>
                </button>

                <div className="flex items-center gap-1">
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    title="Duplicar como nova versão"
                    onClick={() => duplicateProject(proj.id)}
                  >
                    <Copy className="size-3.5" />
                  </Button>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    title="Excluir projeto"
                    onClick={() => deleteProject(proj.id)}
                  >
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
