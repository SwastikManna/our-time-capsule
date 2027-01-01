import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/useAuth";

export type Event = Tables<"events"> & { images: Tables<"event_images">[] };

export type UploadImageInput = {
  file: File;
  caption: string;
  emotion: string;
  sortOrder: number;
};

export type ExistingImageUpdate = {
  id: string;
  caption: string;
  emotion: string;
  sortOrder: number;
};

// Memory photos live in a private bucket and are shown through signed URLs that expire.
const PHOTO_BUCKET = "memory-photos";
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24;
const EVENTS_STALE_TIME_MS = 1000 * 60 * 30;

/** Keeps each memory's photos in the order its members chose. */
function sortImages(images: Tables<"event_images">[] | null | undefined) {
  return [...(images ?? [])].sort(
    (a, b) =>
      (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

async function attachSignedUrls(events: Event[]): Promise<Event[]> {
  const paths = events.flatMap((event) => event.images.map((image) => image.storage_path));
  if (paths.length === 0) return events;

  const { data, error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);
  if (error) console.error("Could not sign photo URLs", error);

  const urlByPath = new Map<string, string>();
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) urlByPath.set(item.path, item.signedUrl);
  }

  return events.map((event) => ({
    ...event,
    images: event.images.map((image) => ({
      ...image,
      url: urlByPath.get(image.storage_path) ?? "",
    })),
  }));
}

/** Keeps memory lists live: any member's create/edit/delete (or photo change)
 *  refetches this capsule's events, so nobody has to refresh to see updates. */
function useCapsuleEventsRealtime(capsuleId: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!capsuleId) return;
    const invalidate = () => {
      void qc.invalidateQueries({ queryKey: ["events", capsuleId] });
    };
    const channel = supabase
      .channel(`capsule-events-${capsuleId}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "events", filter: `capsule_id=eq.${capsuleId}` },
        invalidate
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "event_images" }, invalidate)
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [capsuleId, qc]);
}

export function useEvents() {
  const { activeCapsule } = useAuth();
  useCapsuleEventsRealtime(activeCapsule?.id);

  return useQuery({
    queryKey: ["events", activeCapsule?.id],
    enabled: !!activeCapsule?.id,
    staleTime: EVENTS_STALE_TIME_MS,
    queryFn: async () => {
      const { data: events, error } = await supabase
        .from("events")
        .select("*, images:event_images(*)")
        .eq("capsule_id", activeCapsule!.id)
        .order("event_date", { ascending: true });
      if (error) throw error;
      const ordered = (events as Event[]).map((event) => ({
        ...event,
        images: sortImages(event.images),
      }));
      return attachSignedUrls(ordered);
    },
  });
}

export function useEvent(id: string | undefined) {
  const { activeCapsule } = useAuth();
  useCapsuleEventsRealtime(activeCapsule?.id);

  return useQuery({
    queryKey: ["events", activeCapsule?.id, id],
    enabled: !!id && !!activeCapsule?.id,
    staleTime: EVENTS_STALE_TIME_MS,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*, images:event_images(*)")
        .eq("capsule_id", activeCapsule!.id)
        .eq("id", id!)
        .single();
      if (error) throw error;
      const raw = data as Event;
      const [event] = await attachSignedUrls([{ ...raw, images: sortImages(raw.images) }]);
      return event;
    },
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  const { activeCapsule } = useAuth();

  return useMutation({
    mutationFn: async ({
      event,
      files,
    }: {
      event: Omit<TablesInsert<"events">, "capsule_id">;
      files: UploadImageInput[];
    }) => {
      if (!activeCapsule?.id) {
        throw new Error("Choose a capsule before creating memories");
      }

      const { data, error } = await supabase
        .from("events")
        .insert({ ...event, capsule_id: activeCapsule.id })
        .select()
        .single();
      if (error) throw error;

      if (files.length > 0) {
        try {
          await uploadImages(data.id, files);
        } catch (uploadError) {
          // Don't leave behind a photo-less memory when its photos couldn't be saved.
          await supabase.from("events").delete().eq("id", data.id).eq("capsule_id", activeCapsule.id);
          throw uploadError;
        }
      }
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  const { activeCapsule } = useAuth();

  return useMutation({
    mutationFn: async ({
      id,
      event,
      newFiles,
      existingImages,
      removedImageIds,
    }: {
      id: string;
      event: Partial<TablesInsert<"events">>;
      newFiles?: UploadImageInput[];
      existingImages?: ExistingImageUpdate[];
      removedImageIds?: string[];
    }) => {
      if (!activeCapsule?.id) {
        throw new Error("Choose a capsule before editing memories");
      }

      const { error } = await supabase
        .from("events")
        .update(event)
        .eq("id", id)
        .eq("capsule_id", activeCapsule.id);
      if (error) throw error;

      if (removedImageIds?.length) {
        // Get storage paths, delete the records first, then remove files best-effort.
        const { data: imgs } = await supabase
          .from("event_images")
          .select("storage_path")
          .in("id", removedImageIds);
        const { error: removeError } = await supabase
          .from("event_images")
          .delete()
          .in("id", removedImageIds);
        if (removeError) throw removeError;
        if (imgs?.length) {
          try {
            await supabase.storage.from(PHOTO_BUCKET).remove(imgs.map((i) => i.storage_path));
          } catch {
            /* orphaned files are harmless; the photo records are gone */
          }
        }
      }

      if (existingImages?.length) {
        for (const image of existingImages) {
          const { error: imageError } = await supabase
            .from("event_images")
            .update({
              caption: image.caption,
              emotion: image.emotion,
              sort_order: image.sortOrder,
            })
            .eq("id", image.id)
            .eq("event_id", id);
          if (imageError) throw imageError;
        }
      }

      if (newFiles?.length) {
        await uploadImages(id, newFiles);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  const { activeCapsule } = useAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!activeCapsule?.id) {
        throw new Error("Choose a capsule before deleting memories");
      }

      // Collect storage paths, delete the database row first, then clean up files.
      // If the row delete is blocked we must not have already destroyed the photos.
      const { data: imgs } = await supabase
        .from("event_images")
        .select("storage_path")
        .eq("event_id", id);
      const { error } = await supabase
        .from("events")
        .delete()
        .eq("id", id)
        .eq("capsule_id", activeCapsule.id);
      if (error) throw error;

      if (imgs?.length) {
        // Best-effort cleanup: the memory is already gone, so a storage hiccup shouldn't surface as a failed delete.
        try {
          await supabase.storage.from(PHOTO_BUCKET).remove(imgs.map((i) => i.storage_path));
        } catch {
          /* orphaned files are harmless; the memory itself is deleted */
        }
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

async function uploadImages(eventId: string, files: UploadImageInput[]) {
  const uploaded: string[] = [];
  try {
    for (const photo of files) {
      const { file } = photo;
      const ext = (file.name.split(".").pop() ?? "").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${eventId}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(path, file, { contentType: file.type || undefined });
      if (uploadError) throw uploadError;

      // The bucket is private, so no durable URL is stored: it is signed at read time.
      const { error: insertError } = await supabase.from("event_images").insert({
        event_id: eventId,
        storage_path: path,
        url: "",
        caption: photo.caption,
        emotion: photo.emotion,
        sort_order: photo.sortOrder,
      });
      if (insertError) {
        await supabase.storage.from(PHOTO_BUCKET).remove([path]);
        throw insertError;
      }
      uploaded.push(path);
    }
  } catch (error) {
    // Roll back files uploaded earlier in this batch so a failed upload doesn't leave partial photos.
    if (uploaded.length) {
      try {
        await supabase.from("event_images").delete().in("storage_path", uploaded);
        await supabase.storage.from(PHOTO_BUCKET).remove(uploaded);
      } catch {
        /* best effort */
      }
    }
    throw error;
  }
}
