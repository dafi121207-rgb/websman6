import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_CONTENT_TAG } from "@/lib/public-data";

// Halaman publik memakai cache data dan cache CDN. Setelah konten diubah, segarkan keduanya.
export function revalidatePublicContent() {
  revalidateTag(PUBLIC_CONTENT_TAG);
  revalidatePath("/");
  revalidatePath("/modul");
  revalidatePath("/berita");
  revalidatePath("/profil-sekolah");
}
