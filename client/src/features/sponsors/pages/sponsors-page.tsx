import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  createSponsorBodySchema,
  type CreateSponsorBody,
  type CreateSponsorInput,
  type SponsorDto
} from "@repo/shared";
import { Award, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PaginationBar } from "@/components/domain/pagination-bar";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorAlert } from "@/components/feedback/error-alert";
import { TableRowSkeleton } from "@/components/feedback/loading-skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getApiErrorMessage } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth.store";
import {
  createSponsorRequest,
  deleteSponsorRequest,
  fetchSponsors,
  toggleSponsorStatusRequest,
  updateSponsorRequest
} from "../api/sponsors.api";

export function SponsorsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "admin";

  const [searchInput, setSearchInput] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "true" | "false">("all");
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSponsor, setEditingSponsor] = useState<SponsorDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SponsorDto | null>(null);

  const debouncedSearch = useDebouncedValue(searchInput.trim(), 300);

  const queryParams = {
    page,
    limit: 20,
    search: debouncedSearch || undefined,
    active: activeFilter
  };

  const sponsorsQuery = useQuery({
    queryKey: queryKeys.sponsors.list(queryParams),
    queryFn: () => fetchSponsors(queryParams),
    placeholderData: (prev) => prev
  });

  const form = useForm<CreateSponsorInput, unknown, CreateSponsorBody>({
    resolver: zodResolver(createSponsorBodySchema),
    defaultValues: {
      sponsorName: "",
      title: "",
      isActive: true
    }
  });

  const saveMutation = useMutation({
    mutationFn: (values: CreateSponsorBody) =>
      editingSponsor
        ? updateSponsorRequest(editingSponsor.sponsorId, values)
        : createSponsorRequest(values),
    onSuccess: () => {
      toast.success(
        editingSponsor ? "Sponsor updated successfully." : "Sponsor added successfully."
      );
      setDialogOpen(false);
      setEditingSponsor(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.sponsors.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to save sponsor."))
  });

  const toggleMutation = useMutation({
    mutationFn: ({ sponsorId, isActive }: { sponsorId: number; isActive: boolean }) =>
      toggleSponsorStatusRequest(sponsorId, isActive),
    onSuccess: (updated) => {
      toast.success(
        `${updated.sponsorName} marked as ${updated.isActive ? "Active" : "Inactive"}.`
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.sponsors.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const deleteMutation = useMutation({
    mutationFn: (sponsorId: number) => deleteSponsorRequest(sponsorId),
    onSuccess: () => {
      toast.success("Sponsor deleted permanently.");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.sponsors.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  function openCreateDialog(): void {
    setEditingSponsor(null);
    form.reset({ sponsorName: "", title: "", isActive: true });
    setDialogOpen(true);
  }

  function openEditDialog(sponsor: SponsorDto): void {
    setEditingSponsor(sponsor);
    form.reset({
      sponsorName: sponsor.sponsorName,
      title: sponsor.title ?? "",
      isActive: sponsor.isActive
    });
    setDialogOpen(true);
  }

  const items = sponsorsQuery.data?.data ?? [];
  const pagination = sponsorsQuery.data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Legislative Sponsors
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Maintain councilors, committees, and offices authoring local ordinances and resolutions.
          </p>
        </div>

        <Button type="button" onClick={openCreateDialog}>
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Add Sponsor</span>
        </Button>
      </div>

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Search sponsor name or title..."
                aria-label="Search sponsors"
                className="pl-9"
              />
            </div>

            <NativeSelect
              aria-label="Filter sponsors by status"
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value as "all" | "true" | "false");
                setPage(1);
              }}
              className="sm:w-44"
            >
              <option value="all">All Sponsors</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </NativeSelect>
          </div>

          {sponsorsQuery.isError ? (
            <ErrorAlert
              title="Unable to load sponsors"
              message={getApiErrorMessage(sponsorsQuery.error)}
              onRetry={() => void sponsorsQuery.refetch()}
            />
          ) : sponsorsQuery.isLoading ? (
            <TableRowSkeleton rows={6} columns={4} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Award}
              title="No sponsors found"
              description={
                debouncedSearch || activeFilter !== "all"
                  ? "No sponsors match your current filter."
                  : "Add legislative sponsors so staff can select them when encoding ordinances."
              }
              action={
                <Button type="button" variant="outline" onClick={openCreateDialog}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Sponsor</span>
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sponsor Name</TableHead>
                      <TableHead>Title / Committee</TableHead>
                      <TableHead className="w-36">Status</TableHead>
                      <TableHead className="w-36 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((sponsor) => (
                      <TableRow key={sponsor.sponsorId}>
                        <TableCell className="font-medium text-foreground">
                          {sponsor.sponsorName}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {sponsor.title ?? "—"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Switch
                              checked={sponsor.isActive}
                              disabled={toggleMutation.isPending}
                              aria-label={`Toggle active status for ${sponsor.sponsorName}`}
                              onCheckedChange={(checked) =>
                                toggleMutation.mutate({
                                  sponsorId: sponsor.sponsorId,
                                  isActive: checked
                                })
                              }
                            />
                            <Badge variant={sponsor.isActive ? "success" : "secondary"}>
                              {sponsor.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(sponsor)}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                              <span className="sr-only sm:not-sr-only">Edit</span>
                            </Button>
                            {isAdmin ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label={`Delete ${sponsor.sponsorName}`}
                                className="text-destructive-text hover:bg-destructive-subtle hover:text-destructive-text"
                                onClick={() => setDeleteTarget(sponsor)}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </Button>
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {pagination && pagination.totalPages > 1 ? (
                <PaginationBar
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  total={pagination.total}
                  limit={pagination.limit}
                  onPageChange={setPage}
                />
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingSponsor ? "Edit Sponsor" : "Add Sponsor"}</DialogTitle>
            <DialogDescription>
              Historical ordinances store sponsor names directly and are unaffected by status changes.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
            className="mt-4 space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="sponsor-name">Sponsor Name *</Label>
              <Input
                id="sponsor-name"
                placeholder="e.g., Hon. Maria Elena Santos"
                {...form.register("sponsorName")}
              />
              {form.formState.errors.sponsorName ? (
                <p className="text-xs text-destructive-text">
                  {form.formState.errors.sponsorName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sponsor-title">Title / Position</Label>
              <Input
                id="sponsor-title"
                placeholder="e.g., City Councilor — Chair, Committee on Health"
                {...form.register("title")}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <p className="text-sm font-medium text-foreground">Active Sponsor</p>
                <p className="text-xs text-muted-foreground">
                  Show in the sponsor selection list when encoding new ordinances.
                </p>
              </div>
              <Switch
                checked={form.watch("isActive") ?? true}
                onCheckedChange={(checked) => form.setValue("isActive", checked)}
                aria-label="Sponsor active status"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={saveMutation.isPending}
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                isLoading={saveMutation.isPending}
                loadingText="Saving..."
              >
                {editingSponsor ? "Save Changes" : "Add Sponsor"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete sponsor permanently?"
        description={`"${deleteTarget?.sponsorName ?? "This sponsor"}" will be removed from the sponsor directory. Existing ordinances referencing this name will retain their sponsor text.`}
        confirmLabel="Delete Permanently"
        pendingLabel="Deleting..."
        tone="destructive"
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.sponsorId);
        }}
      />
    </div>
  );
}
