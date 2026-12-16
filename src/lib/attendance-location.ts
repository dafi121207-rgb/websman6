import { z } from "zod";

export const LocationSchema = z.object({
  name: z.string().trim().min(1, "Nama tempat wajib diisi.").max(120, "Nama tempat maksimal 120 karakter."),
  address: z.string().trim().max(240, "Alamat maksimal 240 karakter.").nullable().optional(),
  latitude: z.number().finite().min(-90, "Lintang tidak valid.").max(90, "Lintang tidak valid."),
  longitude: z.number().finite().min(-180, "Bujur tidak valid.").max(180, "Bujur tidak valid."),
  radiusMeters: z
    .number()
    .finite()
    .min(10, "Radius minimal 10 meter.")
    .max(5000, "Radius maksimal 5.000 meter."),
});
