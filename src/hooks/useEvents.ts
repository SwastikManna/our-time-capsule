import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/useAuth";
import type { PersonLite } from "@/lib/people";

export type Perspective = Tables<"event_perspectives"> & { profile?: PersonLite | null };
export type Event = Tables<"events"> & {
  images: Tables<"event_images">[];
  perspectives?: Perspective[];
};

export type UploadImageInput = {
  file: File;
  caption: string;
  emotion: string;
  sortOrder: number;
  perspectiveId?: string | null;
};

export type ExistingImageUpdate = {
  id: string;
  caption: string;
  emotion: string;
  sortOrder: number;
};

export type PerspectiveSaveInput = {
  eventId: string;
  capsuleId: string;
  emotion: string;
  story: string;
  newFiles?: File[];
  removedImageIds?: string[];
};

// Memory photos live in a private bucket and are shown through signed URLs that expire.
const PHOTO_BUCKET = "memory-photos";
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24;
const EVENTS_STALE_TIME_MS = 1000 * 60 * 30;

const EVENT_SELECT =
  "*, images:event_images(*), perspectives:event_perspectives(*, profile:profiles!event_perspectives_user_id_fkey(display_name, username, avatar_url))";

/** Keeps each memory's photos in the order its members chose. */
function sortImages(images: Tables<"event_images">[] | null | undefined) {
  return [...(images ?? [])].sort(
    (a, b) =>
      (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

function sortPerspectives(perspectives: Perspective[] | null | undefined) {
  return [...(perspectives ?? [])]
    .map((perspective) => ({
      ...perspective,
      profile: (Array.isArray(perspective.profile) ? perspective.profile[0] : perspective.profile) ?? null,
    }))
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime() ||
        a.user_id.localeCompare(b.user_id)
    );
}

/** Voices in reading order: the person who started the memory first, then everyone else by when they added their side. */
export function orderVoices(event: Pick<Event, "created_by" | "perspectives">) {
  const list = event.perspectives ?? [];
  return [...list].sort((a, b) => {
    if (a.user_id === event.created_by) return -1;
    if (b.user_id === event.created_by) return 1;
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });
}

async function attachSignedUrls(events: Event[]): Promise<Event[]> {
  const paths = events.flatMap((event) => event.images.map((image) => image.storage_path));
  if (paths.length === 0) {
    return events.map((event) => ({ ...event, perspectives: sortPerspectives(event.perspectives) }));
  }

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
    perspectives: sortPerspectives(event.perspectives),
  }));
}

/** Best-effort ping to the other people in a capsule. */
async function pingCapsuleMembers({
  capsuleId,
  eventId,
  actorId,
  type,
}: {
  capsuleId: string;
  eventId: string;
  actorId: string;
  type: "memory_created" | "perspective_added" | "nudge";
}) {
  try {
    const { data: members } = await supabase
      .from("capsule_members")
      .select("user_id")
      .eq("capsule_id", capsuleId);
    const rows = (members ?? [])
      .filter((member) => member.user_id !== actorId)
      .map((member) => ({
        user_id: member.user_id,
        actor_id: actorId,
        capsule_id: capsuleId,
        event_id: eventId,
        type,
      }));
    if (rows.length) await supabase.from("notifications").insert(rows);
  } catch (error) {
    console.error("Could not send capsule pings", error);
  }
}

