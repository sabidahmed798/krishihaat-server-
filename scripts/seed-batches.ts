/**
 * Demo seed for the Harvest Batches feature.
 *
 * Inserts ~24 open batches (plus 2 non-open ones to prove the API only
 * lists open batches) into the database configured in .env, so the
 * /harvest-batches page has 3 pages of 9 to paginate through.
 *
 * Safe to re-run: only batches owned by the demo operator are replaced,
 * and crops are created only when missing. Nothing else is touched.
 *
 *   npm run seed:batches
 *   npm run seed:batches -- --clean   (removes the demo batches only)
 */
import "dotenv/config";
import mongoose from "mongoose";
import Crop from "../src/modules/crop/crop.model";
import Batch from "../src/modules/batch/batch.model";

const DEMO_OPERATOR = {
  name: "Demo Farmer",
  email: "demo-farmer@krishihaat.test",
  farmName: "KrishiHaat Demo Farm",
};

interface CropSeed {
  name: string;
  category: "Fruit" | "Vegetable" | "Rice & Grain" | "Fish" | "Honey & Dairy" | "Spice";
  season: string;
  description: string;
}

interface BatchSeed {
  crop: string;
  title: string;
  description: string;
  district: string;
  harvestDate: string;
  pricePerKg: number;
  totalKg: number;
  availableKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  imageSeed: string;
  status?: "open" | "dispatched" | "delivered" | "cancelled";
}

const crops: CropSeed[] = [
  { name: "Himsagar Mango", category: "Fruit", season: "Summer", description: "Sweet, fibreless mango from Rajshahi orchards." },
  { name: "Lychee", category: "Fruit", season: "Summer", description: "Juicy aromatic lychee from the northern orchards." },
  { name: "Sabri Banana", category: "Fruit", season: "All year", description: "Sweet dessert banana grown in Chattogram." },
  { name: "Guava", category: "Fruit", season: "Autumn", description: "Crisp guava from the Jashore guava belt." },
  { name: "Coconut", category: "Fruit", season: "All year", description: "Tender and mature coconut from coastal farms." },
  { name: "Kataribhog Rice", category: "Rice & Grain", season: "Winter", description: "Aromatic traditional rice from Bogura." },
  { name: "Balam Rice", category: "Rice & Grain", season: "Winter", description: "Sun-dried aromatic rice from Rangpur." },
  { name: "Onion", category: "Vegetable", season: "Spring", description: "High-land storage grade onion." },
  { name: "Cauliflower", category: "Vegetable", season: "Winter", description: "Fresh winter cauliflower." },
  { name: "Pumpkin", category: "Vegetable", season: "Autumn", description: "Field-fresh pumpkin." },
  { name: "Hilsa", category: "Fish", season: "Monsoon", description: "River hilsa, cleaned and iced." },
  { name: "Rohu", category: "Fish", season: "All year", description: "Fresh pond-raised rohu." },
  { name: "White Prawn", category: "Fish", season: "Summer", description: "Export grade bagda prawn." },
  { name: "Mrigel", category: "Fish", season: "All year", description: "Pond-raised mrigel carp." },
  { name: "Raw Honey", category: "Honey & Dairy", season: "Spring", description: "Raw forest honey, unheated." },
  { name: "Date Palm Molasses", category: "Honey & Dairy", season: "Winter", description: "Traditional date palm gur." },
  { name: "Turmeric", category: "Spice", season: "Winter", description: "Cured high-curcumin turmeric." },
  { name: "Green Chilli", category: "Spice", season: "Summer", description: "Hot grade green chilli." },
  { name: "Ginger", category: "Spice", season: "Winter", description: "Cured ginger." },
  { name: "Sunflower", category: "Spice", season: "Spring", description: "Oil grade sunflower seed." },
];

