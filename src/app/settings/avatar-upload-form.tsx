"use client";

import { useRef, useState } from "react";
import { Camera, User } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { ConfirmDialog } from "@/components/confirm-dialog";

export function AvatarUploadForm({
  avatarUrl,
  uploadAction,
  removeAction,
}: {
  avatarUrl: string | null;
  uploadAction: (formData: FormData) => void;
  removeAction: () => Promise<void>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  function openPicker(capture: boolean) {
    const input = fileInputRef.current;
    if (!input) return;
    if (capture) {
      input.setAttribute("capture", "user");
    } else {
      input.removeAttribute("capture");
    }
    setMenuOpen(false);
    input.click();
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    formRef.current?.requestSubmit();
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <Avatar
          src={preview ?? avatarUrl}
          size={88}
          fallback={<User className="h-9 w-9 text-navy/40" aria-hidden="true" />}
        />
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Change profile photo"
          className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-accent text-white shadow"
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
        </button>

        {menuOpen ? (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
            <div
              role="menu"
              className="absolute left-1/2 top-full z-50 mt-2 w-44 -translate-x-1/2 overflow-hidden rounded-[16px] bg-white py-1 shadow-xl"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => openPicker(true)}
                className="block w-full px-4 py-2.5 text-left text-sm font-medium text-navy active:bg-navy/5"
              >
                Take photo
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => openPicker(false)}
                className="block w-full px-4 py-2.5 text-left text-sm font-medium text-navy active:bg-navy/5"
              >
                Choose photo
              </button>
              {avatarUrl ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setDeleteOpen(true);
                  }}
                  className="block w-full px-4 py-2.5 text-left text-sm font-medium text-danger active:bg-danger/5"
                >
                  Delete photo
                </button>
              ) : null}
            </div>
          </>
        ) : null}
      </div>

      <form ref={formRef} action={uploadAction}>
        <input
          ref={fileInputRef}
          type="file"
          name="avatar"
          accept="image/*"
          onChange={handleChange}
          className="hidden"
        />
      </form>

      <ConfirmDialog
        hideTrigger
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        triggerLabel="Delete photo"
        title="Delete your profile photo?"
        description="You can always upload a new one later."
        confirmLabel="Delete"
        confirmVariant="danger"
        onConfirm={removeAction}
      />
    </div>
  );
}
