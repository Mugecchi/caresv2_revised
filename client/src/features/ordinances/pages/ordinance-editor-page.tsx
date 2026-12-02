import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import {
  ALLOWED_ORDINANCE_EXTENSIONS,
  ALLOWED_REPORT_EXTENSIONS,
  COMMON_DOCUMENT_TYPES,
  COMMON_ORDINANCE_STATUSES,
  UPLOAD_LIMITS,
  createOrdinanceBodySchema,
  formatDocumentNumber,
  getDocumentNumberPrefix,
  isMemoDocumentType,
  stripKnownOrderPrefix,
  type CreateOrdinanceBody,
  type CreateOrdinanceInput,
  type DocumentationReportDto,
  type OcrExtractResponse
} from "@repo/shared";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Loader2,
  Paperclip,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  ScanText,
  Trash2
} from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/domain/file-dropzone";
import {
  InlineDocumentViewer,
  type InlineDocumentTab
} from "@/components/domain/inline-document-viewer";
import { StatusBadge } from "@/components/domain/status-badge";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorAlert } from "@/components/feedback/error-alert";
import { FormPageSkeleton } from "@/components/feedback/loading-skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { fetchSponsors } from "@/features/sponsors/api/sponsors.api";
import { getApiErrorMessage, isApiClientError } from "@/lib/api-client";
import {
  buildBackofficeOrdinanceFileUrl,
  buildBackofficeReportFileUrl,
  formatNumber,
  getFileExtension,
  isInlinePreviewableFile
} from "@/lib/formatters";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import {
  createOrdinanceRequest,
  deleteDocumentationReportRequest,
  extractOrdinanceOcrRequest,
  fetchBackofficeOrdinanceDetail,
  restoreOrdinanceRequest,
  softDeleteOrdinanceRequest,
  updateDocumentationReportRequest,
  updateOrdinanceRequest,
  uploadDocumentationReportRequest
} from "../api/ordinances.api";

const OCR_SCANNER_EXTENSIONS = new Set([".pdf", ".png", ".jpg", ".jpeg", ".webp"]);

