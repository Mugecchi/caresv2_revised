import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  ALLOWED_AVATAR_EXTENSIONS,
  UPLOAD_LIMITS,
  adminResetPasswordBodySchema,
  createUserBodySchema,
  updateUserBodySchema,
  type AdminResetPasswordBody,
  type CreateUserBody,
  type CreateUserInput,
  type UpdateUserBody,
  type UpdateUserInput,
  type UserDto
} from "@repo/shared";
import { KeyRound, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/domain/file-dropzone";
import { PaginationBar } from "@/components/domain/pagination-bar";
import { RoleBadge } from "@/components/domain/role-badge";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorAlert } from "@/components/feedback/error-alert";
import { TableRowSkeleton } from "@/components/feedback/loading-skeletons";
import { UserAvatar } from "@/components/ui/avatar";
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
import { buildAvatarUrl, formatFullName, getInitials } from "@/lib/formatters";
import { queryKeys } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth.store";
import {
  createUserRequest,
  deleteUserRequest,
  fetchUsers,
  resetUserPasswordRequest,
  updateUserRequest
} from "../api/users.api";

export function UsersPage() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);

  const [searchInput, setSearchInput] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "staff">("all");
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserDto | null>(null);
  const [resetTarget, setResetTarget] = useState<UserDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserDto | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const debouncedSearch = useDebouncedValue(searchInput.trim(), 300);

  const queryParams = {
    page,
    limit: 20,
    search: debouncedSearch || undefined,
    role: roleFilter
  };

  const usersQuery = useQuery({
    queryKey: queryKeys.users.list(queryParams),
    queryFn: () => fetchUsers(queryParams),
    placeholderData: (prev) => prev
  });

  const createForm = useForm<CreateUserInput, unknown, CreateUserBody>({
    resolver: zodResolver(createUserBodySchema),
    defaultValues: {
      username: "",
      password: "",
      role: "staff",
      firstName: "",
      middleName: "",
      lastName: "",
      office: "",
      email: ""
    }
  });

  const editForm = useForm<UpdateUserInput, unknown, UpdateUserBody>({
    resolver: zodResolver(updateUserBodySchema),
    defaultValues: {
      username: "",
      role: "staff",
      firstName: "",
      middleName: "",
      lastName: "",
      office: "",
      email: ""
    }
  });

  const resetForm = useForm<AdminResetPasswordBody>({
    resolver: zodResolver(adminResetPasswordBodySchema),
    defaultValues: { newPassword: "" }
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateUserBody) => createUserRequest(values, avatarFile),
    onSuccess: () => {
      toast.success("User account created.");
      setCreateOpen(false);
      setAvatarFile(null);
      createForm.reset();
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to create user."))
  });

  const updateMutation = useMutation({
    mutationFn: (values: UpdateUserBody) =>
      updateUserRequest(editingUser!.id, values, avatarFile),
    onSuccess: () => {
      toast.success("User account updated.");
      setEditingUser(null);
      setAvatarFile(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to update user."))
  });

  const resetMutation = useMutation({
    mutationFn: (values: AdminResetPasswordBody) =>
      resetUserPasswordRequest(resetTarget!.id, values),
    onSuccess: () => {
      toast.success("Password reset successfully.");
      setResetTarget(null);
      resetForm.reset();
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to reset password."))
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteUserRequest(id),
    onSuccess: () => {
      toast.success("User deleted and historical audit logs preserved.");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to delete user."))
  });

  function openEditDialog(target: UserDto): void {
    setAvatarFile(null);
    setEditingUser(target);
    editForm.reset({
      username: target.username,
      role: target.role ?? "staff",
      firstName: target.firstName,
      middleName: target.middleName,
      lastName: target.lastName,
      office: target.office,
      email: target.email
    });
  }

  const items = usersQuery.data?.data ?? [];
  const pagination = usersQuery.data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            User Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Administrator console for managing staff accounts, canonical roles, and credentials.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setAvatarFile(null);
            createForm.reset();
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>New User</span>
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
                placeholder="Search name, username, office, email..."
                aria-label="Search users"
                className="pl-9"
              />
            </div>

            <NativeSelect
              aria-label="Filter users by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as "all" | "admin" | "staff");
                setPage(1);
              }}
              className="sm:w-44"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="staff">Staff</option>
            </NativeSelect>
          </div>

          {usersQuery.isError ? (
            <ErrorAlert
              title="Unable to load users"
              message={getApiErrorMessage(usersQuery.error)}
              onRetry={() => void usersQuery.refetch()}
            />
          ) : usersQuery.isLoading ? (
            <TableRowSkeleton rows={6} columns={5} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No user accounts found"
              description="Adjust your search or role filter to find staff accounts."
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Office</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="w-28">Role</TableHead>
                      <TableHead className="w-44 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((account) => {
                      const fullName = formatFullName(account);
                      const isSelf = currentUser?.id === account.id;
                      return (
                        <TableRow key={account.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <UserAvatar
                                size="sm"
                                src={buildAvatarUrl(account.avatarUrl)}
                                alt={fullName}
                                initials={getInitials(account)}
                              />
                              <div className="min-w-0">
                                <p className="truncate font-medium text-foreground">
                                  {fullName}
                                  {isSelf ? (
                                    <span className="ml-1.5 text-xs text-muted-foreground">
                                      (You)
                                    </span>
                                  ) : null}
                                </p>
                                <p className="font-mono text-xs text-muted-foreground">
                                  @{account.username}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {account.office}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {account.email}
                          </TableCell>
                          <TableCell>
                            <RoleBadge role={account.role} />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label={`Edit ${account.username}`}
                                onClick={() => openEditDialog(account)}
                              >
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label={`Reset password for ${account.username}`}
                                onClick={() => {
                                  resetForm.reset();
                                  setResetTarget(account);
                                }}
                              >
                                <KeyRound className="h-4 w-4" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isSelf}
                                aria-label={`Delete ${account.username}`}
                                className="text-destructive-text hover:bg-destructive-subtle hover:text-destructive-text"
                                onClick={() => setDeleteTarget(account)}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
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

      {/* Create User Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create User Account</DialogTitle>
            <DialogDescription>
              Passwords are stored using bcrypt (cost 12). Assign canonical Admin or Staff permissions.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={createForm.handleSubmit((values) => createMutation.mutate(values))}
            className="mt-4 space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cu-username">Username *</Label>
                <Input id="cu-username" {...createForm.register("username")} />
                {createForm.formState.errors.username ? (
                  <p className="text-xs text-destructive-text">
                    {createForm.formState.errors.username.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cu-role">Role *</Label>
                <NativeSelect id="cu-role" {...createForm.register("role")}>
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </NativeSelect>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cu-password">Temporary Password *</Label>
              <Input
                id="cu-password"
                type="password"
                placeholder="Min 8 chars, include letters & numbers"
                {...createForm.register("password")}
              />
              {createForm.formState.errors.password ? (
                <p className="text-xs text-destructive-text">
                  {createForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="cu-first">First Name *</Label>
                <Input id="cu-first" {...createForm.register("firstName")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cu-middle">Middle Name</Label>
                <Input id="cu-middle" {...createForm.register("middleName")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cu-last">Last Name *</Label>
                <Input id="cu-last" {...createForm.register("lastName")} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cu-office">Office / Unit *</Label>
                <Input id="cu-office" {...createForm.register("office")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cu-email">Email *</Label>
                <Input id="cu-email" type="email" {...createForm.register("email")} />
                {createForm.formState.errors.email ? (
                  <p className="text-xs text-destructive-text">
                    {createForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>
            </div>

            <FileDropzone
              label="Upload Avatar (Optional)"
              helperText="PNG, JPG, or WebP · Max 5 MB"
              acceptedExtensions={ALLOWED_AVATAR_EXTENSIONS}
              maxBytes={UPLOAD_LIMITS.AVATAR_MAX_BYTES}
              selectedFile={avatarFile}
              onFileSelect={setAvatarFile}
              disabled={createMutation.isPending}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={createMutation.isPending}
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={createMutation.isPending} loadingText="Creating...">
                Create User
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog
        open={Boolean(editingUser)}
        onOpenChange={(open) => {
          if (!open) setEditingUser(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User Account</DialogTitle>
            <DialogDescription>
              Update profile metadata, office assignment, or canonical role.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={editForm.handleSubmit((values) => updateMutation.mutate(values))}
            className="mt-4 space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="eu-username">Username</Label>
                <Input id="eu-username" {...editForm.register("username")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="eu-role">Role</Label>
                <NativeSelect id="eu-role" {...editForm.register("role")}>
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </NativeSelect>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="eu-first">First Name</Label>
                <Input id="eu-first" {...editForm.register("firstName")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="eu-middle">Middle Name</Label>
                <Input id="eu-middle" {...editForm.register("middleName")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="eu-last">Last Name</Label>
                <Input id="eu-last" {...editForm.register("lastName")} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="eu-office">Office / Unit</Label>
                <Input id="eu-office" {...editForm.register("office")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="eu-email">Email</Label>
                <Input id="eu-email" type="email" {...editForm.register("email")} />
              </div>
            </div>

            <FileDropzone
              label="Replace Avatar (Optional)"
              helperText="PNG, JPG, or WebP · Max 5 MB"
              acceptedExtensions={ALLOWED_AVATAR_EXTENSIONS}
              maxBytes={UPLOAD_LIMITS.AVATAR_MAX_BYTES}
              selectedFile={avatarFile}
              onFileSelect={setAvatarFile}
              disabled={updateMutation.isPending}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={updateMutation.isPending}
                onClick={() => setEditingUser(null)}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={updateMutation.isPending} loadingText="Saving...">
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reset Password Modal */}
      <Dialog
        open={Boolean(resetTarget)}
        onOpenChange={(open) => {
          if (!open) setResetTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Set a new password for @{resetTarget?.username}.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={resetForm.handleSubmit((values) => resetMutation.mutate(values))}
            className="mt-4 space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="rp-new">New Password *</Label>
              <Input
                id="rp-new"
                type="password"
                placeholder="Min 8 chars, include letters & numbers"
                {...resetForm.register("newPassword")}
              />
              {resetForm.formState.errors.newPassword ? (
                <p className="text-xs text-destructive-text">
                  {resetForm.formState.errors.newPassword.message}
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={resetMutation.isPending}
                onClick={() => setResetTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={resetMutation.isPending} loadingText="Resetting...">
                Reset Password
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
        title="Delete user account?"
        description={`Deleting @${deleteTarget?.username} removes their login access while preserving all historical audit log entries safely (detaching user_id).`}
        confirmLabel="Delete Account"
        pendingLabel="Deleting..."
        tone="destructive"
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
