import mongoose from "mongoose";
import Batch from "./batch.model";
import Crop from "../crop/crop.model";
import Order from "../order/order.model";
import { OperatorUser } from "../../middlewares/verifyOperator";

interface BatchQuery {
  search?: string;
  category?: string;
  district?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

// Fields an operator may send when creating or editing a batch.
// cropName / category / operator* / status / availableKg are never taken
// from the request body - they are derived on the server.
const EDITABLE_FIELDS = [
  "title",
  "description",
  "image",
  "district",
  "harvestDate",
  "totalKg",
  "pricePerKg",
  "minOrderKg",
  "deliveryCharge",
] as const;

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const requireString = (value: unknown, label: string): string => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${label} is required`);
  }
  return value.trim();
};

const requirePositive = (value: unknown, label: string): number => {
  const num = Number(value);

  if (value === undefined || value === null || value === "" || !Number.isFinite(num) || num <= 0) {
    throw new Error(`${label} must be a positive number`);
  }

  return num;
};

const requireCharge = (value: unknown): number => {
  const num = Number(value);

  if (value === undefined || value === null || value === "" || !Number.isFinite(num) || num < 0) {
    throw new Error("Delivery charge must be 0 or more");
  }

  return num;
};

const requireFutureDate = (value: unknown, label: string): Date => {
  const date = new Date(value as string | number | Date);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`A valid ${label} is required`);
  }

  if (date.getTime() <= Date.now()) {
    throw new Error(`${label} must be a future date`);
  }

  return date;
};

const createBatch = async (
  payload: Record<string, unknown>,
  operator: OperatorUser
) => {
  if (!operator.email) {
    throw new Error("Operator identity is missing");
  }

  if (!operator.farmName) {
    throw new Error("Your profile has no farm / group name");
  }

  // Only batches built from an existing, active crop are allowed.
  const cropId = payload.cropId;

  if (!cropId || !mongoose.Types.ObjectId.isValid(String(cropId))) {
    throw new Error("A valid crop is required");
  }

  const crop = await Crop.findById(cropId);

  if (!crop) {
    throw new Error("Crop not found");
  }

  if (!crop.isActive) {
    throw new Error("Inactive crops cannot be used for new batches");
  }

  // Whitelist the editable fields, then validate them.
  const data: Record<string, unknown> = {};

  for (const field of EDITABLE_FIELDS) {
    if (payload[field] !== undefined) {
      data[field] = payload[field];
    }
  }

  requireString(data.title, "Title");
  requireString(data.description, "Description");
  requireString(data.image, "Image");
  requireString(data.district, "District");

  const totalKg = requirePositive(data.totalKg, "Total kg");
  const pricePerKg = requirePositive(data.pricePerKg, "Price per kg");
  const minOrderKg = requirePositive(data.minOrderKg, "Minimum order");
  const deliveryCharge = requireCharge(data.deliveryCharge);
  const harvestDate = requireFutureDate(data.harvestDate, "Harvest date");

  if (minOrderKg > totalKg) {
    throw new Error("Minimum order cannot be more than total kg");
  }

  const batch = await Batch.create({
    ...data,
    harvestDate,
    totalKg,
    pricePerKg,
    minOrderKg,
    deliveryCharge,

    // Copied from the crop.
    cropId: crop._id,
    cropName: crop.name,
    category: crop.category,

    // Copied from the logged-in operator (session), not from the body.
    operatorName: operator.name,
    operatorEmail: operator.email,
    farmName: operator.farmName,

    status: "open",
    availableKg: totalKg,
  });

  return batch;
};

const getAllBatches = async (query: BatchQuery) => {
  const {
    search,
    category,
    district,
    sort,
    page = 1,
    limit = 9,
  } = query;

  const filter: Record<string, unknown> = {
    status: "open",
  };

  if (search) {
    const regex = { $regex: escapeRegex(search), $options: "i" };

    filter.$or = [{ title: regex }, { cropName: regex }];
  }

  if (category) {
    filter.category = category;
  }

  if (district) {
    filter.district = district;
  }

  const currentPage = Math.max(1, Number(page) || 1);
  const currentLimit = Math.min(50, Math.max(1, Number(limit) || 9));

  let sortBy: Record<string, 1 | -1> = {
    createdAt: -1,
  };

  if (sort === "price-asc") {
    sortBy = { pricePerKg: 1 };
  } else if (sort === "price-desc") {
    sortBy = { pricePerKg: -1 };
  } else if (sort === "harvest-asc") {
    sortBy = { harvestDate: 1 };
  }

  const [batches, total] = await Promise.all([
    Batch.find(filter)
      .sort(sortBy)
      .skip((currentPage - 1) * currentLimit)
      .limit(currentLimit),

    Batch.countDocuments(filter),
  ]);

  return {
    batches,
    total,
    page: currentPage,
    totalPages: Math.ceil(total / currentLimit),
  };
};

const getSingleBatch = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const batch = await Batch.findById(id);

  if (!batch) {
    throw new Error("Batch not found");
  }

  return batch;
};

const getOperatorBatches = async (email: string) => {
  return await Batch.find({
    operatorEmail: email,
  }).sort({ createdAt: -1 });
};

// The buyer list of one batch, with a summary for the top of the page.
const getBatchOrders = async (id: string, email: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const batch = await Batch.findOne({
    _id: id,
    operatorEmail: email,
  });

  if (!batch) {
    throw new Error("Batch not found");
  }

  const orders = await Order.find({ batchId: batch._id }).sort({
    createdAt: -1,
  });

  const [summary] = await Order.aggregate([
    { $match: { batchId: batch._id } },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalKgSold: {
          $sum: {
            $cond: [
              { $in: ["$status", ["confirmed", "dispatched", "delivered"]] },
              "$quantityKg",
              0,
            ],
          },
        },
        revenue: {
          $sum: {
            $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0],
          },
        },
      },
    },
  ]);

  return {
    batch,
    orders,
    summary: {
      totalOrders: summary?.totalOrders ?? 0,
      totalKgSold: summary?.totalKgSold ?? 0,
      kgLeft: batch.availableKg,
      revenue: summary?.revenue ?? 0,
    },
  };
};

const updateBatch = async (
  id: string,
  email: string,
  payload: Record<string, unknown>
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const batch = await Batch.findOne({
    _id: id,
    operatorEmail: email,
  });

  if (!batch) {
    throw new Error("Batch not found");
  }

  if (batch.status !== "open") {
    throw new Error("Only open batches can be updated");
  }

  const updates: Record<string, unknown> = {};

  for (const field of EDITABLE_FIELDS) {
    if (payload[field] !== undefined) {
      updates[field] = payload[field];
    }
  }

  if (updates.title !== undefined) requireString(updates.title, "Title");
  if (updates.description !== undefined) requireString(updates.description, "Description");
  if (updates.image !== undefined) requireString(updates.image, "Image");
  if (updates.district !== undefined) requireString(updates.district, "District");

  const totalKg =
    updates.totalKg !== undefined
      ? requirePositive(updates.totalKg, "Total kg")
      : batch.totalKg;

  const soldKg = batch.totalKg - batch.availableKg;

  // totalKg cannot be set lower than the kg already sold.
  if (totalKg < soldKg) {
    throw new Error("Total kg cannot be less than the kg already sold");
  }

  const minOrderKg =
    updates.minOrderKg !== undefined
      ? requirePositive(updates.minOrderKg, "Minimum order")
      : batch.minOrderKg;

  if (minOrderKg > totalKg) {
    throw new Error("Minimum order cannot be more than total kg");
  }

  if (updates.pricePerKg !== undefined) {
    requirePositive(updates.pricePerKg, "Price per kg");
  }

  if (updates.deliveryCharge !== undefined) {
    requireCharge(updates.deliveryCharge);
  }

  if (updates.harvestDate !== undefined) {
    updates.harvestDate = requireFutureDate(updates.harvestDate, "Harvest date");
  }

  if (updates.totalKg !== undefined) {
    updates.availableKg = totalKg - soldKg;
  }

  return await Batch.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });
};

const deleteBatch = async (id: string, email: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const batch = await Batch.findOne({
    _id: id,
    operatorEmail: email,
  });

  if (!batch) {
    throw new Error("Batch not found");
  }

  if (batch.status !== "open") {
    throw new Error("Only open batches can be deleted");
  }

  // A batch can be deleted only if it has no confirmed orders.
  const confirmedOrders = await Order.countDocuments({
    batchId: batch._id,
    status: { $in: ["confirmed", "dispatched", "delivered"] },
  });

  if (confirmedOrders > 0) {
    throw new Error(
      "This batch cannot be deleted because it already has confirmed orders"
    );
  }

  await Batch.findByIdAndDelete(id);

  return { message: "Batch deleted successfully" };
};

const updateBatchStatus = async (
  id: string,
  email: string,
  status: string
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  if (!["dispatched", "delivered", "cancelled"].includes(status)) {
    throw new Error("Invalid batch status");
  }

  const batch = await Batch.findOne({
    _id: id,
    operatorEmail: email,
  });

  if (!batch) {
    throw new Error("Batch not found");
  }

  // open -> dispatched | cancelled, dispatched -> delivered.
  // delivered and cancelled are final.
  const allowedTransitions: Record<string, string[]> = {
    open: ["dispatched", "cancelled"],
    dispatched: ["delivered"],
  };

  if (!allowedTransitions[batch.status]?.includes(status)) {
    throw new Error("Invalid batch status transition");
  }

  batch.status = status as
    | "open"
    | "dispatched"
    | "delivered"
    | "cancelled";

  await batch.save();

  // All of the batch's orders follow the batch status.
  if (status === "dispatched") {
    await Order.updateMany(
      { batchId: batch._id, status: "confirmed" },
      { $set: { status: "dispatched" } }
    );
  } else if (status === "delivered") {
    await Order.updateMany(
      { batchId: batch._id, status: "dispatched" },
      { $set: { status: "delivered" } }
    );
  } else if (status === "cancelled") {
    // Paid orders become refund pending.
    await Order.updateMany(
      { batchId: batch._id, status: "confirmed" },
      { $set: { status: "cancelled", paymentStatus: "refund_pending" } }
    );
  }

  return batch;
};

export const BatchServices = {
  createBatch,
  getAllBatches,
  getSingleBatch,
  getOperatorBatches,
  getBatchOrders,
  updateBatch,
  deleteBatch,
  updateBatchStatus,
};
