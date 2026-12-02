"use client";

import { useRef, useState } from "react";
import { ImagePlus, User } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { ConfirmDialog } from "@/components/confirm-dialog";

// Safari and Chrome on mobile render their own filename/thumbnail text next
// to a native file input, which this app's sizing can't control and which
// overlapped other text once a photo was chosen. Hiding the native input and
// driving it from our own button avoids that entirely, and showing a live
// preview plus the filename ourselves (truncated, so it can't overflow) is
// clearer anyway.
export function AvatarUploadForm({
  avatarUrl,
  uploadAction,
  removeAction,
}: {
  avatarUrl: string | null;
  uploadAction: (formData: FormData) => void;
  removeAction: () => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setPreview(null);
      setFileName(null);
      return;
    }
    setFileName(file.name);
    setPreview(URL.createObjectURL(file));
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar
        src={preview ?? avatarUrl}
        size={72}
        fallback={<User className="h-8 w-8 text-navy/40" aria-hidden="true" />}
      />
      <form action={uploadAction} className="flex min-w-0 flex-1 flex-col gap-2">
        <input
          ref={inputRef}
          type="file"
          name="avatar"
          accept="image/*"
          required
          onChange={handleChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-10 w-fit items-center gap-1.5 rounded-full bg-navy/10 px-3 text-sm font-semibold text-navy active:bg-navy/15"
        >
          <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
          Choose photo
        </button>
        {fileName ? <p className="truncate text-xs text-navy/60">{fileName}</p> : null}
        <div className="flex gap-2">
          <Button type="submit" size="sm" fullWidth={false} loadingText="Uploading...">
            Upload photo
          </Button>
          {avatarUrl ? (
            <ConfirmDialog
              triggerLabel="Remove"
              triggerClassName="inline-flex h-10 items-center rounded-[20px] border-2 border-navy/15 px-4 text-sm font-semibold text-navy active:bg-navy/5"
              title="Remove your profile photo?"
              description="You can always upload a new one later."
              confirmLabel="Remove"
              confirmVariant="danger"
              onConfirm={removeAction}
            />
          ) : null}
        </div>
      </form>
    </div>
  );
}
