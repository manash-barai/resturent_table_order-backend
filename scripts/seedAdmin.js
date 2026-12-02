import 'dotenv/config';
import dns from 'node:dns';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import Admin from '../models/Admin.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';

dns.setServers(['8.8.8.8', '1.1.1.1']);

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
const initialMenu = [
  {
    name: 'Dosa',
    description: 'Crispy, golden South Indian crepes',
    items: [
      ['Plain Dosa', 'Thin, crisp dosa served with sambar and chutneys.', 60, 25, '/images/masala_dosa.jpg'],
      ['Masala Dosa', 'Golden dosa filled with spiced potato masala.', 90, 38, '/images/masala_dosa.jpg'],
      ['Paneer Dosa', 'Crispy dosa filled with paneer masala.', 140, 70, '/images/masala_dosa.jpg']
    ]
  },
  {
    name: 'Idli',
    description: 'Soft steamed rice cakes',
    items: [
      ['Plain Idli', 'Fluffy steamed idlis served with sambar and chutney.', 40, 15, '/images/idli_sambar.jpg'],
      ['Podi Idli', 'Idli tossed with house podi and a little ghee.', 65, 26, '/images/idli_sambar.jpg']
    ]
  },
  {
    name: 'Vada',
    description: 'Crispy lentil fritters',
    items: [
      ['Medu Vada', 'Crispy lentil fritters served with sambar.', 40, 17, '/images/medu_vada.jpg']
    ]
  },
  {
    name: 'Uttapam',
    description: 'Thick savory pancakes with vegetable toppings',
    items: [
      ['Onion Uttapam', 'Soft uttapam topped with onion and fresh herbs.', 90, 40, '/images/onion_uttapam.jpg']
    ]
  },
  {
    name: 'South Indian Meals',
    description: 'Traditional South Indian meal plates',
    items: [
      ['South Indian Thali', 'A traditional selection of rice, curries, and sides.', 180, 85, '/images/south_indian_thali.jpg']
    ]
  },
  {
    name: 'Beverages & Sweets',
    description: 'Traditional drinks and desserts',
    items: [
      ['Filter Coffee', 'Traditional South Indian filter coffee.', 35, 12, '/images/filter_coffee.jpg']
    ]
  }
];

if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD (at least 12 characters) in .env');
}

try {
  await connectDatabase();
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const password = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const admin = await Admin.findOneAndUpdate(
    { email },
    { $set: { name: ADMIN_NAME.trim(), password, role: 'admin', isActive: true } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  console.log(`Admin ready: ${admin.email}`);

  for (const [sortOrder, categorySeed] of initialMenu.entries()) {
    const category = await Category.findOneAndUpdate(
      { name: categorySeed.name },
      { $setOnInsert: { name: categorySeed.name, description: categorySeed.description, sortOrder, isActive: true } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    for (const [itemSortOrder, item] of categorySeed.items.entries()) {
      const [title, description, sellingPrice, costPrice, image] = item;
      await Product.findOneAndUpdate(
        { categoryId: category._id, title },
        { $setOnInsert: { categoryId: category._id, title, description, sellingPrice, costPrice, image, isAvailable: true, sortOrder: itemSortOrder } },
        { upsert: true, setDefaultsOnInsert: true }
      );
    }
  }
  console.log('Initial categories and menu products are ready');
} finally {
  await mongoose.disconnect();
}
