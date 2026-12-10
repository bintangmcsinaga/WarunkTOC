import mongoose, { Schema, Document } from 'mongoose';

export interface ISetting extends Document {
  key: string;
  storeName: string;
  tagline: string;
  description: string;
  address: string;
  openingHours: string;
  contactInfo: string;
  isAcceptingOrders: boolean;
  announcement: string;
  updatedAt: Date;
}

const settingSchema = new Schema<ISetting>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'warung_toc_main',
    },
    storeName: {
      type: String,
      default: 'Warung TOC',
      trim: true,
    },
    tagline: {
      type: String,
      default: 'Masakan Hangat & Minuman Segar, Pesan Cepat Tanpa Ribet',
      trim: true,
    },
    description: {
      type: String,
      default:
        'Menu rumahan favorit dengan bahan segar harian. Pilih menu, tulis nama Anda, dan pesanan langsung kami siapkan.',
      trim: true,
    },
    address: {
      type: String,
      default: 'Jl. Melati No. 18, Kecamatan Kota',
      trim: true,
    },
    openingHours: {
      type: String,
      default: 'Setiap Hari, 08:00 – 21:00 WIB',
      trim: true,
    },
    contactInfo: {
      type: String,
      default: 'Kasir Warung TOC (Ambil langsung di konter)',
      trim: true,
    },
    isAcceptingOrders: {
      type: Boolean,
      default: true,
    },
    announcement: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'settings',
  }
);

export const Setting = mongoose.model<ISetting>('Setting', settingSchema);
