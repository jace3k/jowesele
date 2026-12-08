"use client";

import { type DragEvent, useEffect, useRef, useState } from "react";

const hasFiles = (dt: DataTransfer | null) =>
  !!dt && Array.from(dt.types).includes("Files");

/**
 * Desktop drag-and-drop of files. While the hook is mounted, files dropped
 * anywhere on the window never make the browser navigate to them.
 *
 * - `anywhere: false` (default): only drops on the element given `zoneProps`
 *   count; elsewhere the cursor shows "not allowed".
 * - `anywhere: true`: the whole window is the drop target (no zoneProps needed).
 *
 * `dragging` is true while files are dragged over the window, `over` while
 * they are over the zone.
 */
export function useFileDrop(
  onFiles: (files: File[]) => void,
  { anywhere = false }: { anywhere?: boolean } = {},
) {
  const [dragging, setDragging] = useState(false);
  const [over, setOver] = useState(false);
  const onFilesRef = useRef(onFiles);
  const zoneDepth = useRef(0);
  useEffect(() => {
    onFilesRef.current = onFiles;
  });

  useEffect(() => {
    // dragenter/dragleave fire for every child element: count the depth.
    let depth = 0;
    const reset = () => {
      depth = 0;
      zoneDepth.current = 0;
      setDragging(false);
      setOver(false);
    };
    const onEnter = (e: globalThis.DragEvent) => {
      if (!hasFiles(e.dataTransfer)) return;
      depth++;
      setDragging(true);
    };
    const onLeave = (e: globalThis.DragEvent) => {
      if (!hasFiles(e.dataTransfer)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) reset();
    };
    const onOver = (e: globalThis.DragEvent) => {
      if (!hasFiles(e.dataTransfer) || !e.dataTransfer) return;
      e.preventDefault();
      e.dataTransfer.dropEffect =
        anywhere || zoneDepth.current > 0 ? "copy" : "none";
    };
    const onDrop = (e: globalThis.DragEvent) => {
      if (!hasFiles(e.dataTransfer)) return;
      e.preventDefault();
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (anywhere && files.length) onFilesRef.current(files);
      reset();
    };
    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("dragover", onOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("drop", onDrop);
    };
  }, [anywhere]);

  // React handlers run before the window listeners (the event bubbles from
  // React's root up to window), which then reset the state.
  const zoneProps = {
    onDragEnter: (e: DragEvent) => {
      if (!hasFiles(e.dataTransfer)) return;
      zoneDepth.current++;
      setOver(true);
    },
    onDragLeave: (e: DragEvent) => {
      if (!hasFiles(e.dataTransfer)) return;
      zoneDepth.current = Math.max(0, zoneDepth.current - 1);
      if (zoneDepth.current === 0) setOver(false);
    },
    onDrop: (e: DragEvent) => {
      if (anywhere || !hasFiles(e.dataTransfer)) return;
      const files = Array.from(e.dataTransfer.files);
      if (files.length) onFilesRef.current(files);
    },
  };

  return { dragging, over, zoneProps };
}
