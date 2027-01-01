import { supabase } from "@/integrations/supabase/client";

const PHOTO_BUCKET = "memory-photos";
const PUBLIC_BUCKET = "event-images";
const BACKGROUND_PAGES = ["home", "timeline", "gallery", "add", "settings"];

// Deleting database rows does not delete the files they point to, so the app removes the files itself.
// Paths are collected BEFORE deleting rows (while they can still be queried), and the files are removed
// AFTER the delete succeeds, so a failed delete never leaves a capsule/account pointing at missing files.

export type StoredFilePaths = {
  photos: string[];
  publicFiles: string[];
};

async function removeAll(bucket: string, paths: string[]) {
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage.from(bucket).remove(paths.slice(i, i + 100));
    if (error) console.error(`Could not remove files from ${bucket}`, error);
  }
}

async function listFiles(bucket: string, folder: string): Promise<string[]> {
  const { data, error } = await supabase.storage.from(bucket).list(folder, { limit: 1000 });
  if (error) {
    console.error(`Could not list files in ${bucket}/${folder}`, error);
    return [];
  }
  // Sub-folders have no id; only real files do.
  return (data ?? []).filter((item) => item.id).map((item) => `${folder}/${item.name}`);
}

async function collectCapsulePaths(capsuleId: string): Promise<StoredFilePaths> {
  const { data: events, error } = await supabase
    .from("events")
    .select("images:event_images(storage_path)")
    .eq("capsule_id", capsuleId);
  if (error) throw error;

  const photos = (events ?? []).flatMap((event) =>
    (event.images ?? []).map((image) => image.storage_path)
  );

  const backgrounds = await Promise.all(
    BACKGROUND_PAGES.map((page) => listFiles(PUBLIC_BUCKET, `capsule-page-bg/${capsuleId}/${page}`))
  );

  return { photos, publicFiles: backgrounds.flat() };
}

/** Lists every memory photo and page background that belongs to a capsule. Call before deleting it. */
export async function collectCapsuleFiles(capsuleId: string): Promise<StoredFilePaths> {
  try {
    return await collectCapsulePaths(capsuleId);
  } catch (error) {
    console.error("Could not collect capsule files", error);
    return { photos: [], publicFiles: [] };
  }
}

/** Lists the files that go away with an account: the avatar, and the contents of every capsule the
 *  person owns alone (those capsules are deleted along with the account). Call before deleting it. */
export async function collectAccountFiles(userId: string): Promise<StoredFilePaths> {
  const collected: StoredFilePaths = { photos: [], publicFiles: [] };
  try {
    const { data: owned, error } = await supabase
      .from("capsule_members")
      .select("capsule_id")
      .eq("user_id", userId)
      .eq("role", "owner");
    if (error) throw error;

    for (const row of owned ?? []) {
      const { count } = await supabase
        .from("capsule_members")
        .select("id", { count: "exact", head: true })
        .eq("capsule_id", row.capsule_id);
      if (count === 1) {
        const paths = await collectCapsulePaths(row.capsule_id);
        collected.photos.push(...paths.photos);
        collected.publicFiles.push(...paths.publicFiles);
      }
    }

    collected.publicFiles.push(...(await listFiles(PUBLIC_BUCKET, `profile-images/${userId}`)));
  } catch (error) {
    console.error("Could not collect account files", error);
  }
  return collected;
}

/** Removes previously collected files. Best effort: failures are logged and never block the deletion. */
export async function removeStoredFiles(paths: StoredFilePaths) {
  try {
    await removeAll(PHOTO_BUCKET, paths.photos);
    await removeAll(PUBLIC_BUCKET, paths.publicFiles);
  } catch (error) {
    console.error("Could not clean up stored files", error);
  }
}