const batches: BatchSeed[] = [
  { crop: "Himsagar Mango", title: "Rajshahi Himsagar Mango, early harvest", description: "Fibreless Himsagar from Bagha orchards, picked tree-ripe.", district: "Rajshahi", harvestDate: "2027-06-10", pricePerKg: 240, totalKg: 2000, availableKg: 1240, minOrderKg: 10, deliveryCharge: 120, imageSeed: "mango-1" },
  { crop: "Himsagar Mango", title: "Bagha Himsagar Mango, first pick", description: "The earliest picking of the season from Bagha upazila.", district: "Rajshahi", harvestDate: "2027-06-05", pricePerKg: 235, totalKg: 1500, availableKg: 1500, minOrderKg: 10, deliveryCharge: 120, imageSeed: "mango-2" },
  { crop: "Lychee", title: "Dinajpur Bombay Lychee", description: "Tree-ripe Bombay lychee from Dinajpur gardens.", district: "Dinajpur", harvestDate: "2027-05-20", pricePerKg: 320, totalKg: 800, availableKg: 540, minOrderKg: 5, deliveryCharge: 100, imageSeed: "lychee-1" },
  { crop: "Lychee", title: "Dinajpur Sweet Lychee, bulk lot", description: "Large uniform lot, cool-chain delivered.", district: "Dinajpur", harvestDate: "2027-05-18", pricePerKg: 290, totalKg: 1200, availableKg: 960, minOrderKg: 5, deliveryCharge: 100, imageSeed: "lychee-2" },
  { crop: "Kataribhog Rice", title: "Bogura Kataribhog Aromatic Rice", description: "Traditional aromatic Kataribhog, sun dried.", district: "Bogura", harvestDate: "2027-04-15", pricePerKg: 135, totalKg: 2400, availableKg: 1860, minOrderKg: 20, deliveryCharge: 80, imageSeed: "rice-1" },
  { crop: "Balam Rice", title: "Rangpur Balam Sun-Dried Rice", description: "Fragrant Balam rice from Rangpur fields.", district: "Rangpur", harvestDate: "2027-04-20", pricePerKg: 110, totalKg: 4100, availableKg: 4100, minOrderKg: 25, deliveryCharge: 90, imageSeed: "rice-2" },
  { crop: "Kataribhog Rice", title: "Tangail Aromatic Kataribhog", description: "Aromatic Kataribhog grown along the old Brahmaputra belt.", district: "Tangail", harvestDate: "2027-04-25", pricePerKg: 128, totalKg: 1800, availableKg: 1420, minOrderKg: 20, deliveryCharge: 85, imageSeed: "rice-3" },
  { crop: "Onion", title: "Faridpur High-Land Onion", description: "Storage grade onion from Faridpur high lands.", district: "Faridpur", harvestDate: "2027-03-10", pricePerKg: 75, totalKg: 5200, availableKg: 3900, minOrderKg: 50, deliveryCharge: 60, imageSeed: "onion-1" },
  { crop: "Cauliflower", title: "Paba Shibganj Cauliflower", description: "Winter cauliflower head, harvested to order.", district: "Rajshahi", harvestDate: "2027-01-25", pricePerKg: 45, totalKg: 2900, availableKg: 2900, minOrderKg: 20, deliveryCharge: 70, imageSeed: "cauliflower-1" },
  { crop: "Hilsa", title: "Padma River Hilsa, iced", description: "Fresh river hilsa cleaned and packed on ice.", district: "Cumilla", harvestDate: "2027-05-15", pricePerKg: 1400, totalKg: 210, availableKg: 95, minOrderKg: 5, deliveryCharge: 150, imageSeed: "hilsa-1" },
  { crop: "Rohu", title: "Kirtankhola Pond Rohu", description: "Freshwater rohu from Barishal pond farms.", district: "Barishal", harvestDate: "2027-04-02", pricePerKg: 480, totalKg: 320, availableKg: 320, minOrderKg: 10, deliveryCharge: 90, imageSeed: "rohu-1" },
  { crop: "Raw Honey", title: "Srimangal Forest Raw Honey", description: "Unheated raw honey from Srimangal tea gardens.", district: "Sylhet", harvestDate: "2027-03-20", pricePerKg: 520, totalKg: 60, availableKg: 24, minOrderKg: 2, deliveryCharge: 80, imageSeed: "honey-1" },
  { crop: "Raw Honey", title: "Sundarbans Wild Khairata Honey", description: "Wild honey collected by traditional honey gatherers.", district: "Khulna", harvestDate: "2027-03-05", pricePerKg: 470, totalKg: 85, availableKg: 85, minOrderKg: 2, deliveryCharge: 90, imageSeed: "honey-2" },
  { crop: "Turmeric", title: "Bogura Sundarganj Turmeric", description: "Cured high-curcumin turmeric finger.", district: "Bogura", harvestDate: "2027-04-28", pricePerKg: 320, totalKg: 540, availableKg: 420, minOrderKg: 10, deliveryCharge: 70, imageSeed: "turmeric-1" },
  { crop: "Green Chilli", title: "Sylhet Green Chilli", description: "Hot grade green chilli, picked at colour break.", district: "Sylhet", harvestDate: "2027-02-14", pricePerKg: 180, totalKg: 430, availableKg: 430, minOrderKg: 10, deliveryCharge: 60, imageSeed: "chilli-1" },
  { crop: "Date Palm Molasses", title: "Jashore Date Palm Gur", description: "Traditional date palm molasses, set in clay pots.", district: "Jashore", harvestDate: "2027-02-01", pricePerKg: 340, totalKg: 260, availableKg: 140, minOrderKg: 5, deliveryCharge: 80, imageSeed: "gur-1" },
  { crop: "Sabri Banana", title: "Hathazari Sabri Banana", description: "Fair trade Sabri banana from Hathazari hills.", district: "Chattogram", harvestDate: "2027-03-18", pricePerKg: 55, totalKg: 2600, availableKg: 2600, minOrderKg: 20, deliveryCharge: 100, imageSeed: "banana-1" },
  { crop: "Guava", title: "Jashore Khulna Guava Belt", description: "Crisp guava from the famous Jashore guava belt.", district: "Jashore", harvestDate: "2027-02-20", pricePerKg: 140, totalKg: 950, availableKg: 610, minOrderKg: 10, deliveryCharge: 70, imageSeed: "guava-1" },
  { crop: "Pumpkin", title: "Cumilla Daudkandi Pumpkin", description: "Field-fresh pumpkin, vine cut.", district: "Cumilla", harvestDate: "2027-01-30", pricePerKg: 38, totalKg: 4400, availableKg: 4400, minOrderKg: 25, deliveryCharge: 65, imageSeed: "pumpkin-1" },
  { crop: "White Prawn", title: "Khulna Dacope Bagda Prawn", description: "Export grade bagda prawn from Dacope ghers.", district: "Khulna", harvestDate: "2027-05-02", pricePerKg: 1150, totalKg: 180, availableKg: 0, minOrderKg: 5, deliveryCharge: 150, imageSeed: "prawn-1" },
  { crop: "Mrigel", title: "Mymensingh Bhaluka Mrigel", description: "Pond-raised mrigel carp from Bhaluka.", district: "Mymensingh", harvestDate: "2027-04-10", pricePerKg: 410, totalKg: 340, availableKg: 160, minOrderKg: 10, deliveryCharge: 85, imageSeed: "mrigel-1" },
  { crop: "Ginger", title: "Rangpur Cured Ginger", description: "Cured ginger finger, ready for the kitchen.", district: "Rangpur", harvestDate: "2027-03-28", pricePerKg: 290, totalKg: 610, availableKg: 610, minOrderKg: 10, deliveryCharge: 75, imageSeed: "ginger-1" },
  { crop: "Coconut", title: "Barishal Coastal Coconut", description: "Tender coastal coconut, husked on request.", district: "Barishal", harvestDate: "2027-04-25", pricePerKg: 65, totalKg: 3100, availableKg: 0, minOrderKg: 20, deliveryCharge: 110, imageSeed: "coconut-1" },
  { crop: "Sunflower", title: "Rangpur Sunflower Oil Seed", description: "Oil grade sunflower seed, low moisture.", district: "Rangpur", harvestDate: "2027-04-05", pricePerKg: 155, totalKg: 1250, availableKg: 890, minOrderKg: 15, deliveryCharge: 80, imageSeed: "sunflower-1" },
  // Not "open": these prove the public API only lists open batches.
  { crop: "Onion", title: "Tangail Onion, already dispatched", description: "This lot has moved on to delivery.", district: "Tangail", harvestDate: "2027-03-02", pricePerKg: 72, totalKg: 2000, availableKg: 0, minOrderKg: 50, deliveryCharge: 60, imageSeed: "onion-2", status: "dispatched" },
  { crop: "Rohu", title: "Jashore Rohu, cancelled lot", description: "Harvest failed, batch cancelled.", district: "Jashore", harvestDate: "2027-03-15", pricePerKg: 395, totalKg: 250, availableKg: 250, minOrderKg: 10, deliveryCharge: 85, imageSeed: "rohu-2", status: "cancelled" },
];

