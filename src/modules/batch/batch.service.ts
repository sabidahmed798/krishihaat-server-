
import mongoose from "mongoose";
import Batch from "./batch.model";

interface BatchQuery {
  search?: string;
  category?: string;
  district?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

const createBatch = async (payload: Record<string, unknown>) => {
  const batch = await Batch.create({
    ...payload,
    availableKg: payload.totalKg as number,
    status: "open",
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
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { cropName: { $regex: search, $options: "i" } },
    ];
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

  if (
    payload.totalKg !== undefined &&
    Number(payload.totalKg) < batch.totalKg - batch.availableKg
  ) {
    throw new Error("Total kg cannot be less than sold kg");
  }

  const allowedFields = [
    "title",
    "description",
    "image",
    "district",
    "harvestDate",
    "totalKg",
    "pricePerKg",
    "minOrderKg",
    "deliveryCharge",
  ];

  const updates: Record<string, unknown> = {};

  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      updates[field] = payload[field];
    }
  }

  if (updates.totalKg !== undefined) {
    const soldKg = batch.totalKg - batch.availableKg;
    updates.availableKg = Number(updates.totalKg) - soldKg;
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

  // TODO: Check confirmed orders from the Order collection.
  // Do not delete if confirmed orders exist.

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

  const batch = await Batch.findOne({
    _id: id,
    operatorEmail: email,
  });

  if (!batch) {
    throw new Error("Batch not found");
  }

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

  // TODO: Update confirmed orders when Order module is connected.
  // cancelled => cancelled + refund_pending
  // dispatched => dispatched
  // delivered => delivered

  return batch;
};

export const BatchServices = {
  createBatch,
  getAllBatches,
  getSingleBatch,
  getOperatorBatches,
  updateBatch,
  deleteBatch,
  updateBatchStatus,
};
