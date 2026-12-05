"use client";

import { Component, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

const Scene3D = dynamic(() => import("./Scene3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-zinc-100 text-sm text-muted-foreground dark:bg-zinc-950">
      Carregando motor 3D...
    </div>
  ),
});

interface ErrorBoundaryState {
  hasError: boolean;
}

class Viewport3DErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-zinc-100 p-6 text-center dark:bg-zinc-950">
          <AlertTriangle className="size-8 text-destructive" />
          <div className="space-y-1">
            <p className="text-sm font-semibold">
              Erro ao inicializar a visualização 3D
            </p>
            <p className="max-w-xs text-xs text-muted-foreground">
              Verifique se a aceleração de hardware (WebGL) está ativa no
              navegador ou tente recarregar a cena.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => this.setState({ hasError: false })}
          >
            <RotateCcw className="size-3.5" />
            Tentar novamente
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

export function Viewport3D() {
  return (
    <Viewport3DErrorBoundary>
      <Scene3D />
    </Viewport3DErrorBoundary>
  );
}