async function main() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is not set - check the server .env file");
  }

  if (process.argv.includes("--clean")) {
    const result = await Batch.deleteMany({
      operatorEmail: DEMO_OPERATOR.email,
    });
    console.log(`Removed ${result.deletedCount} demo batches.`);
    return;
  }

  await mongoose.connect(uri);
  console.log(`Connected to ${mongoose.connection.name}`);

  // Crops are the master list - create only the ones that are missing.
  const cropIds = new Map<string, mongoose.Types.ObjectId>();

  for (const crop of crops) {
    const doc = await Crop.findOneAndUpdate(
      { name: crop.name },
      { $setOnInsert: { ...crop, isActive: true } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    cropIds.set(crop.name, doc._id as mongoose.Types.ObjectId);
  }
  console.log(`Ensured ${crops.length} crops exist.`);

  // Replace only our own demo batches so re-runs never duplicate.
  const removed = await Batch.deleteMany({
    operatorEmail: DEMO_OPERATOR.email,
  });

  const docs = batches.map((batch) => {
    const crop = crops.find((entry) => entry.name === batch.crop);

    if (!crop) {
      throw new Error(`Batch "${batch.title}" references unknown crop "${batch.crop}"`);
    }

    const { imageSeed, status, ...rest } = batch;

    return {
      ...rest,
      image: `https://picsum.photos/seed/krishihaat-${imageSeed}/640/420`,
      cropId: cropIds.get(batch.crop),
      cropName: crop.name,
      category: crop.category,
      status: status ?? "open",
      operatorName: DEMO_OPERATOR.name,
      operatorEmail: DEMO_OPERATOR.email,
      farmName: DEMO_OPERATOR.farmName,
    };
  });

  const inserted = await Batch.insertMany(docs);
  const openCount = await Batch.countDocuments({ status: "open" });

  console.log(
    `Seeded ${inserted.length} batches (replaced ${removed.deletedCount} previous demo batches).`
  );
  console.log(`Open batches available on /harvest-batches: ${openCount}.`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
