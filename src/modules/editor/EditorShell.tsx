"use client";

import { useEffect } from "react";
import { usePlannerStore } from "@/store/usePlannerStore";
import { TopBar } from "./TopBar";
import { LeftSidebar } from "./LeftSidebar";
import { RightPanel } from "./RightPanel";
import { Viewport3D } from "@/modules/viewport-3d/Viewport3D";
import { Viewport2D } from "@/modules/floorplan-2d/Viewport2D";

const AUTOSAVE_DELAY_MS = 1200;
const TOAST_DURATION_MS = 2400;

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function EditorShell() {
  const viewMode = usePlannerStore((state) => state.viewMode);
  const hydrated = usePlannerStore((state) => state.hydrated);
  const isDirty = usePlannerStore((state) => state.isDirty);
  const projectUpdatedAt = usePlannerStore((state) => state.project.updatedAt);
  const toastMessage = usePlannerStore((state) => state.toastMessage);

  const hydrateFromStorage = usePlannerStore(
    (state) => state.hydrateFromStorage
  );
  const saveCurrentProject = usePlannerStore(
    (state) => state.saveCurrentProject
  );
  const clearToast = usePlannerStore((state) => state.clearToast);

  useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  useEffect(() => {
    if (!hydrated || !isDirty) return;
    const timer = window.setTimeout(() => {
      saveCurrentProject(true);
    }, AUTOSAVE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [hydrated, isDirty, projectUpdatedAt, saveCurrentProject]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      clearToast();
    }, TOAST_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [toastMessage, clearToast]);

  // Atalhos de teclado globais do editor
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === "s") {
        e.preventDefault();
        usePlannerStore.getState().saveCurrentProject(false);
        return;
      }

      if (isEditableTarget(e.target)) return;

      const state = usePlannerStore.getState();

      if (mod && key === "z" && !e.shiftKey) {
        e.preventDefault();
        state.undo();
        return;
      }

      if ((mod && key === "y") || (mod && e.shiftKey && key === "z")) {
        e.preventDefault();
        state.redo();
        return;
      }

      if (key === "escape") {
        state.selectObject(null);
        return;
      }

      const selectedId = state.selectedObjectId;
      if (!selectedId) return;

      const selected = state.project.furniture.find((f) => f.id === selectedId);
      if (!selected) return;

      if (mod && key === "d") {
        e.preventDefault();
        state.duplicateFurniture(selectedId);
        return;
      }

      if (key === "delete" || key === "backspace") {
        e.preventDefault();
        state.removeFurniture(selectedId);
        return;
      }

      if (key === "r") {
        e.preventDefault();
        state.rotateFurniture(selectedId, selected.rotationY + 90);
        return;
      }

      const step = e.shiftKey ? 1 : 5;
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        e.preventDefault();
        state.pushHistorySnapshot();
        const dx =
          e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0;
        const dz =
          e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0;
        state.moveFurniture(
          selectedId,
          selected.position.x + dx,
          selected.position.z + dz
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
      <TopBar />

      <div className="flex min-h-0 flex-1">
        <LeftSidebar />

        <main className="relative flex min-w-0 flex-1 overflow-hidden">
          {viewMode === "3d" && (
            <div className="h-full w-full">
              <Viewport3D />
            </div>
          )}

          {viewMode === "2d" && (
            <div className="h-full w-full">
              <Viewport2D />
            </div>
          )}

          {viewMode === "split" && (
            <div className="grid h-full w-full grid-cols-2 divide-x divide-border">
              <div className="min-h-0 min-w-0">
                <Viewport2D />
              </div>
              <div className="min-h-0 min-w-0">
                <Viewport3D />
              </div>
            </div>
          )}

          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute bottom-12 left-1/2 z-20 -translate-x-1/2 rounded-full border border-border bg-foreground px-3.5 py-1.5 text-xs font-medium text-background shadow-md"
            >
              {toastMessage}
            </div>
          )}
        </main>

        <RightPanel />
      </div>
    </div>
  );
}
