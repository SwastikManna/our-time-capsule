import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type AvatarLightboxProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl: string | null;
  title?: string;
};

export default function AvatarLightbox({
  open,
  onOpenChange,
  imageUrl,
  title = "Profile Photo",
}: AvatarLightboxProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-4">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="rounded-2xl border border-border/70 bg-background/50 p-3">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              className="w-full max-h-[70vh] object-contain rounded-xl"
            />
          ) : (
            <div className="h-56 grid place-items-center text-sm text-muted-foreground">
              No photo available.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

