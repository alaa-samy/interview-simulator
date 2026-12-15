"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { WhiteboardItem, WhiteboardTool } from "@interview-simulator/shared";

type Props = {
  onItemsChange?: (items: WhiteboardItem[]) => void;
};

type Point = [number, number];

type Stroke = {
  id: number;
  tool: WhiteboardTool | "eraser";
  color: string;
  width: number;
  points: Point[];
};

const TOOL_KEYS = ["pen", "eraser", "rectangle", "arrow"] as const;

type ToolKey = (typeof TOOL_KEYS)[number];

const STROKE_TOOL_BY_KEY: Record<ToolKey, Stroke["tool"]> = {
  pen: "pen",
  eraser: "eraser",
  rectangle: "rect",
  arrow: "arrow"
};

const TOOL_ICONS: Record<ToolKey, string> = {
  pen: "m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z",
  eraser: "M7.5 21 3 16.5 13.5 6l4.5 4.5L7.5 21Zm0 0H21",
  rectangle: "M4 5.5h16v13H4z",
  arrow: "M5 19 19 5m0 0h-8m8 0v8"
};

const UNDO_ICON = "M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3";

const CLEAR_ICON =
  "m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0";

const COLORS = [
  { name: "indigo", value: "#4f46e5" },
  { name: "rose", value: "#e11d48" },
  { name: "amber", value: "#d97706" },
  { name: "emerald", value: "#059669" },
  { name: "sky", value: "#0284c7" },
  { name: "black", value: "#0f172a" }
] as const;

const MAX_STROKES = 200;

