"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Stage, Layer, Group, Rect } from "react-konva";
import { Lock, LockOpen, RotateCw, Trash2 } from "lucide-react";
import type Konva from "konva";

import { PhoneBackKonvaLayers } from "@/app/components/case-wizard/PhoneBackKonva";
import {
  createCaseDesignClipFunc,
  createFallbackCaseDesignClipFunc,
  mapGeometryToCanvas,
} from "@/lib/cases/phone-back";
import { useEditorStore } from "@/lib/design/editor-store";
import { STAGE_EXPORT_CROP_ATTR } from "@/lib/design/export";
import {
  fitSelectionView,
  resizeFromHandle,
  rotationKeepingCenter,
  selectionLocalFrame,
  snapRotation,
  worldPoint,
  type ResizeHandle,
} from "@/lib/design/selection-view";
import {
  findTextureImage,
  isLayerLocked,
  isLayerVisible,
  type DesignLayer,
} from "@/lib/design/types";
import DesignImageLayerNode from "@/app/components/case-editor/DesignImageLayerNode";
import { useGuestEditGate } from "@/app/components/case-editor/EditorGuestGate";
import TextLayerNode from "@/app/components/case-editor/TextLayerNode";

type Props = {
  caseColor: string;
  caseMaterial: string;
  onStageRef?: (stage: Konva.Stage | null) => void;
  onReady?: () => void;
  readOnly?: boolean;
  displayMaxWidth?: number;
  displayMaxHeight?: number;
  mobileTouchMode?: boolean;
};

type PinchGesture = {
  layerId: string;
  startDistance: number;
  startAngle: number;
  startScaleX: number;
  startScaleY: number;
  startRotation: number;
  centerX: number;
  centerY: number;
  /** Local center offset before scale. Multiplied by the live scale so the center stays put. */
  halfX: number;
  halfY: number;
  minScaleX: number;
  minScaleY: number;
};

type LayerHandlers = {
  onClick: () => void;
  onTap: () => void;
  onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onTransformEnd: (e: Konva.KonvaEventObject<Event>) => void;
  draggable: boolean;
};

function touchDistance(t1: Touch, t2: Touch): number {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

function touchAngle(t1: Touch, t2: Touch): number {
  return (Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX) * 180) / Math.PI;
}

const CHROME_PAD = 12;
const ACTION_GAP = 6;
const RESIZE_HANDLES: ResizeHandle[] = [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
  "middle-left",
  "middle-right",
  "middle-top",
  "middle-bottom",
];

type ChromeGesture =
  | {
      kind: "rotate";
      startAngle: number;
      startRotation: number;
      centerX: number;
      centerY: number;
      vx: number;
      vy: number;
    }
  | { kind: "resize"; handle: ResizeHandle };

function sameWidths(left: number[] | null, right: number[] | null): boolean {
  if (left === right) return true;
  if (!left || !right || left.length !== right.length) return false;
  return left.every((width, index) => width === right[index]);
}

