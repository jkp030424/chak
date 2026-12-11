import { BUCKETS, signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

import { PhotoManager } from "./photo-manager";

export default async function PhotosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: photo } = await supabase
    .from("body_photos")
    .select("image_path")
    .maybeSingle();

  const photoUrl = await signedUrl(supabase, BUCKETS.photos, photo?.image_path);

  return <PhotoManager userId={user!.id} photoUrl={photoUrl} />;
}
