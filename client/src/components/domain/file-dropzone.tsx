import { useId, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { AlertCircle, FileCheck2, Trash2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatFileSize, getFileExtension } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface FileDropzoneProps {
  id?: string;
  label?: string;
  helperText: string;
  acceptedExtensions: readonly string[];
  maxBytes: number;
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
  disabled?: boolean;
  externalError?: string | null;
  className?: string;
}

export function FileDropzone({
  id,
  label = "Choose file",
  helperText,
  acceptedExtensions,
  maxBytes,
  selectedFile,
  onFileSelect,
  disabled = false,
  externalError = null,
  className
}: FileDropzoneProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const acceptAttr = acceptedExtensions.join(",");
  const activeError = validationError ?? externalError;

  function validateAndEmit(file: File | null): void {
    if (!file) {
      setValidationError(null);
      onFileSelect(null);
      return;
    }

    const ext = getFileExtension(file.name);
    const normalizedAllowed = acceptedExtensions.map((item) => item.toLowerCase());
    if (!ext || !normalizedAllowed.includes(ext)) {
      setValidationError(
        `Unsupported file format. Allowed formats: ${acceptedExtensions.join(", ")}.`
      );
      onFileSelect(null);
      return;
    }

    if (file.size > maxBytes) {
      setValidationError(
        `File exceeds the ${formatFileSize(maxBytes)} size limit (${formatFileSize(file.size)} selected).`
      );
      onFileSelect(null);
      return;
    }

    setValidationError(null);
    onFileSelect(file);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0] ?? null;
    validateAndEmit(file);
    event.target.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) {
      return;
    }
    const file = event.dataTransfer.files?.[0] ?? null;
    validateAndEmit(file);
  }

  function handleClear(): void {
    setValidationError(null);
    onFileSelect(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={acceptAttr}
        disabled={disabled}
        onChange={handleInputChange}
        aria-invalid={activeError ? "true" : undefined}
        aria-describedby={activeError ? errorId : undefined}
        className="sr-only"
      />

      {selectedFile ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-primary-subtle-border bg-primary-subtle/50 p-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-primary-subtle-border bg-card text-primary">
              <FileCheck2 className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-mono text-xs font-medium text-foreground">
                {selectedFile.name}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={handleClear}
            aria-label="Remove selected file"
            className="shrink-0 text-destructive-text hover:bg-destructive-subtle hover:text-destructive-text"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Remove</span>
          </Button>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-5 text-center transition-colors duration-150",
            activeError
              ? "border-destructive bg-destructive-subtle/40"
              : isDragging
                ? "border-primary bg-primary-subtle"
                : "border-input bg-background/60",
            disabled ? "opacity-60 cursor-not-allowed" : ""
          )}
        >
          <span
            className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-md border border-border bg-card text-primary"
            aria-hidden="true"
          >
            <UploadCloud className="h-5 w-5" strokeWidth={1.75} />
          </span>

          <p className="text-sm font-medium text-foreground">
            Drag and drop a file here, or select from your device
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{helperText}</p>

          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="mt-3.5 min-h-[44px] sm:min-h-[38px]"
          >
            {label}
          </Button>
        </div>
      )}

      {activeError ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1.5 text-xs font-medium text-destructive-text"
        >
          <AlertCircle
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{activeError}</span>
        </p>
      ) : null}
    </div>
  );
}
