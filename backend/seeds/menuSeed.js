import dotenv from 'dotenv'
import mongoose from 'mongoose'
import fs from 'fs/promises'
import path from 'path'

import connectDB from '../config/db.js'
import User from '../models/User.js'
import MenuItem from '../models/MenuItem.js'
import { MENU_UPLOADS_DIR } from '../services/imageStorageService.js'

dotenv.config()

const SEED_ITEMS = [
  {
    name: 'Veg Sandwich',
    description: 'Freshly toasted bread layered with cucumber, tomato, potato, and mint chutney.',
    category: 'Snacks',
    price: 40
  },
  {
    name: 'Cheese Sandwich',
    description: 'Grilled sandwich stuffed with melted cheese, bell peppers, and mild spices.',
    category: 'Snacks',
    price: 60
  },
  {
    name: 'Samosa',
    description: 'Crispy golden pastry filled with spiced mashed potatoes and green peas.',
    category: 'Snacks',
    price: 15
  },
  {
    name: 'Vada Pav',
    description: 'Classic Mumbai-style spiced potato fritter served in a soft pav with chutneys.',
    category: 'Snacks',
    price: 20
  },
  {
    name: 'Veg Burger',
    description: 'Crispy vegetable patty with lettuce, tomato, and creamy dressing in a toasted bun.',
    category: 'Snacks',
    price: 50
  },
  {
    name: 'French Fries',
    description: 'Crispy golden potato fries lightly tossed in sea salt.',
    category: 'Snacks',
    price: 45
  },
  {
    name: 'Masala Dosa',
    description: 'Crisp fermented rice crepe filled with spiced potato masala, served with sambhar and chutney.',
    category: 'Main Course',
    price: 60
  },
  {
    name: 'Idli Sambhar',
    description: 'Steamed fluffy rice cakes served hot with lentil sambhar and coconut chutney.',
    category: 'Main Course',
    price: 40
  },
  {
    name: 'Veg Fried Rice',
    description: 'Aromatic wok-tossed basmati rice with mixed garden vegetables and soy seasoning.',
    category: 'Main Course',
    price: 80
  },
  {
    name: 'Paneer Roll',
    description: 'Soft flatbread wrapped around spiced grilled paneer cubes and crunchy onions.',
    category: 'Main Course',
    price: 70
  },
  {
    name: 'Veg Thali',
    description: 'Complete campus meal with dal, seasonal sabzi, chapatis, steamed rice, and salad.',
    category: 'Main Course',
    price: 100
  },
  {
    name: 'Chole Bhature',
    description: 'Spiced chickpea curry paired with two fluffy deep-fried bhature and pickle.',
    category: 'Main Course',
    price: 80
  },
  {
    name: 'Tea',
    description: 'Hot brewed Indian masala chai infused with ginger and cardamom.',
    category: 'Beverages',
    price: 15
  },
  {
    name: 'Cold Coffee',
    description: 'Chilled blended coffee topped with light froth for a refreshing break.',
    category: 'Beverages',
    price: 50
  },
  {
    name: 'Lemon Juice',
    description: 'Freshly squeezed lemon cooler served chilled with a pinch of rock salt.',
    category: 'Beverages',
    price: 30
  },
  {
    name: 'Masala Chaas',
    description: 'Chilled spiced buttermilk tempered with roasted cumin and fresh coriander.',
    category: 'Beverages',
    price: 25
  },
  {
    name: 'Chocolate Brownie',
    description: 'Rich, fudgy baked chocolate brownie square.',
    category: 'Desserts',
    price: 50
  },
  {
    name: 'Ice Cream',
    description: 'Creamy chilled vanilla and chocolate scoop cup.',
    category: 'Desserts',
    price: 40
  }
]

const CATEGORY_PLACEHOLDER_COLORS = {
  Snacks: { bg: '#FEF2F2', accent: '#D32F2F', file: 'snacks.svg' },
  'Main Course': { bg: '#FFF7ED', accent: '#EA580C', file: 'main-course.svg' },
  Beverages: { bg: '#EFF6FF', accent: '#2563EB', file: 'beverages.svg' },
  Desserts: { bg: '#FDF2F8', accent: '#DB2777', file: 'desserts.svg' }
}

const ensurePlaceholderImages = async () => {
  const placeholderDir = path.join(MENU_UPLOADS_DIR, 'placeholders')
  await fs.mkdir(placeholderDir, { recursive: true })

  for (const [category, config] of Object.entries(CATEGORY_PLACEHOLDER_COLORS)) {
    const filePath = path.join(placeholderDir, config.file)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
  <rect width="600" height="400" fill="${config.bg}" />
  <circle cx="300" cy="175" r="64" fill="${config.accent}" fill-opacity="0.14" />
  <circle cx="300" cy="175" r="38" fill="${config.accent}" fill-opacity="0.25" />
  <text x="300" y="280" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="${config.accent}">${category}</text>
  <text x="300" y="310" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="#64748B">Campus Canteen</text>
</svg>`
    await fs.writeFile(filePath, svg, 'utf8')
  }
}

const seedMenu = async () => {
  try {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Menu seed script cannot run in production environment')
    }

    await connectDB()

    const admin = await User.findOne({ role: 'admin', isActive: true })
    if (!admin) {
      throw new Error(
        'No active administrator found. Run "npm run seed:admin" first.'
      )
    }

    await ensurePlaceholderImages()

    let insertedCount = 0
    let skippedCount = 0

    for (const item of SEED_ITEMS) {
      const exists = await MenuItem.findOne({
        name: item.name,
        isActive: true
      })

      if (exists) {
        skippedCount += 1
        continue
      }

      const placeholderFile = CATEGORY_PLACEHOLDER_COLORS[item.category].file

      await MenuItem.create({
        ...item,
        imageUrl: `/uploads/menu/placeholders/${placeholderFile}`,
        isAvailable: true,
        isActive: true,
        createdBy: admin._id,
        updatedBy: admin._id
      })

      insertedCount += 1
    }

    console.log(
      `Menu seeding complete. Inserted: ${insertedCount}, Skipped (already exists): ${skippedCount}`
    )
  } catch (error) {
    console.error('Menu seeding failed:', error.message)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

seedMenu()
