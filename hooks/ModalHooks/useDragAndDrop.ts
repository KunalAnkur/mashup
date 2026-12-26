import React from "react";

/** Makes a whole page a drop target for files. `onDrop` runs inside the browser's drop event. */
export const useDragAndDrop = (onDrop: (dataTransfer: DataTransfer) => void) => {
  const [isDragging, setIsDragging] = React.useState(false);

  const hasFiles = (e: React.DragEvent) => e.dataTransfer.types.includes("Files");

  const handleDragOver = (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setIsDragging(true);
  };

  // Moving onto a child also fires "leave": only leaving the page itself counts.
  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    setIsDragging(false);
    onDrop(e.dataTransfer);
  };

  return {
    isDragging,
    dragHandlers: {
      onDragEnter: handleDragOver,
      onDragOver: handleDragOver,
      onDragLeave: handleDragLeave,
      onDrop: handleDrop,
    },
  };
};
