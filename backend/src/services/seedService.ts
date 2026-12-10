import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Setting } from '../models/Setting.js';

export async function ensureDefaultAdmin(): Promise<void> {
  const existing = await Admin.findOne({ username: env.adminUsername.toLowerCase() });
  if (!existing) {
    const hashedPassword = await bcrypt.hash(env.adminPassword, 10);
    await Admin.create({
      username: env.adminUsername.toLowerCase(),
      password: hashedPassword,
      role: 'admin',
    });
    console.log(`[Seed] Admin default dibuat: username="${env.adminUsername.toLowerCase()}"`);
  }
}

export async function ensureDefaultSettings(): Promise<void> {
  const existing = await Setting.findOne({ key: 'warung_toc_main' });
  if (!existing) {
    await Setting.create({
      key: 'warung_toc_main',
      storeName: 'Warung TOC',
      tagline: 'Masakan Rumahan Hangat & Minuman Segar',
      description:
        'Pesan langsung tanpa perlu daftar akun. Tulis nama Anda, pilih menu favorit, dan pesanan segera kami siapkan.',
      address: 'Jl. Melati No. 18, Kecamatan Kota',
      openingHours: 'Setiap Hari, 08:00 – 21:00 WIB',
      contactInfo: 'Kasir Warung TOC — Pembayaran & pengambilan langsung di warung',
      isAcceptingOrders: true,
      announcement: '',
    });
    console.log('[Seed] Pengaturan default Warung TOC dibuat.');
  }
}

export async function seedSampleCatalog(): Promise<void> {
  const categoryCount = await Category.countDocuments();
  if (categoryCount > 0) {
    return;
  }

  const [makanan, minuman, camilan] = await Category.insertMany([
    {
      name: 'Makanan Berat',
      description: 'Aneka nasi, mie, dan lauk rumahan hangat',
      isActive: true,
      sortOrder: 1,
    },
    {
      name: 'Minuman',
      description: 'Teh, kopi, dan minuman segar buatan sendiri',
      isActive: true,
      sortOrder: 2,
    },
    {
      name: 'Camilan & Gorengan',
      description: 'Teman santai yang renyah dan hangat',
      isActive: true,
      sortOrder: 3,
    },
  ]);

  await Product.insertMany([
    {
      name: 'Nasi Goreng Spesial TOC',
      description: 'Nasi goreng bumbu ulek khas warung dengan telur mata sapi, suwiran ayam, dan kerupuk.',
      image: '',
      categoryId: makanan._id,
      price: 15000,
      stock: 20,
      lowStockThreshold: 5,
      isActive: true,
    },
    {
      name: 'Mie Goreng Jawa',
      description: 'Mie kuning tumis kecap manis dengan kol, sawi, telur orak-arik, dan taburan bawang goreng.',
      image: '',
      categoryId: makanan._id,
      price: 14000,
      stock: 4,
      lowStockThreshold: 5,
      isActive: true,
    },
    {
      name: 'Nasi Ayam Geprek Sambal Bawang',
      description: 'Ayam goreng tepung renyah digeprek dengan sambal bawang segar, lalapan, dan nasi hangat.',
      image: '',
      categoryId: makanan._id,
      price: 18000,
      stock: 15,
      lowStockThreshold: 5,
      isActive: true,
    },
    {
      name: 'Soto Ayam Lamongan',
      description: 'Kuah kuning gurih dengan suwiran ayam kampung, soun, telur rebus, dan bubuk koya.',
      image: '',
      categoryId: makanan._id,
      price: 16000,
      stock: 0,
      lowStockThreshold: 4,
      isActive: true,
    },
    {
      name: 'Es Teh Manis',
      description: 'Seduhan teh melati pilihan dengan gula asli dan es batu kristal.',
      image: '',
      categoryId: minuman._id,
      price: 5000,
      stock: 30,
      lowStockThreshold: 8,
      isActive: true,
    },
    {
      name: 'Kopi Susu Gula Aren',
      description: 'Racikan kopi robusta pekat dengan susu segar dan sirup gula aren murni.',
      image: '',
      categoryId: minuman._id,
      price: 12000,
      stock: 12,
      lowStockThreshold: 5,
      isActive: true,
    },
    {
      name: 'Es Jeruk Peras',
      description: 'Perasan jeruk segar manis-asam alami, pas dinikmati saat siang hari.',
      image: '',
      categoryId: minuman._id,
      price: 7000,
      stock: 3,
      lowStockThreshold: 5,
      isActive: true,
    },
    {
      name: 'Pisang Goreng Keju',
      description: 'Pisang kepok matang goreng renyah dengan parutan keju dan susu kental manis.',
      image: '',
      categoryId: camilan._id,
      price: 10000,
      stock: 10,
      lowStockThreshold: 4,
      isActive: true,
    },
    {
      name: 'Tahu Crispy Cabai Garam',
      description: 'Potongan tahu pong goreng garing ditumis dengan bawang putih dan cabai rawit.',
      image: '',
      categoryId: camilan._id,
      price: 9000,
      stock: 14,
      lowStockThreshold: 4,
      isActive: true,
    },
  ]);

  console.log('[Seed] Katalog contoh Warung TOC berhasil dibuat.');
}

export async function runAllSeeds(): Promise<void> {
  await ensureDefaultAdmin();
  await ensureDefaultSettings();
  await seedSampleCatalog();
}
