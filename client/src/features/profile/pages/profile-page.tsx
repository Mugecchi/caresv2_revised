import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  ALLOWED_AVATAR_EXTENSIONS,
  UPLOAD_LIMITS,
  changePasswordRequestSchema,
  updateProfileRequestSchema,
  type ChangePasswordRequest,
  type UpdateProfileInput,
  type UpdateProfileRequest
} from "@repo/shared";
import { KeyRound, Save, Upload } from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/domain/file-dropzone";
import { RoleBadge } from "@/components/domain/role-badge";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/api-client";
import { buildAvatarUrl, formatFullName, getInitials } from "@/lib/formatters";
import { queryKeys } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth.store";
import {
  changeOwnPasswordRequest,
  updateOwnProfileRequest,
  uploadOwnAvatarRequest
} from "../api/profile.api";

export function ProfilePage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarVersion, setAvatarVersion] = useState(0);

  const profileForm = useForm<UpdateProfileInput, unknown, UpdateProfileRequest>({
    resolver: zodResolver(updateProfileRequestSchema),
    defaultValues: {
      firstName: user?.firstName ?? "",
      middleName: user?.middleName ?? "",
      lastName: user?.lastName ?? "",
      office: user?.office ?? "",
      email: user?.email ?? ""
    }
  });

  const passwordForm = useForm<ChangePasswordRequest>({
    resolver: zodResolver(changePasswordRequestSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: ""
    }
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        firstName: user.firstName,
        middleName: user.middleName,
        lastName: user.lastName,
        office: user.office,
        email: user.email
      });
    }
  }, [user, profileForm]);

  const profileMutation = useMutation({
    mutationFn: (values: UpdateProfileRequest) => updateOwnProfileRequest(values),
    onSuccess: (updated) => {
      setUser(updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      toast.success("Profile details updated.");
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to update profile."))
  });

  const avatarMutation = useMutation({
    mutationFn: (file: File) => uploadOwnAvatarRequest(file),
    onSuccess: (updated) => {
      setUser(updated);
      setAvatarFile(null);
      setAvatarVersion((v) => v + 1);
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      toast.success("Profile photo updated.");
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to upload avatar."))
  });

  const passwordMutation = useMutation({
    mutationFn: (values: ChangePasswordRequest) => changeOwnPasswordRequest(values),
    onSuccess: () => {
      passwordForm.reset();
      toast.success("Password updated successfully.");
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to change password."))
  });

  if (!user) return null;

  const fullName = formatFullName(user);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your contact details, profile photo, and sign-in credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Profile Photo</CardTitle>
            <CardDescription>Displayed in the backoffice header and user directory.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <UserAvatar
                size="lg"
                src={buildAvatarUrl(user.avatarUrl, avatarVersion)}
                alt={fullName}
                initials={getInitials(user)}
              />
              <div className="min-w-0 space-y-1">
                <p className="truncate font-semibold text-foreground">{fullName}</p>
                <p className="font-mono text-xs text-muted-foreground">@{user.username}</p>
                <RoleBadge role={user.role} />
              </div>
            </div>

            <FileDropzone
              label="Select New Photo"
              helperText="PNG, JPG, or WebP · Max 5 MB"
              acceptedExtensions={ALLOWED_AVATAR_EXTENSIONS}
              maxBytes={UPLOAD_LIMITS.AVATAR_MAX_BYTES}
              selectedFile={avatarFile}
              onFileSelect={setAvatarFile}
              disabled={avatarMutation.isPending}
            />

            {avatarFile ? (
              <Button
                type="button"
                className="w-full"
                isLoading={avatarMutation.isPending}
                loadingText="Uploading..."
                onClick={() => avatarMutation.mutate(avatarFile)}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Upload Photo</span>
              </Button>
            ) : null}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Account Details</CardTitle>
              <CardDescription>
                Username and role are managed exclusively by system administrators.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={profileForm.handleSubmit((values) => profileMutation.mutate(values))}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="pf-first">First Name *</Label>
                    <Input id="pf-first" {...profileForm.register("firstName")} />
                    {profileForm.formState.errors.firstName ? (
                      <p className="text-xs text-destructive-text">
                        {profileForm.formState.errors.firstName.message}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pf-middle">Middle Name</Label>
                    <Input id="pf-middle" {...profileForm.register("middleName")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pf-last">Last Name *</Label>
                    <Input id="pf-last" {...profileForm.register("lastName")} />
                    {profileForm.formState.errors.lastName ? (
                      <p className="text-xs text-destructive-text">
                        {profileForm.formState.errors.lastName.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="pf-office">Office / Unit *</Label>
                    <Input id="pf-office" {...profileForm.register("office")} />
                    {profileForm.formState.errors.office ? (
                      <p className="text-xs text-destructive-text">
                        {profileForm.formState.errors.office.message}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pf-email">Email *</Label>
                    <Input id="pf-email" type="email" {...profileForm.register("email")} />
                    {profileForm.formState.errors.email ? (
                      <p className="text-xs text-destructive-text">
                        {profileForm.formState.errors.email.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    isLoading={profileMutation.isPending}
                    loadingText="Saving..."
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>Save Profile</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>
                Choose a strong password of at least 8 characters with letters and numbers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={passwordForm.handleSubmit((values) => passwordMutation.mutate(values))}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="cp-current">Current Password *</Label>
                    <Input
                      id="cp-current"
                      type="password"
                      autoComplete="current-password"
                      {...passwordForm.register("currentPassword")}
                    />
                    {passwordForm.formState.errors.currentPassword ? (
                      <p className="text-xs text-destructive-text">
                        {passwordForm.formState.errors.currentPassword.message}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cp-new">New Password *</Label>
                    <Input
                      id="cp-new"
                      type="password"
                      autoComplete="new-password"
                      {...passwordForm.register("newPassword")}
                    />
                    {passwordForm.formState.errors.newPassword ? (
                      <p className="text-xs text-destructive-text">
                        {passwordForm.formState.errors.newPassword.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="outline"
                    isLoading={passwordMutation.isPending}
                    loadingText="Updating..."
                  >
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    <span>Update Password</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
