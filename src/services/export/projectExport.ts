import type { ProjectData } from "@/domain/types/planner";
import { formatDimension } from "@/domain/geometry/units";

function sanitizeFileName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/gi, "-")
      .replace(/^-+|-+$/g, "") || "ambiente-3d"
  );
}

function triggerDownload(dataUrl: string, fileName: string): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Captura o canvas WebGL da cena 3D como DataURL PNG.
 */
export function capture3DDataUrl(): string | null {
  if (typeof document === "undefined") return null;
  const canvas = document.querySelector<HTMLCanvasElement>(
    '[data-scene3d-container="true"] canvas'
  );
  if (!canvas) return null;
  try {
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

/**
 * Converte o SVG da planta baixa 2D em DataURL PNG com fundo branco.
 */
export async function capture2DDataUrl(): Promise<string | null> {
  if (typeof document === "undefined") return null;
  const svg = document.querySelector<SVGSVGElement>(
    'svg[data-floorplan-svg="true"]'
  );
  if (!svg) return null;

  const serializer = new XMLSerializer();
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

  const svgString = serializer.serializeToString(clone);
  const blob = new Blob([svgString], {
    type: "image/svg+xml;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1400;
      canvas.height = 1000;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve(null);
        return;
      }

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const scale = Math.min(
        (canvas.width - 60) / img.width,
        (canvas.height - 60) / img.height
      );
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      ctx.drawImage(
        img,
        (canvas.width - drawW) / 2,
        (canvas.height - drawH) / 2,
        drawW,
        drawH
      );

      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Exporta a visualização ativa (3D ou 2D) como imagem PNG.
 */
export async function exportActiveViewPng(
  projectName: string,
  viewMode: "2d" | "3d" | "split"
): Promise<boolean> {
  const base = sanitizeFileName(projectName);

  if (viewMode === "2d") {
    const dataUrl = await capture2DDataUrl();
    if (!dataUrl) return false;
    triggerDownload(dataUrl, `${base}-planta-2d.png`);
    return true;
  }

  const data3d = capture3DDataUrl();
  if (data3d) {
    triggerDownload(data3d, `${base}-vista-3d.png`);
    return true;
  }

  const data2d = await capture2DDataUrl();
  if (data2d) {
    triggerDownload(data2d, `${base}-planta-2d.png`);
    return true;
  }

  return false;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Gera um relatório arquitetônico imprimível em PDF (via diálogo nativo do navegador).
 */
export async function exportProjectPdfReport(
  project: ProjectData
): Promise<boolean> {
  if (typeof window === "undefined") return false;

  const [img2D, img3D] = await Promise.all([
    capture2DDataUrl(),
    Promise.resolve(capture3DDataUrl()),
  ]);

  const printWin = window.open("", "_blank", "width=1024,height=768");
  if (!printWin) return false;

  const { room } = project;
  const areaM2 = ((room.width * room.length) / 10000).toFixed(2);
  const unit = room.displayUnit;

  const furnitureRows =
    project.furniture.length > 0
      ? project.furniture
          .map(
            (item, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td>${escapeHtml(item.name)}</td>
            <td>${formatDimension(item.dimensions.width, unit)} × ${formatDimension(item.dimensions.depth, unit)} × ${formatDimension(item.dimensions.height, unit)}</td>
            <td>X: ${formatDimension(item.position.x, unit)}, Z: ${formatDimension(item.position.z, unit)}</td>
            <td>${item.rotationY}°</td>
          </tr>`
          )
          .join("")
      : `<tr><td colspan="5" style="text-align:center;color:#71717a;">Nenhum móvel adicionado.</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Relatório — ${escapeHtml(project.name)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #18181b; margin: 28px; }
    h1 { font-size: 22px; margin: 0 0 4px; }
    .meta { color: #52525b; font-size: 13px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
    .card { border: 1px solid #e4e4e7; border-radius: 8px; padding: 10px 12px; }
    .card span { display: block; font-size: 11px; color: #71717a; }
    .card strong { font-size: 15px; }
    .views { display: grid; grid-template-columns: ${img2D && img3D ? "1fr 1fr" : "1fr"}; gap: 14px; margin-bottom: 22px; }
    .view-box { border: 1px solid #e4e4e7; border-radius: 8px; padding: 10px; text-align: center; }
    .view-box img { max-width: 100%; max-height: 320px; object-fit: contain; }
    .view-box p { margin: 6px 0 0; font-size: 12px; color: #52525b; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #e4e4e7; padding: 7px 9px; text-align: left; }
    th { background: #f4f4f5; font-weight: 600; }
    @media print { body { margin: 12mm; } }
  </style>
</head>
<body>
  <h1>${escapeHtml(project.name)}</h1>
  <div class="meta">Relatório de Planejamento de Ambiente • Gerado em ${new Date().toLocaleString("pt-BR")}</div>

  <div class="grid">
    <div class="card"><span>Largura (X)</span><strong>${formatDimension(room.width, unit)}</strong></div>
    <div class="card"><span>Comprimento (Z)</span><strong>${formatDimension(room.length, unit)}</strong></div>
    <div class="card"><span>Altura (Y)</span><strong>${formatDimension(room.height, unit)}</strong></div>
    <div class="card"><span>Área útil</span><strong>${areaM2} m²</strong></div>
  </div>

  ${
    img2D || img3D
      ? `<div class="views">
          ${img2D ? `<div class="view-box"><img src="${img2D}" alt="Planta Baixa 2D" /><p>Planta Baixa 2D</p></div>` : ""}
          ${img3D ? `<div class="view-box"><img src="${img3D}" alt="Visualização 3D" /><p>Visualização 3D</p></div>` : ""}
        </div>`
      : ""
  }

  <h2 style="font-size:15px;margin:0 0 8px;">Lista de Móveis (${project.furniture.length})</h2>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Móvel</th>
        <th>Dimensões (L × P × A)</th>
        <th>Posição</th>
        <th>Rotação</th>
      </tr>
    </thead>
    <tbody>${furnitureRows}</tbody>
  </table>

  <script>
    window.onload = function () { window.print(); };
  </script>
</body>
</html>`;

  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();
  return true;
}