/** Keeps memory lists live: any member's create/edit/delete, photo change or added side refetches this capsule's events. */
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
      .on("postgres_changes", { event: "*", schema: "public", table: "event_perspectives" }, invalidate)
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
        .select(EVENT_SELECT)
        .eq("capsule_id", activeCapsule!.id)
        .order("event_date", { ascending: true });
      if (error) throw error;
      const ordered = (events as unknown as Event[]).map((event) => ({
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
        .select(EVENT_SELECT)
        .eq("capsule_id", activeCapsule!.id)
        .eq("id", id!)
        .single();
      if (error) throw error;
      const raw = data as unknown as Event;
      const [event] = await attachSignedUrls([{ ...raw, images: sortImages(raw.images) }]);
      return event;
    },
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  const { activeCapsule, user } = useAuth();

  return useMutation({
    mutationFn: async ({
      event,
      files,
      emotion,
      story,
    }: {
      event: Omit<TablesInsert<"events">, "capsule_id">;
      files: UploadImageInput[];
      emotion: string;
      story: string;
    }) => {
      if (!activeCapsule?.id) {
        throw new Error("Choose a capsule before creating memories");
      }
      if (!user) throw new Error("Sign in to create memories");

      const { data, error } = await supabase
        .from("events")
        .insert({ ...event, capsule_id: activeCapsule.id, created_by: user.id })
        .select()
        .single();
      if (error) throw error;

      try {
        const { error: perspectiveError } = await supabase.from("event_perspectives").insert({
          event_id: data.id,
          user_id: user.id,
          emotion,
          story,
        });
        if (perspectiveError) throw perspectiveError;

        if (files.length > 0) {
          await uploadImages(data.id, files);
        }
      } catch (saveError) {
        // Don't leave behind a memory when its story or photos couldn't be saved.
        await supabase.from("events").delete().eq("id", data.id).eq("capsule_id", activeCapsule.id);
        throw saveError;
      }

      await pingCapsuleMembers({
        capsuleId: activeCapsule.id,
        eventId: data.id,
        actorId: user.id,
        type: "memory_created",
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  const { activeCapsule, user } = useAuth();

  return useMutation({
    mutationFn: async ({
      id,
      event,
      newFiles,
      existingImages,
      removedImageIds,
      emotion,
      story,
    }: {
      id: string;
      event: Partial<TablesInsert<"events">>;
      newFiles?: UploadImageInput[];
      existingImages?: ExistingImageUpdate[];
      removedImageIds?: string[];
      emotion?: string;
      story?: string;
    }) => {
      if (!activeCapsule?.id) {
        throw new Error("Choose a capsule before editing memories");
      }
      if (!user) throw new Error("Sign in to edit memories");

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
          .in("id", removedImageIds)
          .is("perspective_id", null);
        if (imgs?.length) {
          const { error: removeError } = await supabase
            .from("event_images")
            .delete()
            .in("id", removedImageIds)
            .is("perspective_id", null);
          if (removeError) throw removeError;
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

      if (emotion) {
        const { error: perspectiveError } = await supabase.from("event_perspectives").upsert(
          {
            event_id: id,
            user_id: user.id,
            emotion,
            story: story ?? "",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "event_id,user_id" }
        );
        if (perspectiveError) throw perspectiveError;
      }

      if (newFiles?.length) {
        await uploadImages(id, newFiles);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

/** Adds or updates the signed-in member's own side of a memory, with optional photos from their view. */
export function useSavePerspective() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      eventId,
      capsuleId,
      emotion,
      story,
      newFiles,
      removedImageIds,
    }: PerspectiveSaveInput) => {
      if (!user) throw new Error("Sign in to add your side");

      const { data: existing } = await supabase
        .from("event_perspectives")
        .select("id")
        .eq("event_id", eventId)
        .eq("user_id", user.id)
        .maybeSingle();

      const { data: saved, error } = await supabase
        .from("event_perspectives")
        .upsert(
          {
            event_id: eventId,
            user_id: user.id,
            emotion,
            story,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "event_id,user_id" }
        )
        .select("id")
        .single();
      if (error) throw error;

      if (removedImageIds?.length) {
        const { data: imgs } = await supabase
          .from("event_images")
          .select("storage_path")
          .in("id", removedImageIds)
          .eq("event_id", eventId)
          .eq("perspective_id", saved.id);
        const { error: removeError } = await supabase
          .from("event_images")
          .delete()
          .in("id", removedImageIds)
          .eq("event_id", eventId)
          .eq("perspective_id", saved.id);
        if (removeError) throw removeError;
        if (imgs?.length) {
          try {
            await supabase.storage.from(PHOTO_BUCKET).remove(imgs.map((i) => i.storage_path));
          } catch {
            /* orphaned files are harmless */
          }
        }
      }

      if (newFiles?.length) {
        const { data: existingSort } = await supabase
          .from("event_images")
          .select("sort_order")
          .eq("event_id", eventId);
        const baseOrder =
          (existingSort ?? []).reduce((max, row) => Math.max(max, row.sort_order ?? 0), 0) + 1;
        await uploadImages(
          eventId,
          newFiles.map((file, index) => ({
            file,
            caption: "",
            emotion: "",
            sortOrder: baseOrder + index,
            perspectiveId: saved.id,
          }))
        );
      }

      if (!existing) {
        await pingCapsuleMembers({
          capsuleId,
          eventId,
          actorId: user.id,
          type: "perspective_added",
        });
      }
      return saved;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

export function useNudgeMembers() {
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      capsuleId,
      eventId,
      userIds,
    }: {
      capsuleId: string;
      eventId: string;
      userIds: string[];
    }) => {
      if (!user) throw new Error("Sign in to nudge members");
      if (!userIds.length) return;
      const rows = userIds
        .filter((id) => id !== user.id)
        .map((id) => ({
          user_id: id,
          actor_id: user.id,
          capsule_id: capsuleId,
          event_id: eventId,
          type: "nudge",
        }));
      if (!rows.length) return;
      const { error } = await supabase.from("notifications").insert(rows);
      if (error) throw error;
    },
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  const { activeCapsule, user } = useAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!activeCapsule?.id) {
        throw new Error("Choose a capsule before deleting memories");
      }
      if (!user) throw new Error("Sign in to delete memories");

      // Collect storage paths, delete the database row first, then clean up files.
      // If the row delete is blocked we must not have already destroyed the photos.
      const { data: imgs, error: imagesError } = await supabase
        .from("event_images")
        .select("storage_path")
        .eq("event_id", id);
      if (imagesError) throw imagesError;

      const paths = (imgs ?? []).map((image) => image.storage_path);

      // The storage policy needs this marker once the event row is gone to let a manager
      // finish removing the folder's photo files after the event has been deleted.
      if (paths.length) {
        const { error: markerError } = await supabase
          .from("memory_photo_cleanup")
          .upsert(
            { event_id: id, capsule_id: activeCapsule.id, requested_by: user.id },
            { onConflict: "event_id" }
          );
        if (markerError) throw markerError;
      }

      const { error } = await supabase
        .from("events")
        .delete()
        .eq("id", id)
        .eq("capsule_id", activeCapsule.id);
      if (error) {
        if (paths.length) {
          await supabase.from("memory_photo_cleanup").delete().eq("event_id", id);
        }
        throw error;
      }

      if (paths.length) {
        // Best-effort cleanup: the memory is already gone, so a storage hiccup shouldn't surface as a failed delete.
        try {
          const { error: removeError } = await supabase.storage.from(PHOTO_BUCKET).remove(paths);
          if (removeError) console.error("Could not remove memory photos", removeError);
        } catch (cleanupError) {
          console.error("Could not remove memory photos", cleanupError);
        }
        await supabase.from("memory_photo_cleanup").delete().eq("event_id", id);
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
        perspective_id: photo.perspectiveId ?? null,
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
