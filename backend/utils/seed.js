import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Product from '../models/Product.js';
import User from '../models/User.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const SAMPLE_PRODUCTS = [
  {
    name: 'AeroSound ANC Wireless Headphones',
    description:
      'Active noise-canceling over-ear Bluetooth 5.3 headphones with 40-hour battery life, multipoint pairing, and memory foam ear cushions.',
    category: 'Electronics',
    price: 3999,
    originalPrice: 5499,
    image: '/images/products/headphones.svg',
    rating: 4.8,
    stock: 24,
    isFeatured: true,
  },
  {
    name: 'PulseView 4K Smart Streaming Hub',
    description:
      'Ultra-HD 4K HDR10+ media streamer with Dolby Atmos audio support, dual-band Wi-Fi 6, and voice-enabled remote control.',
    category: 'Electronics',
    price: 2999,
    originalPrice: 3999,
    image: '/images/products/streaming-hub.svg',
    rating: 4.5,
    stock: 4,
    isFeatured: false,
  },
  {
    name: 'NovaPhone X15 Pro 5G (256GB)',
    description:
      '6.7-inch 120Hz AMOLED display, flagship octa-core processor, 50MP triple OIS camera array, and 67W fast charging.',
    category: 'Mobiles',
    price: 54999,
    originalPrice: 64999,
    image: '/images/products/smartphone-pro.svg',
    rating: 4.9,
    stock: 18,
    isFeatured: true,
  },
  {
    name: 'NovaPhone Lite 5G (128GB)',
    description:
      'Sleek 6.5-inch FHD+ 90Hz smartphone with 5000mAh all-day battery, clean Android experience, and dual SIM 5G connectivity.',
    category: 'Mobiles',
    price: 19999,
    originalPrice: 24999,
    image: '/images/products/smartphone-lite.svg',
    rating: 4.4,
    stock: 30,
    isFeatured: false,
  },
  {
    name: 'ZenBook Ultra 14 OLED Laptop',
    description:
      '14-inch 2.8K OLED creator laptop powered by 16GB LPDDR5 RAM, 1TB NVMe SSD, aluminum chassis, and Thunderbolt 4 ports.',
    category: 'Laptops',
    price: 79990,
    originalPrice: 94990,
    image: '/images/products/laptop-oled.svg',
    rating: 4.9,
    stock: 11,
    isFeatured: true,
  },
  {
    name: 'WorkMate 15 Business Notebook',
    description:
      'Reliable 15.6-inch anti-glare Full HD laptop with 16GB RAM, 512GB SSD, backlit keyboard, and fingerprint reader.',
    category: 'Laptops',
    price: 49990,
    originalPrice: 58990,
    image: '/images/products/laptop-business.svg',
    rating: 4.6,
    stock: 3,
    isFeatured: false,
  },
  {
    name: 'Urban Classic Cotton Trench Jacket',
    description:
      'Tailored water-repellent organic cotton jacket with breathable twill lining, storm flap, and side welt pockets.',
    category: 'Fashion',
    price: 2499,
    originalPrice: 3999,
    image: '/images/products/jacket.svg',
    rating: 4.7,
    stock: 22,
    isFeatured: true,
  },
  {
    name: 'Essential Merino Knit Crewneck',
    description:
      'Ultra-soft 100% fine merino wool sweater engineered for all-season layering with pill-resistant rib-knit cuffs.',
    category: 'Fashion',
    price: 1799,
    originalPrice: 2499,
    image: '/images/products/sweater.svg',
    rating: 4.5,
    stock: 35,
    isFeatured: false,
  },
  {
    name: 'Velocity Cloud Running Shoes',
    description:
      'Lightweight engineered-mesh running sneakers with responsive dual-density foam midsole and high-traction rubber outsole.',
    category: 'Shoes',
    price: 2999,
    originalPrice: 4499,
    image: '/images/products/running-shoes.svg',
    rating: 4.8,
    stock: 19,
    isFeatured: true,
  },
  {
    name: 'Courtline Minimalist Leather Sneakers',
    description:
      'Everyday low-top full-grain leather sneakers featuring cushioned Ortholite insoles and stitched cup-sole durability.',
    category: 'Shoes',
    price: 2499,
    originalPrice: 3499,
    image: '/images/products/leather-sneakers.svg',
    rating: 4.6,
    stock: 4,
    isFeatured: false,
  },
  {
    name: 'PureAir HEPA-13 Smart Air Purifier',
    description:
      'True HEPA-13 filtration capturing 99.97% of dust, pollen, and smoke for rooms up to 500 sq ft with whisper-quiet sleep mode.',
    category: 'Home Appliances',
    price: 8999,
    originalPrice: 11999,
    image: '/images/products/air-purifier.svg',
    rating: 4.7,
    stock: 15,
    isFeatured: true,
  },
  {
    name: 'BaristaFlow Digital Espresso Maker',
    description:
      '15-bar pressure espresso and cappuccino machine with PID temperature control, stainless steam wand, and 1.5L removable tank.',
    category: 'Home Appliances',
    price: 14999,
    originalPrice: 18999,
    image: '/images/products/espresso-maker.svg',
    rating: 4.8,
    stock: 9,
    isFeatured: false,
  },
  {
    name: 'ChronoFit Pro AMOLED Smartwatch',
    description:
      'GPS fitness & health smartwatch with 1.43-inch AMOLED display, SpO2 monitoring, 14-day battery, and 5ATM water resistance.',
    category: 'Accessories',
    price: 4499,
    originalPrice: 6499,
    image: '/images/products/smartwatch.svg',
    rating: 4.7,
    stock: 27,
    isFeatured: true,
  },
  {
    name: 'Nomad Tech Backpack (24L)',
    description:
      'Weather-resistant travel & work backpack with padded 16-inch laptop compartment, hidden passport pocket, and USB pass-through.',
    category: 'Accessories',
    price: 1899,
    originalPrice: 2799,
    image: '/images/products/backpack.svg',
    rating: 4.8,
    stock: 20,
    isFeatured: true,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    const existingCount = await Product.countDocuments();
    if (existingCount === 0) {
      await Product.insertMany(SAMPLE_PRODUCTS);
      console.log(`Seeded ${SAMPLE_PRODUCTS.length} sample products.`);
    } else {
      console.log(`Products already exist (${existingCount} found); skipped product seed.`);
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminName = process.env.ADMIN_NAME?.trim() || 'Store Admin';

    if (adminEmail && adminPassword) {
      let admin = await User.findOne({ email: adminEmail }).select('+password');
      if (!admin) {
        admin = await User.create({
          name: adminName,
          email: adminEmail,
          password: adminPassword,
          role: 'ADMIN',
          isActive: true,
        });
        console.log(`Created initial admin account: ${admin.email}`);
      } else {
        admin.role = 'ADMIN';
        admin.isActive = true;
        await admin.save({ validateBeforeSave: false });
        console.log(`Ensured ADMIN role for existing user: ${admin.email}`);
      }
    } else {
      console.log(
        'Skipped admin user creation: set ADMIN_EMAIL and ADMIN_PASSWORD in your environment to create the initial admin safely.'
      );
    }
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase();
