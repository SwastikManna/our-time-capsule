import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type Event = Tables<"events"> & { images: Tables<"event_images">[] };

export function useEvents() {
  return useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const { data: events, error } = await supabase
        .from("events")
        .select("*, images:event_images(*)")
        .order("event_date", { ascending: true });
      if (error) throw error;
      return events as Event[];
    },
  });
}

export function useEvent(id: string | undefined) {
  return useQuery({
    queryKey: ["events", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*, images:event_images(*)")
        .eq("id", id!)
        .single();
      if (error) throw error;
      return data as Event;
    },
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      event,
      files,
    }: {
      event: TablesInsert<"events">;
      files: File[];
    }) => {
      const { data, error } = await supabase.from("events").insert(event).select().single();
      if (error) throw error;

      if (files.length > 0) {
        await uploadImages(data.id, files);
      }
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      event,
      newFiles,
      removedImageIds,
    }: {
      id: string;
      event: Partial<TablesInsert<"events">>;
      newFiles?: File[];
      removedImageIds?: string[];
    }) => {
      const { error } = await supabase.from("events").update(event).eq("id", id);
      if (error) throw error;

      if (removedImageIds?.length) {
        // Get storage paths before deleting records
        const { data: imgs } = await supabase
          .from("event_images")
          .select("storage_path")
          .in("id", removedImageIds);
        if (imgs?.length) {
          await supabase.storage.from("event-images").remove(imgs.map((i) => i.storage_path));
        }
        await supabase.from("event_images").delete().in("id", removedImageIds);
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
  return useMutation({
    mutationFn: async (id: string) => {
      // Delete images from storage first
      const { data: imgs } = await supabase
        .from("event_images")
        .select("storage_path")
        .eq("event_id", id);
      if (imgs?.length) {
        await supabase.storage.from("event-images").remove(imgs.map((i) => i.storage_path));
      }
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

async function uploadImages(eventId: string, files: File[]) {
  for (const file of files) {
    const ext = file.name.split(".").pop();
    const path = `${eventId}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("event-images")
      .upload(path, file);
    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage.from("event-images").getPublicUrl(path);

    await supabase.from("event_images").insert({
      event_id: eventId,
      storage_path: path,
      url: urlData.publicUrl,
    });
  }
}