export function OrdinanceEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const viewerRef = useRef<HTMLDivElement | null>(null);

  const ordinanceId = id ? Number(id) : null;
  const isEditMode = ordinanceId !== null && Number.isInteger(ordinanceId) && ordinanceId > 0;

  const [primaryFile, setPrimaryFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [removeExistingFile, setRemoveExistingFile] = useState(false);
  const [confirmTrashOpen, setConfirmTrashOpen] = useState(false);

  // OCR autofill state
  const [autoScanOnSelect, setAutoScanOnSelect] = useState(!isEditMode);
  const [ocrResult, setOcrResult] = useState<OcrExtractResponse | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [showRawOcr, setShowRawOcr] = useState(false);

  // Documentation Report dialog state
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<DocumentationReportDto | null>(null);
  const [reportLabel, setReportLabel] = useState("");
  const [reportFile, setReportFile] = useState<File | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [deleteReportTarget, setDeleteReportTarget] = useState<DocumentationReportDto | null>(null);

  useEffect(() => {
    if (!primaryFile || !isInlinePreviewableFile(primaryFile.name)) {
      setLocalPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(primaryFile);
    setLocalPreviewUrl(objectUrl);
    setSelectedDocId("local-primary");
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [primaryFile]);

  const detailQuery = useQuery({
    queryKey: queryKeys.ordinances.detail(ordinanceId ?? 0),
    queryFn: () => fetchBackofficeOrdinanceDetail(ordinanceId as number),
    enabled: isEditMode
  });

  const activeSponsorsQuery = useQuery({
    queryKey: queryKeys.sponsors.activeOptions(),
    queryFn: () => fetchSponsors({ page: 1, limit: 100, active: "true" })
  });

  const form = useForm<CreateOrdinanceInput, unknown, CreateOrdinanceBody>({
    resolver: zodResolver(createOrdinanceBodySchema),
    defaultValues: {
      title: "",
      number: "",
      documentType: "Ordinance",
      status: "Approved",
      dateIssued: "",
      dateEffectivity: "",
      sponsor: "",
      relatedOrdinances: "",
      details: ""
    }
  });

  useEffect(() => {
    if (detailQuery.data) {
      form.reset({
        title: detailQuery.data.title ?? "",
        number: detailQuery.data.number ?? "",
        documentType: detailQuery.data.documentType ?? "Ordinance",
        status: detailQuery.data.status ?? "Approved",
        dateIssued: detailQuery.data.dateIssued ?? "",
        dateEffectivity: detailQuery.data.dateEffectivity ?? "",
        sponsor: detailQuery.data.sponsor ?? "",
        relatedOrdinances: detailQuery.data.relatedOrdinances ?? "",
        details: detailQuery.data.details ?? ""
      });
      setRemoveExistingFile(false);
      setPrimaryFile(null);
      setOcrResult(null);
      setOcrError(null);
    }
  }, [detailQuery.data, form]);

  function applyOcrFieldsToForm(result: OcrExtractResponse, overwriteExisting: boolean): number {
    const fieldMap: Array<[keyof CreateOrdinanceInput, string | null]> = [
      ["number", result.fields.number],
      ["documentType", result.fields.documentType],
      ["title", result.fields.title],
      ["status", result.fields.status],
      ["dateIssued", result.fields.dateIssued],
      ["dateEffectivity", result.fields.dateEffectivity],
      ["sponsor", result.fields.sponsor],
      ["relatedOrdinances", result.fields.relatedOrdinances],
      ["details", result.fields.details]
    ];

    let applied = 0;
    for (const [fieldName, extracted] of fieldMap) {
      if (!extracted || extracted.trim().length === 0) continue;
      const currentVal = form.getValues(fieldName);
      const isDefaultSelect =
        !isEditMode &&
        ((fieldName === "documentType" && currentVal === "Ordinance") ||
          (fieldName === "status" && currentVal === "Approved"));
      const isEmpty =
        currentVal === undefined ||
        currentVal === null ||
        String(currentVal).trim().length === 0 ||
        isDefaultSelect;

      if (overwriteExisting || isEmpty) {
        form.setValue(fieldName, extracted, { shouldDirty: true, shouldValidate: true });
        applied += 1;
      }
    }
    return applied;
  }

  const ocrMutation = useMutation({
    mutationFn: (file: File) => extractOrdinanceOcrRequest(file),
    onMutate: () => {
      setOcrError(null);
    },
    onSuccess: (result) => {
      setOcrResult(result);
      const applied = applyOcrFieldsToForm(result, !isEditMode);
      toast.success(
        applied > 0
          ? `OCR autofilled ${applied} field${applied === 1 ? "" : "s"} from your document.`
          : "OCR scan finished. Review raw extracted text below."
      );
    },
    onError: (err) => {
      const msg = getApiErrorMessage(err, "Unable to scan document with OCR.");
      setOcrError(msg);
      toast.error(msg);
    }
  });

  function handlePrimaryFileSelect(file: File | null): void {
    setPrimaryFile(file);
    setOcrError(null);
    if (!file) {
      setOcrResult(null);
      return;
    }

    setRemoveExistingFile(false);
    const ext = getFileExtension(file.name);
    if (autoScanOnSelect && OCR_SCANNER_EXTENSIONS.has(ext)) {
      ocrMutation.mutate(file);
    }
  }

  const saveMutation = useMutation({
    mutationFn: async (values: CreateOrdinanceBody) => {
      const normalizedValues: CreateOrdinanceBody = {
        ...values,
        number: formatDocumentNumber(values.documentType, values.number) || values.number
      };
      if (isEditMode && ordinanceId) {
        return updateOrdinanceRequest(
          ordinanceId,
          {
            ...normalizedValues,
            removeFile: removeExistingFile && !primaryFile ? true : undefined
          },
          primaryFile
        );
      }
      return createOrdinanceRequest(normalizedValues, primaryFile);
    },
    onSuccess: (saved) => {
      toast.success(
        isEditMode ? "Record updated successfully." : "Record created successfully."
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.ordinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.publicOrdinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
      setPrimaryFile(null);
      setRemoveExistingFile(false);
      setOcrResult(null);
      if (!isEditMode) {
        navigate(`/admin/ordinances/${saved.id}`, { replace: true });
      }
    },
    onError: (err) => {
      if (isApiClientError(err) && err.errors?.number?.[0]) {
        form.setError("number", { type: "server", message: err.errors.number[0] });
      }
      toast.error(getApiErrorMessage(err, "Failed to save record."));
    }
  });

  const trashMutation = useMutation({
    mutationFn: () => softDeleteOrdinanceRequest(ordinanceId as number),
    onSuccess: () => {
      toast.success("Record moved to Trash.");
      setConfirmTrashOpen(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.ordinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.publicOrdinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const restoreMutation = useMutation({
    mutationFn: () => restoreOrdinanceRequest(ordinanceId as number),
    onSuccess: () => {
      toast.success("Record restored to active directory.");
      void queryClient.invalidateQueries({ queryKey: queryKeys.ordinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.publicOrdinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const saveReportMutation = useMutation({
    mutationFn: async () => {
      const trimmedLabel = reportLabel.trim();
      if (!trimmedLabel) {
        throw new Error("Document description is required.");
      }
      if (editingReport) {
        return updateDocumentationReportRequest(editingReport.id, trimmedLabel, reportFile);
      }
      if (!reportFile) {
        throw new Error("Please select a file to upload.");
      }
      return uploadDocumentationReportRequest(ordinanceId as number, trimmedLabel, reportFile);
    },
    onSuccess: () => {
      toast.success(
        editingReport
          ? "Documentation report updated."
          : "Documentation report uploaded."
      );
      setReportDialogOpen(false);
      setEditingReport(null);
      setReportLabel("");
      setReportFile(null);
      setReportError(null);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.ordinances.detail(ordinanceId as number)
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.ordinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
    onError: (err) => {
      setReportError(getApiErrorMessage(err, "Failed to save documentation report."));
    }
  });

  const deleteReportMutation = useMutation({
    mutationFn: (reportId: number) => deleteDocumentationReportRequest(reportId),
    onSuccess: () => {
      toast.success("Documentation report deleted.");
      setDeleteReportTarget(null);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.ordinances.detail(ordinanceId as number)
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.ordinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  if (isEditMode && detailQuery.isLoading) {
    return <FormPageSkeleton />;
  }

  if (isEditMode && detailQuery.isError) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/ordinances"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Records</span>
        </Link>
        <ErrorAlert
          title="Unable to load record"
          message={getApiErrorMessage(detailQuery.error)}
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const record = detailQuery.data;
  const activeSponsors = activeSponsorsQuery.data?.data ?? [];
  const watchedDocumentType = form.watch("documentType") ?? "";
  const watchedStatus = form.watch("status") ?? "";
  const documentTypeOptions: readonly string[] =
    watchedDocumentType &&
    !(COMMON_DOCUMENT_TYPES as readonly string[]).includes(watchedDocumentType)
      ? [...COMMON_DOCUMENT_TYPES, watchedDocumentType]
      : COMMON_DOCUMENT_TYPES;
  const statusOptions: readonly string[] =
    watchedStatus &&
    !(COMMON_ORDINANCE_STATUSES as readonly string[]).includes(watchedStatus)
      ? [...COMMON_ORDINANCE_STATUSES, watchedStatus]
      : COMMON_ORDINANCE_STATUSES;

  const activeDocNumberPrefix = getDocumentNumberPrefix(watchedDocumentType);
  const isMemoSelected = isMemoDocumentType(watchedDocumentType);
  const documentNumberPlaceholder = activeDocNumberPrefix
    ? `e.g., ${activeDocNumberPrefix}2026-001`
    : isMemoSelected
      ? "e.g., 2026"
      : "e.g., 2026-001";
  const documentNumberHint = activeDocNumberPrefix
    ? `Formatted as "${activeDocNumberPrefix}YYYY-NNN". Must be unique for ${watchedDocumentType}.`
    : isMemoSelected
      ? "May be just the year (e.g., 2026). Duplicate numbers are allowed for Memos."
      : `Must be unique within ${watchedDocumentType || "this document type"}.`;

  function handleDocumentTypeChange(nextDocType: string): void {
    form.setValue("documentType", nextDocType, {
      shouldDirty: true,
      shouldValidate: true
    });

    const currentNumber = (form.getValues("number") ?? "").trim();
    if (!currentNumber) {
      form.clearErrors("number");
      return;
    }

    const hadOrderPrefix = Boolean(getDocumentNumberPrefix(watchedDocumentType));
    const nextPrefix = getDocumentNumberPrefix(nextDocType);

    if (nextPrefix) {
      const formatted = formatDocumentNumber(nextDocType, currentNumber);
      if (formatted) {
        form.setValue("number", formatted, { shouldDirty: true, shouldValidate: true });
      }
    } else if (hadOrderPrefix) {
      const stripped = stripKnownOrderPrefix(currentNumber);
      form.setValue("number", stripped, { shouldDirty: true, shouldValidate: true });
    } else {
      form.clearErrors("number");
    }
  }

  const numberRegistration = form.register("number");
  const primaryFileSupportsOcr = Boolean(
    primaryFile && OCR_SCANNER_EXTENSIONS.has(getFileExtension(primaryFile.name))
  );

  // Build inline viewer tabs: newly selected local file, stored primary file, and attached reports
  const viewerTabs: InlineDocumentTab[] = [];
  if (primaryFile && localPreviewUrl) {
    viewerTabs.push({
      id: "local-primary",
      label: "New Upload (Unsaved)",
      fileName: primaryFile.name,
      previewUrl: localPreviewUrl,
      downloadUrl: null,
      isPrimary: true
    });
  } else if (record?.hasFile && record.fileName && !removeExistingFile) {
    viewerTabs.push({
      id: "stored-primary",
      label: "Primary Document",
      fileName: record.fileName,
      previewUrl: buildBackofficeOrdinanceFileUrl(record.id, true),
      downloadUrl: buildBackofficeOrdinanceFileUrl(record.id, false),
      isPrimary: true
    });
  }

  if (record) {
    for (const report of record.documentationReports) {
      if (!report.hasFile || !report.fileName) continue;
      viewerTabs.push({
        id: `report-${report.id}`,
        label: report.relatedDocuments ?? `Report #${report.id}`,
        fileName: report.fileName,
        previewUrl: buildBackofficeReportFileUrl(report.id, true),
        downloadUrl: buildBackofficeReportFileUrl(report.id, false),
        isPrimary: false
      });
    }
  }

  const activeViewerTab =
    viewerTabs.find((tab) => tab.id === selectedDocId) ?? viewerTabs[0] ?? null;

  function openNewReportDialog(): void {
    setEditingReport(null);
    setReportLabel("");
    setReportFile(null);
    setReportError(null);
    setReportDialogOpen(true);
  }

  function openEditReportDialog(report: DocumentationReportDto): void {
    setEditingReport(report);
    setReportLabel(report.relatedDocuments ?? "");
    setReportFile(null);
    setReportError(null);
    setReportDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            to="/admin/ordinances"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Records</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {isEditMode
                ? `Edit ${record?.number ?? `Record #${ordinanceId}`}`
                : "Create Record"}
            </h1>
            {record ? <StatusBadge status={record.status} /> : null}
            {record?.isDeleted ? (
              <span className="rounded-full bg-destructive-subtle px-2.5 py-0.5 text-xs font-medium text-destructive-text">
                In Trash
              </span>
            ) : null}
          </div>
          {record ? (
            <p className="text-xs text-muted-foreground tabular-nums">
              Record ID #{record.id} · {formatNumber(record.downloadCount)} public downloads
            </p>
          ) : null}
        </div>

        {isEditMode && record ? (
          <div className="flex flex-wrap items-center gap-2">
            {record.isDeleted ? (
              <Button
                type="button"
                variant="outline"
                isLoading={restoreMutation.isPending}
                onClick={() => restoreMutation.mutate()}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restore Record</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="text-destructive-text hover:bg-destructive-subtle hover:text-destructive-text"
                onClick={() => setConfirmTrashOpen(true)}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Move to Trash</span>
              </Button>
            )}
          </div>
        ) : null}
      </div>

      <form
        onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
        className="grid grid-cols-1 gap-6 xl:grid-cols-3"
      >
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Legislative Metadata</CardTitle>
              <CardDescription>
                Drop a scanned PDF on the right to autofill fields with OCR and inspect the document inline below.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ord-number">Document Number *</Label>
                  <Input
                    id="ord-number"
                    placeholder={documentNumberPlaceholder}
                    aria-invalid={Boolean(form.formState.errors.number)}
                    className="font-mono"
                    {...numberRegistration}
                    onBlur={(event) => {
                      numberRegistration.onBlur(event);
                      const raw = event.target.value.trim();
                      if (!raw) return;
                      const formatted = formatDocumentNumber(watchedDocumentType, raw);
                      if (formatted && formatted !== event.target.value) {
                        form.setValue("number", formatted, {
                          shouldDirty: true,
                          shouldValidate: true
                        });
                      }
                    }}
                  />
                  {form.formState.errors.number ? (
                    <p className="text-xs text-destructive-text">
                      {form.formState.errors.number.message}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">{documentNumberHint}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ord-type">Document Type *</Label>
                  <NativeSelect
                    id="ord-type"
                    value={watchedDocumentType}
                    aria-invalid={Boolean(form.formState.errors.documentType)}
                    onChange={(event) => handleDocumentTypeChange(event.target.value)}
                  >
                    {documentTypeOptions.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </NativeSelect>
                  {form.formState.errors.documentType ? (
                    <p className="text-xs text-destructive-text">
                      {form.formState.errors.documentType.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ord-title">Title / Subject *</Label>
                <Textarea
                  id="ord-title"
                  rows={3}
                  placeholder="Full official title or subject of the document"
                  {...form.register("title")}
                />
                {form.formState.errors.title ? (
                  <p className="text-xs text-destructive-text">
                    {form.formState.errors.title.message}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ord-status">Status *</Label>
                  <NativeSelect
                    id="ord-status"
                    value={watchedStatus}
                    aria-invalid={Boolean(form.formState.errors.status)}
                    onChange={(event) =>
                      form.setValue("status", event.target.value, {
                        shouldDirty: true,
                        shouldValidate: true
                      })
                    }
                  >
                    {statusOptions.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </NativeSelect>
                  {form.formState.errors.status ? (
                    <p className="text-xs text-destructive-text">
                      {form.formState.errors.status.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ord-issued">Date Issued</Label>
                  <Input
                    id="ord-issued"
                    placeholder="YYYY-MM-DD or legacy text date"
                    {...form.register("dateIssued")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ord-effectivity">Date of Effectivity</Label>
                  <Input
                    id="ord-effectivity"
                    placeholder="YYYY-MM-DD or effectivity clause"
                    {...form.register("dateEffectivity")}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ord-sponsor">Sponsor / Author</Label>
                  <Input
                    id="ord-sponsor"
                    list="cares-active-sponsors"
                    placeholder="Select an active sponsor or enter name"
                    {...form.register("sponsor")}
                  />
                  <datalist id="cares-active-sponsors">
                    {activeSponsors.map((sp) => (
                      <option key={sp.sponsorId} value={sp.sponsorName}>
                        {sp.title ? `${sp.sponsorName} (${sp.title})` : sp.sponsorName}
                      </option>
                    ))}
                  </datalist>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ord-related">Related Records / References</Label>
                  <Input
                    id="ord-related"
                    placeholder="Comma-separated numbers, e.g., RA 9262, Ord. No. 2022-005"
                    {...form.register("relatedOrdinances")}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ord-details">Full Details / Summary</Label>
                <Textarea
                  id="ord-details"
                  rows={7}
                  placeholder="Legislative summary, key provisions, and implementation notes..."
                  {...form.register("details")}
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                <Link
                  to="/admin/ordinances"
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  Cancel
                </Link>
                <Button
                  type="submit"
                  isLoading={saveMutation.isPending}
                  loadingText="Saving..."
                >
                  <Save className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>{isEditMode ? "Save Changes" : "Create Record"}</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {activeViewerTab ? (
            <div ref={viewerRef} className="scroll-mt-24">
              <InlineDocumentViewer
                title={
                  activeViewerTab.isPrimary
                    ? record?.number ?? activeViewerTab.label
                    : activeViewerTab.label
                }
                fileName={activeViewerTab.fileName}
                previewUrl={activeViewerTab.previewUrl}
                downloadUrl={activeViewerTab.downloadUrl}
                tabs={viewerTabs}
                activeTabId={activeViewerTab.id}
                onTabSelect={setSelectedDocId}
                heightClassName="h-[68vh] min-h-[500px] max-h-[820px]"
              />
            </div>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Primary File & OCR Autofill</CardTitle>
                <Badge
                  variant="outline"
                  className="border-primary-subtle-border bg-primary-subtle text-sidebar-accent-foreground"
                >
                  <ScanText className="mr-1 h-3 w-3" aria-hidden="true" />
                  OCR Ready
                </Badge>
              </div>
              <CardDescription>
                Attach the signed PDF/DOC/DOCX (up to 25 MB). PDFs render inline on the page and autofill fields via local OCR.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-secondary/40 px-3 py-2.5">
                <div className="min-w-0">
                  <Label
                    htmlFor="ocr-auto-toggle"
                    className="cursor-pointer text-xs font-medium text-foreground"
                  >
                    Auto-scan PDF on select
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Automatically extract metadata when dropping a PDF
                  </p>
                </div>
                <Switch
                  id="ocr-auto-toggle"
                  checked={autoScanOnSelect}
                  onCheckedChange={setAutoScanOnSelect}
                />
              </div>

              {record?.hasFile && record.fileName && !removeExistingFile ? (
                <div className="rounded-lg border border-border bg-secondary/40 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <FileText
                      className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-xs font-medium text-foreground">
                        {record.fileName}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Currently attached primary document
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <a
                      href={buildBackofficeOrdinanceFileUrl(record.id, false)}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download</span>
                    </a>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive-text hover:bg-destructive-subtle"
                      onClick={() => setRemoveExistingFile(true)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </Button>
                  </div>
                </div>
              ) : removeExistingFile ? (
                <div className="flex items-center justify-between rounded-lg border border-warning/40 bg-warning-subtle/40 px-3 py-2 text-xs text-foreground">
                  <span>Existing file will be removed when saved.</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setRemoveExistingFile(false)}
                  >
                    Undo
                  </Button>
                </div>
              ) : null}

              <FileDropzone
                label={record?.hasFile ? "Replace Document" : "Select Document"}
                helperText="PDF (OCR + live inline preview), DOC, or DOCX · Max 25 MB"
                acceptedExtensions={ALLOWED_ORDINANCE_EXTENSIONS}
                maxBytes={UPLOAD_LIMITS.ORDINANCE_MAX_BYTES}
                selectedFile={primaryFile}
                onFileSelect={handlePrimaryFileSelect}
                disabled={saveMutation.isPending || ocrMutation.isPending}
              />

              {primaryFileSupportsOcr && primaryFile ? (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-primary-subtle-border bg-primary-subtle text-sidebar-accent-foreground hover:bg-primary hover:text-primary-foreground"
                  disabled={ocrMutation.isPending || saveMutation.isPending}
                  onClick={() => ocrMutation.mutate(primaryFile)}
                >
                  {ocrMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Scanning Document with OCR...</span>
                    </>
                  ) : (
                    <>
                      <ScanText className="h-4 w-4" aria-hidden="true" />
                      <span>Scan & Autofill Fields (OCR)</span>
                    </>
                  )}
                </Button>
              ) : null}

              {ocrMutation.isPending ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-lg border border-primary-subtle-border bg-primary-subtle/60 p-3 text-xs text-foreground"
                >
                  <Loader2
                    className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium">Reading document pages...</p>
                    <p className="mt-0.5 text-muted-foreground">
                      Extracting document type, number, title, sponsor, dates, and body text.
                    </p>
                  </div>
                </div>
              ) : null}

              {ocrError ? (
                <ErrorAlert title="OCR scan failed" message={ocrError} />
              ) : null}

              {ocrResult && !ocrMutation.isPending ? (
                <div className="space-y-2.5 rounded-lg border border-success-border bg-success-subtle/50 p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-semibold text-success-text">
                          Extracted {ocrResult.extractedFieldCount} field
                          {ocrResult.extractedFieldCount === 1 ? "" : "s"}
                        </p>
                        <p className="text-muted-foreground">
                          {ocrResult.method === "pdf-text"
                            ? "Embedded PDF text"
                            : "Tesseract OCR"}{" "}
                          · {ocrResult.pagesProcessed}/{ocrResult.totalPages} page
                          {ocrResult.totalPages === 1 ? "" : "s"} scanned
                        </p>
                      </div>
                    </div>

                    {isEditMode ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => {
                          const count = applyOcrFieldsToForm(ocrResult, true);
                          toast.success(`Overwrote ${count} field(s) with OCR results.`);
                        }}
                      >
                        Overwrite All
                      </Button>
                    ) : null}
                  </div>

                  {ocrResult.warnings.length > 0 ? (
                    <div className="space-y-1 rounded-md border border-warning-border bg-warning-subtle/70 p-2 text-[11px] text-warning-text">
                      {ocrResult.warnings.map((warning) => (
                        <p key={warning} className="flex items-start gap-1.5">
                          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{warning}</span>
                        </p>
                      ))}
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => setShowRawOcr((prev) => !prev)}
                    className="inline-flex items-center gap-1 font-medium text-foreground hover:text-primary cursor-pointer"
                  >
                    {showRawOcr ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{showRawOcr ? "Hide raw OCR text" : "Inspect raw OCR text"}</span>
                  </button>

                  {showRawOcr ? (
                    <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-card p-2.5 font-mono text-[11px] leading-relaxed text-foreground">
                      {ocrResult.rawText || "(No text extracted)"}
                    </pre>
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
              <div>
                <CardTitle>Documentation Reports</CardTitle>
                <CardDescription>
                  Click a report to view it inline in the document viewer.
                </CardDescription>
              </div>
              {isEditMode ? (
                <Button type="button" size="sm" variant="outline" onClick={openNewReportDialog}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add</span>
                </Button>
              ) : null}
            </CardHeader>
            <CardContent>
              {!isEditMode ? (
                <p className="text-xs text-muted-foreground">
                  Save this record first to upload supporting documentation reports.
                </p>
              ) : (record?.documentationReports.length ?? 0) === 0 ? (
                <EmptyState
                  icon={Paperclip}
                  title="No supporting reports"
                  description="Attach committee reports, hearing minutes, or implementing guidelines."
                  action={
                    <Button type="button" size="sm" variant="outline" onClick={openNewReportDialog}>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Upload Report</span>
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {record?.documentationReports.map((report) => {
                    const tabId = `report-${report.id}`;
                    const isViewing = activeViewerTab?.id === tabId;
                    const canInline = Boolean(
                      report.hasFile && report.fileName && isInlinePreviewableFile(report.fileName)
                    );
                    return (
                      <li
                        key={report.id}
                        className={cn(
                          "space-y-2 p-3 transition-colors",
                          isViewing ? "bg-primary-subtle/50" : ""
                        )}
                      >
                        <button
                          type="button"
                          disabled={!canInline}
                          onClick={() => {
                            setSelectedDocId(tabId);
                            viewerRef.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "start"
                            });
                          }}
                          className={cn(
                            "block w-full min-w-0 text-left",
                            canInline ? "cursor-pointer hover:text-primary" : "cursor-default"
                          )}
                        >
                          <p className="text-sm font-medium text-foreground">
                            {report.relatedDocuments ?? `Report #${report.id}`}
                            {isViewing ? (
                              <span className="ml-2 rounded bg-primary-subtle px-1.5 py-0.5 text-[11px] font-semibold text-sidebar-accent-foreground">
                                Viewing
                              </span>
                            ) : null}
                          </p>
                          {report.fileName ? (
                            <p className="truncate font-mono text-xs text-muted-foreground">
                              {report.fileName}
                            </p>
                          ) : null}
                        </button>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {report.hasFile ? (
                            <a
                              href={buildBackofficeReportFileUrl(report.id, false)}
                              className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Download</span>
                            </a>
                          ) : null}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditReportDialog(report)}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-destructive-text hover:bg-destructive-subtle"
                            onClick={() => setDeleteReportTarget(report)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </form>

      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingReport ? "Edit Documentation Report" : "Upload Documentation Report"}
            </DialogTitle>
            <DialogDescription>
              Provide a clear label and attach the supporting file (PDF, Office docs, or images up to 25 MB).
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="report-label">Document Description *</Label>
              <Input
                id="report-label"
                value={reportLabel}
                onChange={(e) => setReportLabel(e.target.value)}
                placeholder="e.g., Public Hearing Minutes — March 2026"
              />
            </div>

            <FileDropzone
              label={editingReport ? "Replace File (Optional)" : "Select Report File"}
              helperText="PDF, DOC, DOCX, XLS, XLSX, PNG, JPG · Max 25 MB"
              acceptedExtensions={ALLOWED_REPORT_EXTENSIONS}
              maxBytes={UPLOAD_LIMITS.REPORT_MAX_BYTES}
              selectedFile={reportFile}
              onFileSelect={setReportFile}
              disabled={saveReportMutation.isPending}
              externalError={reportError}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saveReportMutation.isPending}
              onClick={() => setReportDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              isLoading={saveReportMutation.isPending}
              loadingText="Uploading..."
              onClick={() => saveReportMutation.mutate()}
            >
              {editingReport ? "Save Report" : "Upload Report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmTrashOpen}
        onOpenChange={setConfirmTrashOpen}
        title="Move record to Trash?"
        description="This record will be hidden from the public portal immediately and can be restored from the Trash tab."
        confirmLabel="Move to Trash"
        pendingLabel="Moving..."
        tone="destructive"
        isPending={trashMutation.isPending}
        onConfirm={() => trashMutation.mutate()}
      />

      <ConfirmDialog
        open={Boolean(deleteReportTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteReportTarget(null);
        }}
        title="Delete documentation report?"
        description={`"${deleteReportTarget?.relatedDocuments ?? "This attachment"}" will be permanently removed from this record.`}
        confirmLabel="Delete Report"
        pendingLabel="Deleting..."
        tone="destructive"
        isPending={deleteReportMutation.isPending}
        onConfirm={() => {
          if (deleteReportTarget) deleteReportMutation.mutate(deleteReportTarget.id);
        }}
      />
    </div>
  );
}
