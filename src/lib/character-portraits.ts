import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export const PORTRAIT_BUCKET = "character-portraits";
export const MAX_PORTRAIT_BYTES = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES: ReadonlyArray<string> = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

function extensionForMime(mime: string): string {
  if (mime === "image/png") {
    return "png";
  }
  if (mime === "image/webp") {
    return "webp";
  }
  if (mime === "image/gif") {
    return "gif";
  }
  return "jpg";
}

export function validatePortraitFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return "Usa una imagen JPG, PNG, WebP o GIF.";
  }
  if (file.size > MAX_PORTRAIT_BYTES) {
    return "La imagen no puede superar los 5 MB.";
  }
  return null;
}

export async function uploadCharacterPortrait(input: {
  campaignId: string;
  ownerUserId: string;
  file: File;
  previousPath: string | null;
}): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  const validationError = validatePortraitFile(input.file);
  if (validationError !== null) {
    return { ok: false, error: validationError };
  }

  const ext = extensionForMime(input.file.type);
  const objectPath = `${input.campaignId}/${input.ownerUserId}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from(PORTRAIT_BUCKET)
    .upload(objectPath, input.file, { contentType: input.file.type, upsert: false });

  if (error !== null) {
    return { ok: false, error: error.message };
  }

  if (input.previousPath !== null && input.previousPath !== "") {
    await supabase.storage.from(PORTRAIT_BUCKET).remove([input.previousPath]);
  }

  return { ok: true, path: objectPath };
}

export async function removeCharacterPortrait(path: string | null): Promise<void> {
  if (path === null || path === "") {
    return;
  }
  await supabase.storage.from(PORTRAIT_BUCKET).remove([path]);
}

export function useCharacterPortraitUrls(paths: ReadonlyArray<string>): Record<string, string> {
  const uniquePaths = Array.from(new Set(paths.filter((path) => path !== ""))).sort();
  const key = uniquePaths.join("|");

  const query = useQuery({
    queryKey: ["character-portraits", key],
    enabled: uniquePaths.length > 0,
    staleTime: 1000 * 60 * 30,
    queryFn: async (): Promise<Record<string, string>> => {
      const { data, error } = await supabase.storage
        .from(PORTRAIT_BUCKET)
        .createSignedUrls(uniquePaths, 3600);
      if (error !== null || data === null) {
        return {};
      }
      const urls: Record<string, string> = {};
      for (const entry of data) {
        if (
          typeof entry.path === "string" &&
          entry.path !== "" &&
          typeof entry.signedUrl === "string" &&
          entry.signedUrl !== ""
        ) {
          urls[entry.path] = entry.signedUrl;
        }
      }
      return urls;
    },
  });

  return query.data ?? {};
}