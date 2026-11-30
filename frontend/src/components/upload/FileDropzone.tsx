"use client";

// PDF drag-and-drop with click-to-browse, single file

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
      <div className="flex items-center justify-between rounded-xl bg-white py-2 pl-4 pr-2 ring-1 ring-inset ring-[#9AA8A1]">
        <span className="truncate text-sm font-semibold text-forest-900">{file.name}</span>
        <button
          type="button"
          aria-label="Remove file"
          onClick={() => {
            setError(null);
            onFileSelected(null);
          }}
          className="flex h-11 w-11 items-center justify-center rounded-[10px] text-forest-muted hover:text-forest-900"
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
        className={`flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-8 text-center transition-colors ${
          hovering ? "border-forest-700 bg-forest-tint" : "border-[#9AA8A1] bg-white"
        }`}
      >
        <span className="mb-1 flex h-11 w-11 items-center justify-center rounded-[10px] bg-forest-tint">
          <Upload className="h-5 w-5 text-forest-700" aria-hidden="true" />
        </span>
        <p className="font-semibold text-forest-900">Drop your statement here</p>
        <p className="text-sm text-forest-muted">PDF · up to 3 months of transactions</p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-2 inline-flex min-h-11 items-center rounded-[10px] px-5 text-[15px] font-semibold text-forest-900 ring-1 ring-inset ring-[#9AA8A1] transition hover:ring-forest-900 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-forest-700"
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
