import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { Camera, Loader2, Pencil, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const MAX_FILE_MB = 8;
const PREVIEW_SIZE = 320;
const OUTPUT_SIZE = 512;

type AvatarCropUploadDialogProps = {
  userId: string;
  onUploaded: (publicUrl: string) => void;
  className?: string;
  variant?: "button" | "badge";
  onStatusChange?: (status: "idle" | "processing" | "uploading" | "done" | "error") => void;
};

export default function AvatarCropUploadDialog({
  userId,
  onUploaded,
  className,
  variant = "button",
  onStatusChange,
}: AvatarCropUploadDialogProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragStartRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);
  const [open, setOpen] = useState(false);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const previewTransform = useMemo(
    () => ({
      transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`,
    }),
    [offsetX, offsetY, zoom]
  );

  const onSelectFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      onStatusChange?.("error");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      toast.error(`Image is too large. Max size is ${MAX_FILE_MB}MB.`);
      onStatusChange?.("error");
      event.target.value = "";
      return;
    }

    try {
      onStatusChange?.("processing");
      const dataUrl = await fileToDataUrl(file);
      setImageSrc(dataUrl);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setOpen(true);
      onStatusChange?.("idle");
    } catch {
      toast.error("Could not read this image.");
      onStatusChange?.("error");
    } finally {
      event.target.value = "";
    }
  };

  const onUpload = async () => {
    if (!imageSrc) return;
    setUploading(true);
    onStatusChange?.("uploading");
    try {
      const blob = await buildCircularAvatarBlob({
        src: imageSrc,
        zoom,
        offsetX,
        offsetY,
      });

      const storagePath = `profile-images/${userId}/${crypto.randomUUID()}.png`;
      const { error: uploadError } = await supabase.storage
        .from("event-images")
        .upload(storagePath, blob, {
          contentType: "image/png",
          upsert: false,
        });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("event-images").getPublicUrl(storagePath);
      onUploaded(data.publicUrl);
      toast.success("Profile image updated.");
      setOpen(false);
      onStatusChange?.("done");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload avatar.");
      onStatusChange?.("error");
    } finally {
      setUploading(false);
    }
  };

  const onPointerDown: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (!imageSrc) return;
    dragStartRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffsetX: offsetX,
      startOffsetY: offsetY,
    };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove: React.PointerEventHandler<HTMLDivElement> = (event) => {
    const state = dragStartRef.current;
    if (!state || state.pointerId !== event.pointerId) return;
    const nextX = state.startOffsetX + (event.clientX - state.startX);
    const nextY = state.startOffsetY + (event.clientY - state.startY);
    setOffsetX(nextX);
    setOffsetY(nextY);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStartRef.current;
    if (!state || state.pointerId !== event.pointerId) return;
    dragStartRef.current = null;
    setDragging(false);
    event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void onSelectFile(e)}
      />

      {variant === "badge" ? (
        <button
          type="button"
          className={className}
          aria-label="Change profile photo"
          onClick={() => inputRef.current?.click()}
        >
          <Pencil className="w-4 h-4" />
        </button>
      ) : (
        <Button className={className} onClick={() => inputRef.current?.click()}>
          <Camera className="w-4 h-4 mr-1" />
          Upload Profile Photo
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Crop & Zoom Avatar</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Zoom and position the area you want to use as your avatar.
            </p>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-2xl border border-border/70 bg-background/40 p-4 grid place-items-center">
              <div
                className="relative overflow-hidden rounded-full border-2 border-primary/50 shadow-xl touch-none"
                style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              >
                {imageSrc ? (
                  <img
                    src={imageSrc}
                    alt="Avatar crop preview"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-150 ease-out select-none"
                    style={previewTransform}
                    draggable={false}
                  />
                ) : null}
                <div className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/35" />
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {dragging ? "Dragging..." : "Drag image to reposition"}
              </p>
            </div>

            <div className="rounded-2xl border border-border/70 bg-background/45 p-4 space-y-4">
              <Control label={`Zoom: ${zoom.toFixed(2)}x`}>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full"
                />
              </Control>

              <div className="pt-2 flex flex-wrap justify-end gap-2">
                <Button
                  variant="outline"
                  className="rounded-full min-w-[110px]"
                  onClick={() => {
                    setZoom(1);
                    setOffsetX(0);
                    setOffsetY(0);
                  }}
                  disabled={uploading}
                >
                  Reset
                </Button>
                <Button
                  className="rounded-full min-w-[140px]"
                  onClick={() => void onUpload()}
                  disabled={uploading}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                      Uploading
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-1" />
                      Save Avatar
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Control({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

async function fileToDataUrl(file: File) {
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

async function buildCircularAvatarBlob({
  src,
  zoom,
  offsetX,
  offsetY,
}: {
  src: string;
  zoom: number;
  offsetX: number;
  offsetY: number;
}) {
  const image = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create image canvas");

  ctx.clearRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  ctx.save();
  ctx.beginPath();
  ctx.arc(OUTPUT_SIZE / 2, OUTPUT_SIZE / 2, OUTPUT_SIZE / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  const baseScale = Math.max(PREVIEW_SIZE / image.width, PREVIEW_SIZE / image.height);
  const drawScale = baseScale * zoom;
  const drawWidth = image.width * drawScale;
  const drawHeight = image.height * drawScale;
  const ratio = OUTPUT_SIZE / PREVIEW_SIZE;
  const drawX = ((PREVIEW_SIZE - drawWidth) / 2 + offsetX) * ratio;
  const drawY = ((PREVIEW_SIZE - drawHeight) / 2 + offsetY) * ratio;

  ctx.drawImage(
    image,
    drawX,
    drawY,
    drawWidth * ratio,
    drawHeight * ratio
  );
  ctx.restore();

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Could not export cropped avatar"));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

async function loadImage(src: string) {
  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load image"));
    image.src = src;
  });
}
