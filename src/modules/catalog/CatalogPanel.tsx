"use client";

import { useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  FURNITURE_CATALOG,
  FURNITURE_CATEGORIES,
  createFurnitureFromCatalog,
  type CatalogItem,
} from "@/domain/catalog/furnitureCatalog";
import { formatDimension } from "@/domain/geometry/units";
import { usePlannerStore } from "@/store/usePlannerStore";
import {
  listCustomCatalogItems,
  removeCustomCatalogItem,
} from "@/services/storage/customCatalogStorage";
import type { FurnitureCategory } from "@/domain/types/planner";
import { FurnitureThumbnail } from "./FurnitureThumbnail";
import { CustomModelImporter } from "./CustomModelImporter";

export function CatalogPanel() {
  const room = usePlannerStore((state) => state.project.room);
  const addFurniture = usePlannerStore((state) => state.addFurniture);

  const [mode, setMode] = useState<"catalog" | "library" | "import">("catalog");
  const [libraryItems, setLibraryItems] = useState<CatalogItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<
    FurnitureCategory | "all"
  >("all");
  const [search, setSearch] = useState("");

  const handleSelectMode = (nextMode: "catalog" | "library" | "import") => {
    setMode(nextMode);
    if (nextMode === "library") {
      setLibraryItems(listCustomCatalogItems());
    }
  };

  const handleRemoveFromLibrary = (id: string) => {
    setLibraryItems(removeCustomCatalogItem(id));
  };

  const availableCategories = useMemo(() => {
    const present = new Set(FURNITURE_CATALOG.map((item) => item.category));
    return FURNITURE_CATEGORIES.filter((cat) => present.has(cat.id));
  }, []);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return FURNITURE_CATALOG.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.category === selectedCategory;
      const matchesQuery =
        query.length === 0 ||
        item.name.toLowerCase().includes(query) ||
        item.material.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, search]);

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Catálogo de Móveis
        </h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Modelos paramétricos, biblioteca pessoal ou criação com IA.
        </p>
      </div>

      {/* Alternância Catálogo / Biblioteca / IA */}
      <div className="grid grid-cols-3 gap-1 rounded-md border border-border bg-muted/40 p-0.5">
        <Button
          size="xs"
          variant={mode === "catalog" ? "default" : "ghost"}
          onClick={() => handleSelectMode("catalog")}
        >
          Catálogo
        </Button>
        <Button
          size="xs"
          variant={mode === "library" ? "default" : "ghost"}
          onClick={() => handleSelectMode("library")}
        >
          Biblioteca
        </Button>
        <Button
          size="xs"
          variant={mode === "import" ? "default" : "ghost"}
          onClick={() => handleSelectMode("import")}
        >
          IA / GLB
        </Button>
      </div>

      {mode === "import" && <CustomModelImporter />}

      {mode === "library" && (
        <div className="space-y-2">
          <p className="text-[11px] text-muted-foreground">
            Móveis gerados pelo Gemini ou salvos por você para reutilizar em
            qualquer projeto.
          </p>

          {libraryItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2 rounded-lg border border-border bg-card p-2 transition-colors hover:border-ring/60"
            >
              <FurnitureThumbnail
                model={item.model}
                color={item.defaultColor}
              />

              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{item.name}</p>
                <p className="font-mono text-[10px] text-muted-foreground">
                  {formatDimension(
                    item.defaultDimensions.width,
                    room.displayUnit
                  )}{" "}
                  ×{" "}
                  {formatDimension(
                    item.defaultDimensions.depth,
                    room.displayUnit
                  )}{" "}
                  ×{" "}
                  {formatDimension(
                    item.defaultDimensions.height,
                    room.displayUnit
                  )}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  size="icon-xs"
                  variant="secondary"
                  title={`Adicionar ${item.name}`}
                  onClick={() =>
                    addFurniture(createFurnitureFromCatalog(item, room))
                  }
                >
                  <Plus className="size-3.5" />
                </Button>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  title="Remover da biblioteca"
                  onClick={() => handleRemoveFromLibrary(item.id)}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              </div>
            </div>
          ))}

          {libraryItems.length === 0 && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Sua biblioteca pessoal está vazia. Gere um móvel com o Gemini ou
              clique em &quot;Salvar na Biblioteca&quot; no painel de
              propriedades.
            </p>
          )}
        </div>
      )}

      {mode === "catalog" && (
        <>
          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar móvel..."
              className="h-8 w-full rounded-md border border-input bg-background pr-2.5 pl-8 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            <Button
              size="xs"
              variant={selectedCategory === "all" ? "default" : "outline"}
              onClick={() => setSelectedCategory("all")}
            >
              Todos
            </Button>
            {availableCategories.map((category) => (
              <Button
                key={category.id}
                size="xs"
                variant={
                  selectedCategory === category.id ? "default" : "outline"
                }
                onClick={() => setSelectedCategory(category.id)}
              >
                {category.label}
              </Button>
            ))}
          </div>

          <div className="space-y-2">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2.5 rounded-lg border border-border bg-card p-2 transition-colors hover:border-ring/60"
              >
                <FurnitureThumbnail
                  model={item.model}
                  color={item.defaultColor}
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{item.name}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {formatDimension(
                      item.defaultDimensions.width,
                      room.displayUnit
                    )}{" "}
                    ×{" "}
                    {formatDimension(
                      item.defaultDimensions.depth,
                      room.displayUnit
                    )}{" "}
                    ×{" "}
                    {formatDimension(
                      item.defaultDimensions.height,
                      room.displayUnit
                    )}
                  </p>
                </div>

                <Button
                  size="icon-xs"
                  variant="secondary"
                  title={`Adicionar ${item.name}`}
                  onClick={() =>
                    addFurniture(createFurnitureFromCatalog(item, room))
                  }
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>
            ))}

            {filteredItems.length === 0 && (
              <p className="py-4 text-center text-xs text-muted-foreground">
                Nenhum móvel encontrado para esse filtro.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
