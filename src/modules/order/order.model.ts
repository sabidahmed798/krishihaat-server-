import mongoose, { Schema } from "mongoose";

// A buyer's pre-order of N kg from one batch.
// Created by the order/payment flow; the batch module reads and cascades
// status changes onto these records.
const orderSchema = new Schema(
  {
    batchId: {
      type: Schema.Types.ObjectId,
      ref: "Batch",
      required: true,
    },

    batchTitle: {
      type: String,
      required: true,
    },

    cropName: {
      type: String,
      required: true,
    },

    image: {
      type: String,
    },

    harvestDate: {
      type: Date,
    },

    operatorEmail: {
      type: String,
      required: true,
    },

    farmName: {
      type: String,
    },

    buyerName: {
      type: String,
      required: true,
    },

    buyerEmail: {
      type: String,
      required: true,
    },

    buyerPhone: {
      type: String,
      required: true,
    },

    deliveryAddress: {
      type: String,
      required: true,
    },

    deliveryDistrict: {
      type: String,
      required: true,
    },

    quantityKg: {
      type: Number,
      required: true,
      min: 1,
    },

    pricePerKg: {
      type: Number,
      required: true,
      min: 1,
    },

    deliveryCharge: {
      type: Number,
      required: true,
      min: 0,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "dispatched",
        "delivered",
        "failed",
        "cancelled",
      ],
      default: "pending",
    },

    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "refund_pending"],
      default: "unpaid",
    },

    tranId: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
