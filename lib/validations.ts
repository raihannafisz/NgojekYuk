import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter"),
  email: z.string().email("Format email tidak valid"),
  phone: z.string().min(10, "Nomor HP minimal 10 digit").max(15),
  password: z.string().min(6, "Password minimal 6 karakter"),
  role: z.enum(["CUSTOMER", "DRIVER"]).default("CUSTOMER"),
  // Optional driver fields
  licenseNumber: z.string().optional(),
  vehicleType: z.enum(["BIKE", "CAR"]).optional(),
  vehicleBrand: z.string().optional(),
  vehicleModel: z.string().optional(),
  plateNumber: z.string().optional(),
  vehicleColor: z.string().optional(),
});

export const createOrderSchema = z.object({
  serviceType: z.enum(["RIDE_BIKE", "RIDE_CAR", "FOOD", "SEND"]),
  paymentMethod: z.enum(["CASH", "WALLET"]),
  pickupAddress: z.string().min(3),
  pickupLat: z.number(),
  pickupLng: z.number(),
  dropoffAddress: z.string().min(3),
  dropoffLat: z.number(),
  dropoffLng: z.number(),
  distanceKm: z.number().nonnegative(),
  durationMin: z.number().int().nonnegative(),
  promoCode: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  packageDetails: z.string().optional().nullable(),
  routeGeometry: z.string().optional().nullable(),
  merchantId: z.string().optional().nullable(),
  isSimulated: z.boolean().optional().default(true),
  items: z
    .array(
      z.object({
        menuItemId: z.string(),
        quantity: z.number().int().positive(),
        notes: z.string().optional(),
      })
    )
    .optional(),
});

export const topupSchema = z.object({
  amount: z.number().int().min(10000, "Minimal top up Rp 10.000").max(10000000),
  method: z.string().optional().default("Virtual Account"),
});

export const ratingSchema = z.object({
  orderId: z.string(),
  stars: z.number().int().min(1).max(5),
  tipAmount: z.number().int().min(0).max(500000).default(0),
  comment: z.string().max(500).optional(),
});

export const chatMessageSchema = z.object({
  message: z.string().min(1, "Pesan tidak boleh kosong").max(500),
});
