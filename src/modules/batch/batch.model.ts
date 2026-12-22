
import mongoose, { Schema } from "mongoose";

const batchSchema = new Schema(
  {
    cropId: {
      type: Schema.Types.ObjectId,
      ref: "Crop",
      required: true,
    },

    cropName: {
      type: String,
      required: true,
    },

    category: {
      type: String,
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
    },

    image: {
      type: String,
      required: true,
    },

    district: {
      type: String,
      required: true,
    },

    harvestDate: {
      type: Date,
      required: true,
    },

    totalKg: {
      type: Number,
      required: true,
      min: 1,
    },

    availableKg: {
      type: Number,
      required: true,
      min: 0,
    },

    pricePerKg: {
      type: Number,
      required: true,
      min: 1,
    },

    minOrderKg: {
      type: Number,
      required: true,
      min: 1,
    },

    deliveryCharge: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["open", "dispatched", "delivered", "cancelled"],
      default: "open",
    },

    operatorName: {
      type: String,
      required: true,
    },

    operatorEmail: {
      type: String,
      required: true,
    },

    farmName: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

const Batch = mongoose.model("Batch", batchSchema);

export default Batch;