function readTextLineWidths(text: Konva.Text | undefined): number[] | null {
  const lines = (text as (Konva.Text & { textArr?: Array<{ width: number }> }) | undefined)
    ?.textArr;
  if (!lines?.length) return null;
  return lines.map((line) => line.width);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function CaseCanvas({
  caseColor,
  caseMaterial,
  onStageRef,
  onReady,
  readOnly = false,
  displayMaxWidth,
  displayMaxHeight,
  mobileTouchMode = false,
}: Props) {
  const stageRef = useRef<Konva.Stage>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const readyNotifiedRef = useRef(false);
  const pinchRef = useRef<PinchGesture | null>(null);
  const pinchMovedRef = useRef(false);
  const suppressDragRef = useRef(false);
  const chromeGestureRef = useRef<ChromeGesture | null>(null);
  const chromeMovedRef = useRef(false);

  const layers = useEditorStore((s) => s.document.layers);
  const canvasWidth = useEditorStore((s) => s.document.canvas.width);
  const canvasHeight = useEditorStore((s) => s.document.canvas.height);
  const meta = useEditorStore((s) => s.meta);
  const selectedLayerId = useEditorStore((s) => s.selectedLayerId);
  const previewMode = useEditorStore((s) => s.previewMode);
  const selectLayer = useEditorStore((s) => s.selectLayer);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const setLayerVisible = useEditorStore((s) => s.setLayerVisible);
  const commitHistory = useEditorStore((s) => s.commitHistory);
  const { requireAccount } = useGuestEditGate();
  const [textLineWidths, setTextLineWidths] = useState<number[] | null>(null);
  const [fontEpoch, setFontEpoch] = useState(0);
  const textLineWidthsRef = useRef<number[] | null>(null);
  textLineWidthsRef.current = textLineWidths;

  const width = meta?.canvasWidth ?? canvasWidth;
  const height = meta?.canvasHeight ?? canvasHeight;
  const maxW = displayMaxWidth ?? 280;
  const maxH = displayMaxHeight ?? 480;
  const isClear = caseMaterial === "clear";
  const interactive = !readOnly && !previewMode;
  const selectedLayer = selectedLayerId
    ? layers.find((layer) => layer.id === selectedLayerId) ?? null
    : null;
  const view = fitSelectionView({
    canvasWidth: width,
    canvasHeight: height,
    maxWidth: maxW,
    maxHeight: maxH,
  });
  const layoutWidth = view.phoneCrop.width + CHROME_PAD * 2;
  const layoutHeight = view.phoneCrop.height + CHROME_PAD * 2;
  const stageLeft = CHROME_PAD - view.phoneCrop.x;
  const stageTop = CHROME_PAD - view.phoneCrop.y;
  const model = meta?.model;
  const designClipFunc = model
    ? createCaseDesignClipFunc(mapGeometryToCanvas(model))
    : createFallbackCaseDesignClipFunc(width, height);

  const visibleLayers = layers.filter(isLayerVisible);
  const layerIds = useMemo(
    () => visibleLayers.map((layer) => layer.id).join(","),
    [visibleLayers],
  );

  useEffect(() => {
    if (stageRef.current) onStageRef?.(stageRef.current);
  }, [onStageRef]);

  useEffect(() => {
    if (readyNotifiedRef.current || !onReady) return;
    const stage = stageRef.current;
    if (!stage) return;
    if (stage.width() > 0 && stage.height() > 0) {
      readyNotifiedRef.current = true;
      onReady();
    }
  }, [layoutWidth, layoutHeight, onReady]);

  const selectedLayerRef = useRef(selectedLayer);
  const layersRef = useRef(layers);
  const canvasWidthRef = useRef(width);
  const viewRef = useRef(view);
  const stagePosRef = useRef({ left: stageLeft, top: stageTop });
  const selectLayerRef = useRef(selectLayer);
  const updateLayerRef = useRef(updateLayer);
  const commitHistoryRef = useRef(commitHistory);
  selectedLayerRef.current = selectedLayer;
  layersRef.current = layers;
  canvasWidthRef.current = width;
  viewRef.current = view;
  stagePosRef.current = { left: stageLeft, top: stageTop };
  selectLayerRef.current = selectLayer;
  updateLayerRef.current = updateLayer;
  commitHistoryRef.current = commitHistory;

  useLayoutEffect(() => {
    stageRef.current?.setAttr(STAGE_EXPORT_CROP_ATTR, view.phoneCrop);
  }, [view.phoneCrop]);

  useEffect(() => {
    const fonts = document.fonts;
    if (!fonts) return;
    let cancelled = false;
    const refresh = () => {
      if (!cancelled) setFontEpoch((epoch) => epoch + 1);
    };
    void fonts.ready.then(refresh);
    fonts.addEventListener("loadingdone", refresh);
    return () => {
      cancelled = true;
      fonts.removeEventListener("loadingdone", refresh);
    };
  }, []);

  useLayoutEffect(() => {
    if (!selectedLayer || selectedLayer.type !== "text") {
      setTextLineWidths((current) => (current ? null : current));
      return;
    }
    const group = stageRef.current?.findOne<Konva.Group>(`#${selectedLayer.id}`);
    const text = group?.findOne<Konva.Text>("Text");
    (text as (Konva.Text & { _setTextData?: () => void }) | undefined)?._setTextData?.();
    const next = readTextLineWidths(text);
    setTextLineWidths((current) => (sameWidths(current, next) ? current : next));
  }, [fontEpoch, selectedLayer]);

  const clientToCanvas = useCallback((clientX: number, clientY: number) => {
    const host = wrapperRef.current;
    const current = viewRef.current;
    const stagePos = stagePosRef.current;
    if (!host) return { x: 0, y: 0 };
    const rect = host.getBoundingClientRect();
    return {
      x: (clientX - rect.left - stagePos.left) / current.scale - current.offsetX,
      y: (clientY - rect.top - stagePos.top) / current.scale - current.offsetY,
    };
  }, []);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      const gesture = chromeGestureRef.current;
      const layer = selectedLayerRef.current;
      if (!gesture || !layer || isLayerLocked(layer)) return;
      const point = clientToCanvas(event.clientX, event.clientY);
      chromeMovedRef.current = true;
      if (gesture.kind === "rotate") {
        const angle =
          (Math.atan2(point.y - gesture.centerY, point.x - gesture.centerX) * 180) / Math.PI;
        updateLayer(
          layer.id,
          rotationKeepingCenter({
            rotation: snapRotation(gesture.startRotation + (angle - gesture.startAngle)),
            centerX: gesture.centerX,
            centerY: gesture.centerY,
            vx: gesture.vx,
            vy: gesture.vy,
          }),
          { recordHistory: false },
        );
        return;
      }
      const frame = selectionLocalFrame(
        layer,
        canvasWidthRef.current,
        textLineWidthsRef.current,
      );
      updateLayer(
        layer.id,
        resizeFromHandle({
          handle: gesture.handle,
          pointerX: point.x,
          pointerY: point.y,
          x: layer.x,
          y: layer.y,
          rotation: layer.rotation,
          scaleX: layer.scaleX,
          scaleY: layer.scaleY,
          lockAspect: true,
          ...frame,
        }),
        { recordHistory: false },
      );
    };
    const end = () => {
      if (chromeGestureRef.current && chromeMovedRef.current) commitHistory();
      chromeGestureRef.current = null;
      chromeMovedRef.current = false;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [clientToCanvas, commitHistory, updateLayer]);

  const handleStageClick = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (readOnly || previewMode) return;
    const stage = e.target.getStage();
    if (!stage || e.target === stage) {
      selectLayer(null);
      return;
    }
    const ids = new Set(layers.map((layer) => layer.id));
    let node: Konva.Node | null = e.target;
    while (node && node !== stage) {
      const id = node.id();
      if (id && ids.has(id)) return;
      node = node.getParent();
    }
    selectLayer(null);
  };

  const layerContainsPoint = useCallback((layer: DesignLayer, point: { x: number; y: number }) => {
    const frame = selectionLocalFrame(
      layer,
      canvasWidthRef.current,
      layer.type === "text" && selectedLayerRef.current?.id === layer.id
        ? textLineWidthsRef.current
        : null,
    );
    if (Math.abs(layer.scaleX) < 1e-6 || Math.abs(layer.scaleY) < 1e-6) return false;
    const rad = (layer.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const dx = point.x - layer.x;
    const dy = point.y - layer.y;
    const localX = (dx * cos + dy * sin) / layer.scaleX + frame.offsetX;
    const localY = (-dx * sin + dy * cos) / layer.scaleY + frame.offsetY;
    return localX >= 0 && localX <= frame.width && localY >= 0 && localY <= frame.height;
  }, []);

  useEffect(() => {
    const host = wrapperRef.current;
    if (!host || readOnly || previewMode) return;

    const topLayerAt = (point: { x: number; y: number }) => {
      const list = layersRef.current.filter(isLayerVisible);
      for (let index = list.length - 1; index >= 0; index -= 1) {
        const layer = list[index];
        if (!layer || isLayerLocked(layer)) continue;
        if (layerContainsPoint(layer, point)) return layer;
      }
      return null;
    };

    const begin = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      event.preventDefault();
      if (chromeGestureRef.current || pinchRef.current) return;
      const first = event.touches[0];
      const second = event.touches[1];
      if (!first || !second) return;
      const selected = selectedLayerRef.current;
      let layer: DesignLayer | null = null;
      if (selected) {
        if (isLayerLocked(selected) || !isLayerVisible(selected)) return;
        layer = selected;
      } else {
        const mid = clientToCanvas(
          (first.clientX + second.clientX) / 2,
          (first.clientY + second.clientY) / 2,
        );
        layer = topLayerAt(mid);
      }
      if (!layer) return;
      const distance = touchDistance(first, second);
      if (distance < 1) return;
      const frame = selectionLocalFrame(
        layer,
        canvasWidthRef.current,
        layer.type === "text" && selectedLayerRef.current?.id === layer.id
          ? textLineWidthsRef.current
          : null,
      );
      const center = worldPoint({
        x: layer.x,
        y: layer.y,
        rotation: layer.rotation,
        scaleX: layer.scaleX,
        scaleY: layer.scaleY,
        offsetX: frame.offsetX,
        offsetY: frame.offsetY,
        localX: frame.width / 2,
        localY: frame.height / 2,
      });
      stageRef.current?.findOne(`#${layer.id}`)?.stopDrag();
      selectLayerRef.current(layer.id);
      pinchMovedRef.current = false;
      pinchRef.current = {
        layerId: layer.id,
        startDistance: distance,
        startAngle: touchAngle(first, second),
        startScaleX: layer.scaleX,
        startScaleY: layer.scaleY,
        startRotation: layer.rotation,
        centerX: center.x,
        centerY: center.y,
        halfX: frame.width / 2 - frame.offsetX,
        halfY: frame.height / 2 - frame.offsetY,
        minScaleX: 10 / Math.max(1, frame.width),
        minScaleY: 10 / Math.max(1, frame.height),
      };
    };

    const move = (event: TouchEvent) => {
      if (event.touches.length === 2) event.preventDefault();
      const gesture = pinchRef.current;
      if (!gesture || event.touches.length !== 2) return;
      const first = event.touches[0];
      const second = event.touches[1];
      if (!first || !second) return;
      const layer = layersRef.current.find((item) => item.id === gesture.layerId);
      if (!layer || isLayerLocked(layer)) return;
      const distance = touchDistance(first, second);
      const factor = distance / gesture.startDistance;
      let scaleX = gesture.startScaleX * factor;
      let scaleY = gesture.startScaleY * factor;
      const bump = Math.max(
        Math.abs(scaleX) < gesture.minScaleX ? gesture.minScaleX / Math.abs(scaleX || 1) : 1,
        Math.abs(scaleY) < gesture.minScaleY ? gesture.minScaleY / Math.abs(scaleY || 1) : 1,
      );
      if (bump > 1) {
        scaleX *= bump;
        scaleY *= bump;
      }
      pinchMovedRef.current = true;
      stageRef.current?.findOne(`#${gesture.layerId}`)?.stopDrag();
      updateLayerRef.current(
        gesture.layerId,
        {
          scaleX,
          scaleY,
          ...rotationKeepingCenter({
            rotation: snapRotation(
              gesture.startRotation + (touchAngle(first, second) - gesture.startAngle),
            ),
            centerX: gesture.centerX,
            centerY: gesture.centerY,
            vx: gesture.halfX * scaleX,
            vy: gesture.halfY * scaleY,
          }),
        },
        { recordHistory: false },
      );
    };

    const end = () => {
      const hadPinch = pinchRef.current != null;
      if (hadPinch && pinchMovedRef.current) commitHistoryRef.current();
      pinchRef.current = null;
      pinchMovedRef.current = false;
      if (!hadPinch) return;
      // Konva may still emit dragend for the finger that started the pinch.
      suppressDragRef.current = true;
      setTimeout(() => {
        suppressDragRef.current = false;
      }, 0);
    };

    host.addEventListener("touchstart", begin, { passive: false });
    host.addEventListener("touchmove", move, { passive: false });
    host.addEventListener("touchend", end);
    host.addEventListener("touchcancel", end);
    return () => {
      host.removeEventListener("touchstart", begin);
      host.removeEventListener("touchmove", move);
      host.removeEventListener("touchend", end);
      host.removeEventListener("touchcancel", end);
    };
  }, [clientToCanvas, layerContainsPoint, previewMode, readOnly]);

  const layerHandlers = useMemo(() => {
    const handlers = new Map<string, LayerHandlers>();
    const isInteractive = !readOnly && !previewMode;

    for (const layer of visibleLayers) {
      const locked = isLayerLocked(layer);
      handlers.set(layer.id, {
        onClick: () => isInteractive && selectLayer(layer.id),
        onTap: () => isInteractive && selectLayer(layer.id),
        onDragEnd: (e) => {
          if (locked || pinchRef.current || suppressDragRef.current) {
            suppressDragRef.current = false;
            return;
          }
          updateLayer(layer.id, { x: e.target.x(), y: e.target.y() });
        },
        onTransformEnd: (e) => {
          if (locked) return;
          const node = e.target;
          updateLayer(layer.id, {
            x: node.x(),
            y: node.y(),
            rotation: node.rotation(),
            scaleX: node.scaleX(),
            scaleY: node.scaleY(),
          });
        },
        draggable: isInteractive && !locked,
      });
    }

    return handlers;
  }, [
    visibleLayers,
    readOnly,
    previewMode,
    selectLayer,
    updateLayer,
    layerIds,
  ]);

  const bodyFill = isClear ? "rgba(10,10,15,0.85)" : "#0a0a0f";

  const selectedLocked = selectedLayer ? isLayerLocked(selectedLayer) : false;
  const handleSize = mobileTouchMode ? 22 : 14;
  const actionSize = mobileTouchMode ? 40 : 32;
  const selection = useMemo(() => {
    if (!interactive || !selectedLayer || !isLayerVisible(selectedLayer)) return null;
    const frame = selectionLocalFrame(
      selectedLayer,
      width,
      selectedLayer.type === "text" ? textLineWidths : null,
    );
    const toScreen = (canvasX: number, canvasY: number) => ({
      x: stageLeft + view.phoneCrop.x + (canvasX + view.offsetX) * view.scale,
      y: stageTop + view.phoneCrop.y + (canvasY + view.offsetY) * view.scale,
    });
    const at = (localX: number, localY: number) => {
      const point = worldPoint({
        x: selectedLayer.x,
        y: selectedLayer.y,
        rotation: selectedLayer.rotation,
        scaleX: selectedLayer.scaleX,
        scaleY: selectedLayer.scaleY,
        offsetX: frame.offsetX,
        offsetY: frame.offsetY,
        localX,
        localY,
      });
      return toScreen(point.x, point.y);
    };
    return {
      center: at(frame.width / 2, frame.height / 2),
      width: Math.max(1, frame.width * Math.abs(selectedLayer.scaleX) * view.scale),
      height: Math.max(1, frame.height * Math.abs(selectedLayer.scaleY) * view.scale),
      rotation: selectedLayer.rotation,
      corners: [
        at(0, 0),
        at(frame.width, 0),
        at(frame.width, frame.height),
        at(0, frame.height),
      ],
      handles: RESIZE_HANDLES.map((handle) => {
        const nx = handle.includes("right") ? 1 : handle.includes("left") ? 0 : 0.5;
        const ny = handle.includes("bottom") ? 1 : handle.includes("top") ? 0 : 0.5;
        return { handle, ...at(frame.width * nx, frame.height * ny) };
      }),
    };
  }, [interactive, selectedLayer, stageLeft, stageTop, textLineWidths, view, width]);

  const placeControl = (x: number, y: number, size: number) => ({
    x: clamp(x, 0, Math.max(0, layoutWidth - size)),
    y: clamp(y, 0, Math.max(0, layoutHeight - size)),
  });

  return (
    <div
      ref={wrapperRef}
      className="relative mx-auto"
      onPointerDown={(event) => {
        if (!interactive) return;
        if (event.target === event.currentTarget) selectLayer(null);
      }}
      style={{ width: layoutWidth, height: layoutHeight, touchAction: "none" }}
    >
      <div
        className="pointer-events-none absolute rounded-[2rem] shadow-2xl"
        style={{
          left: 0,
          top: 0,
          width: layoutWidth,
          height: layoutHeight,
          backgroundColor: isClear ? "rgba(255,255,255,0.06)" : caseColor,
          border: "2px solid rgba(255,255,255,0.12)",
        }}
      />
      <div className="absolute" style={{ left: stageLeft, top: stageTop }}>
        <Stage
          ref={stageRef}
          width={view.stageWidth}
          height={view.stageHeight}
          scaleX={view.scale}
          scaleY={view.scale}
          onClick={handleStageClick}
          onTap={handleStageClick}
        >
          <Layer>
            <Group x={view.offsetX} y={view.offsetY}>
              {model ? (
                <PhoneBackKonvaLayers
                  model={model}
                  bodyFill={bodyFill}
                  showGuides={false}
                  showCamera={false}
                />
              ) : (
                <Rect
                  x={0}
                  y={0}
                  width={width}
                  height={height}
                  fill={bodyFill}
                  cornerRadius={16}
                />
              )}

              <Group clipFunc={designClipFunc}>
                {visibleLayers.map((layer: DesignLayer) => {
                  const commonHandlers = layerHandlers.get(layer.id)!;

                  if (layer.type === "text") {
                    return (
                      <TextLayerNode
                        key={layer.id}
                        layer={layer}
                        canvasWidth={width}
                        handlers={commonHandlers}
                        textureImage={findTextureImage(layers, layer)}
                      />
                    );
                  }

                  return (
                    <DesignImageLayerNode
                      key={layer.id}
                      layer={layer}
                      handlers={commonHandlers}
                    />
                  );
                })}
              </Group>

              {!previewMode && !readOnly && model ? (
                <PhoneBackKonvaLayers
                  model={model}
                  showBody={false}
                  showLogo={false}
                  showCamera={false}
                  showGuides
                />
              ) : null}

              {model ? (
                <PhoneBackKonvaLayers
                  model={model}
                  showBody={false}
                  showLogo={false}
                  showGuides={false}
                  showCamera
                />
              ) : null}

            </Group>
          </Layer>
        </Stage>
      </div>
      {selection && selectedLayer ? (
        <SelectionChrome
          selection={selection}
          locked={selectedLocked}
          handleSize={handleSize}
          actionSize={actionSize}
          layoutWidth={layoutWidth}
          layoutHeight={layoutHeight}
          placeControl={placeControl}
          onLock={() => {
            const apply = () => updateLayer(selectedLayer.id, { locked: !selectedLocked });
            if (selectedLocked) {
              requireAccount(apply);
              return;
            }
            apply();
          }}
          onDelete={() => setLayerVisible(selectedLayer.id, false)}
          onRotateStart={(event) => {
            if (selectedLocked) return;
            event.preventDefault();
            event.stopPropagation();
            const frame = selectionLocalFrame(selectedLayer, width, textLineWidths);
            const center = worldPoint({
              x: selectedLayer.x,
              y: selectedLayer.y,
              rotation: selectedLayer.rotation,
              scaleX: selectedLayer.scaleX,
              scaleY: selectedLayer.scaleY,
              offsetX: frame.offsetX,
              offsetY: frame.offsetY,
              localX: frame.width / 2,
              localY: frame.height / 2,
            });
            const point = clientToCanvas(event.clientX, event.clientY);
            chromeMovedRef.current = false;
            chromeGestureRef.current = {
              kind: "rotate",
              startAngle:
                (Math.atan2(point.y - center.y, point.x - center.x) * 180) / Math.PI,
              startRotation: selectedLayer.rotation,
              centerX: center.x,
              centerY: center.y,
              vx: (frame.width / 2 - frame.offsetX) * selectedLayer.scaleX,
              vy: (frame.height / 2 - frame.offsetY) * selectedLayer.scaleY,
            };
          }}
          onResizeStart={(handle, event) => {
            if (selectedLocked) return;
            event.preventDefault();
            event.stopPropagation();
            chromeMovedRef.current = false;
            chromeGestureRef.current = { kind: "resize", handle };
          }}
        />
      ) : null}
    </div>
  );
}

