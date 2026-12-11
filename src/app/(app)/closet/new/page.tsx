import { backgroundRemovalConfigured } from "@/lib/bg";
import { createClient } from "@/lib/supabase/server";

import { GarmentForm } from "./garment-form";

export default async function NewGarmentPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <GarmentForm
      userId={user!.id}
      backgroundRemovalAvailable={backgroundRemovalConfigured()}
    />
  );
}
