"use client";

// PDF drag-and-drop with click-to-browse. Single file.

import { useRef, useState } from "react";
import { Upload, X } from "lucide-react";

interface FileDropzoneProps {
  file: File | null;
  onFileSelected: (file: File | null) => void;
  maxSizeBytes: number;
}

export default function FileDropzone({ file, onFileSelected, maxSizeBytes }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [hovering, setHovering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function accept(candidate: File) {
    if (candidate.type !== "application/pdf") {
      setError("Only PDF statements are accepted.");
      return;
    }
    if (candidate.size > maxSizeBytes) {
      setError(`File is too large. The limit is ${Math.round(maxSizeBytes / 1024 / 1024)}MB.`);
      return;
    }
    setError(null);
    onFileSelected(candidate);
  }

  function handleDrop(event: React.DragEvent) {
    event.preventDefault();
    setHovering(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) accept(dropped);
  }

  if (file) {
    return (
      <div className="flex items-center justify-between rounded-md border border-outline-variant bg-surface-container-low p-4">
        <span className="truncate font-mono text-sm text-on-surface">{file.name}</span>
        <button
          type="button"
          aria-label="Remove file"
          onClick={() => {
            setError(null);
            onFileSelected(null);
          }}
          className="flex h-11 w-11 items-center justify-center rounded text-on-surface-variant hover:text-on-surface"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setHovering(true);
        }}
        onDragLeave={() => setHovering(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center gap-3 rounded-md border border-dashed p-10 text-center transition-colors ${
          hovering ? "border-primary bg-primary-container/20" : "border-outline-variant bg-surface-container-low"
        }`}
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-md bg-surface-container-high">
          <Upload className="h-5 w-5 text-on-surface-variant" aria-hidden="true" />
        </span>
        <p className="font-semibold text-on-surface">Drop your statement here</p>
        <p className="text-sm text-on-surface-variant">PDF · up to 3 months of transactions</p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-2 min-h-11 rounded border border-outline-variant bg-surface px-5 py-2 font-semibold text-on-surface hover:bg-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          Browse files
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            if (chosen) accept(chosen);
          }}
        />
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
