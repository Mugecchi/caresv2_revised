import { useEffect, useState } from "react";
import { Avatar as BaseAvatar } from "@base-ui/react/avatar";
import { cn } from "@/lib/utils";

export type AvatarSize = "sm" | "md" | "lg";

const AVATAR_SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-[72px] w-[72px] text-xl"
};

export interface AvatarProps {
  src?: string | null;
  alt: string;
  initials: string;
  size?: AvatarSize;
  className?: string;
}

export type UserAvatarProps = AvatarProps;

export function Avatar({
  src,
  alt,
  initials,
  size = "md",
  className
}: AvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [src]);

  const showImage = Boolean(src && !imageFailed);

  return (
    <BaseAvatar.Root
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-subtle font-semibold text-primary select-none",
        AVATAR_SIZE_CLASSES[size],
        className
      )}
    >
      {showImage && src ? (
        <BaseAvatar.Image
          src={src}
          alt={alt}
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : null}
      <BaseAvatar.Fallback
        aria-label={alt}
        className="flex h-full w-full items-center justify-center bg-primary-subtle font-semibold uppercase text-primary"
      >
        {initials}
      </BaseAvatar.Fallback>
    </BaseAvatar.Root>
  );
}

export const UserAvatar = Avatar;
