import { PrismaClient, UserRole, VehicleType, ServiceType, DiscountType, OrderStatus, PaymentMethod, WalletTxType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding NGOJEKYUK database...");

  const passwordHash = await bcrypt.hash("password123", 10);

  // 1. Tariff Configs
  const tariffs = [
    { serviceType: ServiceType.RIDE_BIKE, baseFare: 6000, perKmFare: 2500, minFare: 8000, surgeMultiplier: 1.0 },
    { serviceType: ServiceType.RIDE_CAR, baseFare: 12000, perKmFare: 4500, minFare: 15000, surgeMultiplier: 1.0 },
    { serviceType: ServiceType.FOOD, baseFare: 5000, perKmFare: 2000, minFare: 7000, surgeMultiplier: 1.0 },
    { serviceType: ServiceType.SEND, baseFare: 8000, perKmFare: 3000, minFare: 10000, surgeMultiplier: 1.0 },
  ];

  for (const t of tariffs) {
    await prisma.tariffConfig.upsert({
      where: { serviceType: t.serviceType },
      update: t,
      create: t,
    });
  }

  // 2. Admin (1)
  const admin = await prisma.user.upsert({
    where: { email: "admin@ngojekyuk.id" },
    update: {},
    create: {
      name: "Admin NgojekYuk",
      email: "admin@ngojekyuk.id",
      phone: "08110000001",
      passwordHash,
      role: UserRole.ADMIN,
      wallet: { create: { balance: 0 } },
    },
  });

  // 3. Customers (3)
  const customerData = [
    { name: "Budi Santoso", email: "budi@ngojekyuk.id", phone: "08121111001", balance: 250000 },
    { name: "Siti Rahma", email: "siti@ngojekyuk.id", phone: "08121111002", balance: 150000 },
    { name: "Andi Wijaya", email: "andi@ngojekyuk.id", phone: "08121111003", balance: 75000 },
  ];

  const customers = [];
  for (const c of customerData) {
    const user = await prisma.user.upsert({
      where: { email: c.email },
      update: {},
      create: {
        name: c.name,
        email: c.email,
        phone: c.phone,
        passwordHash,
        role: UserRole.CUSTOMER,
        wallet: {
          create: {
            balance: c.balance,
            transactions: {
              create: {
                type: WalletTxType.TOPUP,
                amount: c.balance,
                description: "Saldo awal pendaftaran",
              },
            },
          },
        },
      },
      include: { wallet: true },
    });
    customers.push(user);
  }

  // 4. Drivers (5)
  const driverData = [
    {
      name: "Hendri Kusuma",
      email: "driver1@ngojekyuk.id",
      phone: "08132222001",
      licenseNumber: "SIM-C-901234",
      type: VehicleType.BIKE,
      brand: "Honda",
      model: "Vario 160",
      plateNumber: "B 4512 XYZ",
      color: "Hitam Doff",
      lat: -6.1754,
      lng: 106.8272,
      ratingAvg: 4.92,
      totalTrips: 142,
    },
    {
      name: "Agus Pratama",
      email: "driver2@ngojekyuk.id",
      phone: "08132222002",
      licenseNumber: "SIM-C-901235",
      type: VehicleType.BIKE,
      brand: "Yamaha",
      model: "NMAX 155",
      plateNumber: "B 6789 ABC",
      color: "Biru",
      lat: -6.1944,
      lng: 106.8229,
      ratingAvg: 4.88,
      totalTrips: 98,
    },
    {
      name: "Rizky Ramadhan",
      email: "driver3@ngojekyuk.id",
      phone: "08132222003",
      licenseNumber: "SIM-C-901236",
      type: VehicleType.BIKE,
      brand: "Honda",
      model: "Beat Street",
      plateNumber: "B 3321 DEF",
      color: "Silver",
      lat: -6.2088,
      lng: 106.8456,
      ratingAvg: 4.95,
      totalTrips: 210,
    },
    {
      name: "Dedi Kurniawan",
      email: "driver4@ngojekyuk.id",
      phone: "08132222004",
      licenseNumber: "SIM-A-801122",
      type: VehicleType.CAR,
      brand: "Toyota",
      model: "Avanza Veloz",
      plateNumber: "B 1829 GHI",
      color: "Putih Mutiara",
      lat: -6.2146,
      lng: 106.8451,
      ratingAvg: 4.91,
      totalTrips: 165,
    },
    {
      name: "Fajar Nugroho",
      email: "driver5@ngojekyuk.id",
      phone: "08132222005",
      licenseNumber: "SIM-A-801123",
      type: VehicleType.CAR,
      brand: "Honda",
      model: "BR-V",
      plateNumber: "B 2450 JKL",
      color: "Abu-abu Metalik",
      lat: -6.1865,
      lng: 106.8341,
      ratingAvg: 4.85,
      totalTrips: 76,
    },
  ];

  const drivers = [];
  for (const d of driverData) {
    const user = await prisma.user.upsert({
      where: { email: d.email },
      update: {},
      create: {
        name: d.name,
        email: d.email,
        phone: d.phone,
        passwordHash,
        role: UserRole.DRIVER,
        wallet: {
          create: {
            balance: 350000,
            transactions: {
              create: {
                type: WalletTxType.EARNING,
                amount: 350000,
                description: "Pendapatan minggu ini",
              },
            },
          },
        },
        driverProfile: {
          create: {
            licenseNumber: d.licenseNumber,
            isVerified: true,
            isOnline: true,
            currentLat: d.lat,
            currentLng: d.lng,
            ratingAvg: d.ratingAvg,
            totalTrips: d.totalTrips,
            vehicle: {
              create: {
                type: d.type,
                brand: d.brand,
                model: d.model,
                plateNumber: d.plateNumber,
                color: d.color,
                year: 2023,
              },
            },
          },
        },
      },
    });
    drivers.push(user);
  }

  // 5. Merchants (5) + Menu Items
  const merchantsData = [
    {
      name: "Warung Sate Nusantara",
      slug: "warung-sate-nusantara",
      category: "Indonesian",
      description: "Sate ayam & kambing bumbu kacang legendaris sejak 1998.",
      address: "Jl. Sabang No. 24, Menteng, Jakarta Pusat",
      lat: -6.1852,
      lng: 106.8245,
      ratingAvg: 4.9,
      prepTimeMin: 15,
      items: [
        { name: "Sate Ayam 10 Tusuk", description: "Dengan bumbu kacang kental & lontong", price: 32000, category: "Sate" },
        { name: "Sate Kambing Muda 10 Tusuk", description: "Empuk tanpa bau, sambal kecap", price: 48000, category: "Sate" },
        { name: "Tongseng Kambing", description: "Kuah santan rempah hangat", price: 45000, category: "Berkuah" },
        { name: "Es Teh Manis", description: "Segar dingin", price: 7000, category: "Minuman" },
      ],
    },
    {
      name: "Bakmi Gajah Mada Express",
      slug: "bakmi-gajah-mada",
      category: "Mie & Bakso",
      description: "Bakmi ayam jamur pangsit rebus gurih dengan kaldu spesial.",
      address: "Jl. Gajah Mada No. 12, Jakarta Pusat",
      lat: -6.1635,
      lng: 106.8195,
      ratingAvg: 4.8,
      prepTimeMin: 12,
      items: [
        { name: "Bakmi Ayam Spesial", description: "Mie kenyal + topping ayam kecap & pangsit", price: 29000, category: "Mie" },
        { name: "Bakmi Yamin Manis", description: "Mie manis gurih + bakso sapi", price: 31000, category: "Mie" },
        { name: "Pangsit Goreng Isi 5", description: "Renyah dengan saus asam manis", price: 22000, category: "Snack" },
        { name: "Es Jeruk Peras", description: "Jeruk murni segar", price: 12000, category: "Minuman" },
      ],
    },
    {
      name: "Kopi Kenangan Senja",
      slug: "kopi-kenangan-senja",
      category: "Kopi & Minuman",
      description: "Kopi susu gula aren kekinian dan matcha latte premium.",
      address: "Jl. Jenderal Sudirman Kav. 52, Jakarta Selatan",
      lat: -6.2241,
      lng: 106.8098,
      ratingAvg: 4.9,
      prepTimeMin: 8,
      items: [
        { name: "Es Kopi Susu Gula Aren", description: "Double shot espresso + susu segar + aren", price: 24000, category: "Kopi" },
        { name: "Matcha Oat Latte", description: "Uji matcha Jepang dengan oat milk", price: 34000, category: "Non-Kopi" },
        { name: "Croissant Butter", description: "Panggang renyah setiap pagi", price: 26000, category: "Pastry" },
        { name: "Caramel Macchiato", description: "Espresso dengan sirup karamel", price: 32000, category: "Kopi" },
      ],
    },
    {
      name: "Ayam Geprek Juara",
      slug: "ayam-geprek-juara",
      category: "Ayam & Bebek",
      description: "Ayam crispy digeprek sambal bawang pedas level 1-5.",
      address: "Jl. Kebon Sirih No. 45, Jakarta Pusat",
      lat: -6.1831,
      lng: 106.8312,
      ratingAvg: 4.7,
      prepTimeMin: 15,
      items: [
        { name: "Paket Geprek Sambal Bawang", description: "Nasi hangat + ayam crispy + lalapan", price: 25000, category: "Paket" },
        { name: "Paket Geprek Mozarella", description: "Ayam geprek lelehan keju mozarella", price: 33000, category: "Paket" },
        { name: "Kulit Ayam Crispy", description: "Gurih renyah porsi jumbo", price: 15000, category: "Tambahan" },
        { name: "Es Milo", description: "Cokelat malt dingin", price: 12000, category: "Minuman" },
      ],
    },
    {
      name: "Martabak Pecenongan 78",
      slug: "martabak-pecenongan-78",
      category: "Martabak & Dessert",
      description: "Martabak manis tebal lembut dengan topping melimpah.",
      address: "Jl. Pecenongan No. 78, Jakarta Pusat",
      lat: -6.1658,
      lng: 106.8267,
      ratingAvg: 4.9,
      prepTimeMin: 20,
      items: [
        { name: "Martabak Cokelat Keju Kacang", description: "Klasik full mentega Wijsman", price: 65000, category: "Manis" },
        { name: "Martabak Red Velvet Oreo", description: "Cream cheese + remahan Oreo", price: 72000, category: "Manis" },
        { name: "Martabak Telur Spesial 3 Telur", description: "Daging sapi cincang + kuah cuko", price: 60000, category: "Asin" },
      ],
    },
  ];

  for (const m of merchantsData) {
    const existing = await prisma.merchant.findUnique({ where: { slug: m.slug } });
    if (!existing) {
      await prisma.merchant.create({
        data: {
          name: m.name,
          slug: m.slug,
          category: m.category,
          description: m.description,
          address: m.address,
          lat: m.lat,
          lng: m.lng,
          ratingAvg: m.ratingAvg,
          prepTimeMin: m.prepTimeMin,
          menuItems: {
            create: m.items,
          },
        },
      });
    }
  }

  // 6. Promos (5)
  const futureDate = new Date();
  futureDate.setMonth(futureDate.getMonth() + 3);

  const promosData = [
    {
      code: "HEMAT50",
      title: "Diskon 50% RideBike!",
      description: "Potongan 50% hingga Rp10.000 untuk perjalanan RideBike pertama hari ini.",
      discountType: DiscountType.PERCENT,
      discountValue: 50,
      maxDiscount: 10000,
      minOrder: 10000,
      serviceType: ServiceType.RIDE_BIKE,
      expiresAt: futureDate,
    },
    {
      code: "NAIKYUK",
      title: "Hemat Rp12.000 RideCar",
      description: "Perjalanan nyaman naik mobil lebih hemat Rp12.000.",
      discountType: DiscountType.FIXED,
      discountValue: 12000,
      maxDiscount: 12000,
      minOrder: 25000,
      serviceType: ServiceType.RIDE_CAR,
      expiresAt: futureDate,
    },
    {
      code: "MAKANENAK",
      title: "Cashback 30% Food",
      description: "Diskon 30% maks Rp15.000 untuk semua merchant kuliner.",
      discountType: DiscountType.PERCENT,
      discountValue: 30,
      maxDiscount: 15000,
      minOrder: 30000,
      serviceType: ServiceType.FOOD,
      expiresAt: futureDate,
    },
    {
      code: "KIRIMCEPAT",
      title: "Potongan Rp5.000 Kirim Paket",
      description: "Kirim barang dalam kota makin murah pakai NGOJEKYUK Send.",
      discountType: DiscountType.FIXED,
      discountValue: 5000,
      maxDiscount: 5000,
      minOrder: 12000,
      serviceType: ServiceType.SEND,
      expiresAt: futureDate,
    },
    {
      code: "WEEKEND20",
      title: "Diskon 20% Semua Layanan",
      description: "Berlaku untuk Ride, Food, dan Send tanpa batas.",
      discountType: DiscountType.PERCENT,
      discountValue: 20,
      maxDiscount: 15000,
      minOrder: 15000,
      serviceType: null,
      expiresAt: futureDate,
    },
  ];

  for (const p of promosData) {
    await prisma.promo.upsert({
      where: { code: p.code },
      update: {},
      create: p,
    });
  }

  // 7. Sample Completed Order for Budi so history isn't empty
  const existingSample = await prisma.order.findUnique({ where: { orderCode: "NGJ-20260001" } });
  if (!existingSample && customers[0] && drivers[0]) {
    await prisma.order.create({
      data: {
        orderCode: "NGJ-20260001",
        customerId: customers[0].id,
        driverId: drivers[0].id,
        serviceType: ServiceType.RIDE_BIKE,
        status: OrderStatus.COMPLETED,
        paymentMethod: PaymentMethod.WALLET,
        pickupAddress: "Stasiun Gambir, Jakarta Pusat",
        pickupLat: -6.1767,
        pickupLng: 106.8306,
        dropoffAddress: "Grand Indonesia, Thamrin",
        dropoffLat: -6.1952,
        dropoffLng: 106.8209,
        distanceKm: 3.4,
        durationMin: 11,
        baseFare: 6000,
        distanceFare: 8500,
        surgeMultiplier: 1.0,
        discountAmount: 0,
        totalFare: 14500,
        statusLogs: {
          create: [
            { status: OrderStatus.SEARCHING, note: "Mencari driver terdekat" },
            { status: OrderStatus.ACCEPTED, note: "Driver Hendri Kusuma menerima pesanan" },
            { status: OrderStatus.PICKING_UP, note: "Driver menuju lokasi jemput" },
            { status: OrderStatus.IN_PROGRESS, note: "Dalam perjalanan ke tujuan" },
            { status: OrderStatus.COMPLETED, note: "Perjalanan selesai" },
          ],
        },
        rating: {
          create: {
            fromUserId: customers[0].id,
            toUserId: drivers[0].id,
            stars: 5,
            tipAmount: 5000,
            comment: "Driver ramah dan cepat sampai!",
          },
        },
      },
    });
  }

  console.log("Seed completed! Admin:", admin.email);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