function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke, width: number, height: number): void {
  ctx.save();
  if (stroke.tool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "rgba(0,0,0,1)";
    ctx.lineWidth = stroke.width * 4;
  } else {
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width;
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const px = (point: Point): [number, number] => [(point[0] / 100) * width, (point[1] / 100) * height];
  const first = px(stroke.points[0]);
  const last = px(stroke.points[stroke.points.length - 1]);
  if (stroke.tool === "rect") {
    ctx.beginPath();
    ctx.roundRect(Math.min(first[0], last[0]), Math.min(first[1], last[1]), Math.abs(last[0] - first[0]), Math.abs(last[1] - first[1]), 8);
    ctx.stroke();
  } else if (stroke.tool === "arrow") {
    const angle = Math.atan2(last[1] - first[1], last[0] - first[0]);
    const head = Math.max(12, stroke.width * 4);
    ctx.beginPath();
    ctx.moveTo(first[0], first[1]);
    ctx.lineTo(last[0], last[1]);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(last[0], last[1]);
    ctx.lineTo(last[0] - head * Math.cos(angle - Math.PI / 6), last[1] - head * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(last[0] - head * Math.cos(angle + Math.PI / 6), last[1] - head * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fillStyle = stroke.color;
    ctx.fill();
  } else {
    ctx.beginPath();
    if (stroke.points.length === 1) {
      ctx.arc(first[0], first[1], (stroke.tool === "eraser" ? stroke.width * 2 : stroke.width) / 2, 0, Math.PI * 2);
      ctx.fillStyle = stroke.tool === "eraser" ? "rgba(0,0,0,1)" : stroke.color;
      ctx.fill();
    } else {
      stroke.points.forEach((point, index) => {
        const [x, y] = px(point);
        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();
    }
  }
  ctx.restore();
}

function toPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number): Point {
  const rect = canvas.getBoundingClientRect();
  const x = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
  const y = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

function toItems(strokes: Stroke[]): WhiteboardItem[] {
  const items: WhiteboardItem[] = [];
  for (const stroke of strokes) {
    if (stroke.tool === "eraser") {
      continue;
    }
    if (stroke.tool === "pen") {
      const xs = stroke.points.map((point) => point[0]);
      const ys = stroke.points.map((point) => point[1]);
      items.push({
        tool: "pen",
        color: stroke.color,
        from: [Math.min(...xs), Math.min(...ys)],
        to: [Math.max(...xs), Math.max(...ys)]
      });
      continue;
    }
    items.push({
      tool: stroke.tool,
      color: stroke.color,
      from: stroke.points[0],
      to: stroke.points[stroke.points.length - 1]
    });
  }
  return items.slice(-80);
}

export function WhiteboardPanel({ onItemsChange }: Props) {
  const t = useTranslations("interview.whiteboard");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const previewRef = useRef<Stroke | null>(null);
  const drawingRef = useRef(false);
  const nextIdRef = useRef(1);
  const onItemsChangeRef = useRef(onItemsChange);
  const [activeTool, setActiveTool] = useState<ToolKey>("pen");
  const [activeColor, setActiveColor] = useState<string>(COLORS[0].value);
  const [version, setVersion] = useState(0);

  onItemsChangeRef.current = onItemsChange;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const pixelWidth = Math.max(1, Math.round(rect.width * dpr));
    const pixelHeight = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    for (const stroke of strokesRef.current) {
      drawStroke(ctx, stroke, rect.width, rect.height);
    }
    if (previewRef.current) {
      drawStroke(ctx, previewRef.current, rect.width, rect.height);
    }
  }, []);

  useEffect(() => {
    draw();
    onItemsChangeRef.current?.(toItems(strokesRef.current));
  }, [version, draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const observer = new ResizeObserver(() => draw());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [draw]);

  function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    previewRef.current = {
      id: nextIdRef.current++,
      tool: STROKE_TOOL_BY_KEY[activeTool],
      color: activeColor,
      width: activeTool === "eraser" ? 6 : 3,
      points: [toPoint(canvas, event.clientX, event.clientY)]
    };
    draw();
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const stroke = previewRef.current;
    if (!drawingRef.current || !stroke || !canvas) {
      return;
    }
    const point = toPoint(canvas, event.clientX, event.clientY);
    if (stroke.tool === "pen" || stroke.tool === "eraser") {
      const last = stroke.points[stroke.points.length - 1];
      if (Math.abs(last[0] - point[0]) + Math.abs(last[1] - point[1]) > 0.4) {
        stroke.points.push(point);
      }
    } else {
      stroke.points = [stroke.points[0], point];
    }
    draw();
  }

  function handlePointerUp() {
    const stroke = previewRef.current;
    drawingRef.current = false;
    previewRef.current = null;
    if (stroke && (stroke.points.length > 1 || stroke.tool === "pen")) {
      strokesRef.current = [...strokesRef.current, stroke].slice(-MAX_STROKES);
      setVersion((value) => value + 1);
      return;
    }
    draw();
  }

  function handleUndo() {
    strokesRef.current = strokesRef.current.slice(0, -1);
    setVersion((value) => value + 1);
  }

  function handleClear() {
    strokesRef.current = [];
    setVersion((value) => value + 1);
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex items-center justify-between bg-slate-900 px-4 py-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-100">{t("title")}</h2>
        <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          {t("aiVisible")}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-slate-50 px-3 py-2">
        {TOOL_KEYS.map((tool) => (
          <button
            key={tool}
            type="button"
            onClick={() => setActiveTool(tool)}
            title={t(`tools.${tool}`)}
            aria-label={t(`tools.${tool}`)}
            aria-pressed={activeTool === tool}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
              activeTool === tool
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white text-slate-500 ring-1 ring-slate-200 hover:text-slate-800"
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d={TOOL_ICONS[tool]} />
            </svg>
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-slate-200" aria-hidden />
        {COLORS.map((color) => (
          <button
            key={color.name}
            type="button"
            onClick={() => setActiveColor(color.value)}
            title={t(`colors.${color.name}`)}
            aria-label={t(`colors.${color.name}`)}
            aria-pressed={activeColor === color.value}
            style={{ backgroundColor: color.value }}
            className={`h-6 w-6 rounded-full transition ${
              activeColor === color.value ? "ring-2 ring-slate-900 ring-offset-2" : "ring-1 ring-slate-200 hover:scale-110"
            }`}
          />
        ))}
        <span className="mx-1 h-5 w-px bg-slate-200" aria-hidden />
        <button
          type="button"
          onClick={handleUndo}
          title={t("tools.undo")}
          aria-label={t("tools.undo")}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200 transition hover:text-slate-800"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d={UNDO_ICON} />
          </svg>
        </button>
        <button
          type="button"
          onClick={handleClear}
          title={t("tools.clear")}
          aria-label={t("tools.clear")}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200 transition hover:text-rose-600"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d={CLEAR_ICON} />
          </svg>
        </button>
      </div>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="min-h-0 w-full flex-1 cursor-crosshair touch-none"
        style={{
          backgroundImage:
            "radial-gradient(rgb(226 232 240 / 0.9) 1px, transparent 1px)",
          backgroundSize: "22px 22px"
        }}
      />
    </div>
  );
}