function SelectionChrome({
  selection,
  locked,
  handleSize,
  actionSize,
  layoutWidth,
  layoutHeight,
  placeControl,
  onLock,
  onDelete,
  onRotateStart,
  onResizeStart,
}: {
  selection: {
    center: { x: number; y: number };
    width: number;
    height: number;
    rotation: number;
    corners: Array<{ x: number; y: number }>;
    handles: Array<{ handle: ResizeHandle; x: number; y: number }>;
  };
  locked: boolean;
  handleSize: number;
  actionSize: number;
  layoutWidth: number;
  layoutHeight: number;
  placeControl: (x: number, y: number, size: number) => { x: number; y: number };
  onLock: () => void;
  onDelete: () => void;
  onRotateStart: (event: React.PointerEvent<HTMLButtonElement>) => void;
  onResizeStart: (handle: ResizeHandle, event: React.PointerEvent<HTMLButtonElement>) => void;
}) {
  const anchorFill = locked ? "#94a3b8" : "#ffffff";
  const anchorStroke = locked ? "#64748b" : "#06b6d4";
  const rowWidth = actionSize * 3 + ACTION_GAP * 2;
  const minX = Math.min(...selection.corners.map((corner) => corner.x));
  const maxX = Math.max(...selection.corners.map((corner) => corner.x));
  const minY = Math.min(...selection.corners.map((corner) => corner.y));
  const row = {
    x: clamp((minX + maxX) / 2 - rowWidth / 2, 0, Math.max(0, layoutWidth - rowWidth)),
    y: clamp(minY - ACTION_GAP - actionSize, 0, Math.max(0, layoutHeight - actionSize)),
  };
  const actions: Array<{
    key: string;
    label: string;
    icon: React.ReactNode;
    onPointerDown?: (event: React.PointerEvent<HTMLButtonElement>) => void;
    onClick?: () => void;
  }> = [
    {
      key: "rotate",
      label: "چرخاندن",
      icon: <RotateCw size={16} />,
      onPointerDown: onRotateStart,
    },
    {
      key: "lock",
      label: locked ? "باز کردن قفل لایه" : "قفل کردن لایه",
      icon: locked ? <Lock size={16} /> : <LockOpen size={16} />,
      onClick: onLock,
    },
    {
      key: "delete",
      label: "حذف",
      icon: <Trash2 size={16} />,
      onClick: onDelete,
    },
  ];

  return (
    <>
      <div
        className="pointer-events-none absolute z-10 border-2 border-cyan-400"
        style={{
          left: selection.center.x,
          top: selection.center.y,
          width: selection.width,
          height: selection.height,
          transform: `translate(-50%, -50%) rotate(${selection.rotation}deg)`,
        }}
      />
      {selection.handles.map((handle) => {
        const pos = placeControl(handle.x - handleSize / 2, handle.y - handleSize / 2, handleSize);
        return (
          <button
            key={handle.handle}
            type="button"
            aria-label="تغییر اندازه"
            onPointerDown={(event) => onResizeStart(handle.handle, event)}
            className="absolute z-20 rounded-sm border-2"
            style={{
              left: pos.x,
              top: pos.y,
              width: handleSize,
              height: handleSize,
              backgroundColor: anchorFill,
              borderColor: anchorStroke,
              touchAction: "none",
            }}
          />
        );
      })}
      {actions.map((action, index) => (
        <button
          key={action.key}
          type="button"
          aria-label={action.label}
          title={action.label}
          aria-pressed={action.key === "lock" ? locked : undefined}
          onPointerDown={(event) => {
            event.stopPropagation();
            action.onPointerDown?.(event);
          }}
          onClick={(event) => {
            event.stopPropagation();
            action.onClick?.();
          }}
          data-editor-guide={action.key === "lock" ? "layer-lock" : undefined}
          className={`absolute z-30 flex items-center justify-center rounded-full border shadow-lg ${
            locked && action.key === "lock"
              ? "border-amber-300 bg-amber-400 text-black"
              : "border-cyan-300 bg-white text-slate-900"
          }`}
          style={{
            left: row.x + index * (actionSize + ACTION_GAP),
            top: row.y,
            width: actionSize,
            height: actionSize,
            touchAction: "none",
          }}
        >
          {action.icon}
        </button>
      ))}
    </>
  );
}

export default memo(CaseCanvas);
