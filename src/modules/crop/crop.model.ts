import mongoose, { Schema } from "mongoose";

// Master crop list. Only used by the batch module right now (read-only
// validation + copying cropName/category onto a batch).
const cropSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Fruit",
        "Vegetable",
        "Rice & Grain",
        "Fish",
        "Honey & Dairy",
        "Spice",
      ],
    },

    image: {
      type: String,
    },

    season: {
      type: String,
    },

    description: {
      type: String,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

const Crop = mongoose.model("Crop", cropSchema);

export default Crop;
