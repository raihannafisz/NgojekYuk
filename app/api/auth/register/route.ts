import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";
import { UserRole, VehicleType } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const email = data.email.toLowerCase().trim();

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { phone: data.phone }],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Email atau nomor HP sudah terdaftar" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email,
        phone: data.phone,
        passwordHash,
        role: data.role as UserRole,
        wallet: {
          create: {
            balance: data.role === "CUSTOMER" ? 50000 : 0,
          },
        },
        ...(data.role === "DRIVER"
          ? {
              driverProfile: {
                create: {
                  licenseNumber: data.licenseNumber || "SIM-PENDING",
                  isVerified: false,
                  isOnline: false,
                  vehicle: {
                    create: {
                      type: (data.vehicleType as VehicleType) || "BIKE",
                      brand: data.vehicleBrand || "Honda",
                      model: data.vehicleModel || "Vario",
                      plateNumber:
                        data.plateNumber ||
                        `B ${Math.floor(1000 + Math.random() * 9000)} YK`,
                      color: data.vehicleColor || "Hitam",
                    },
                  },
                },
              },
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}
