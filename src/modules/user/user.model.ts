import mongoose, { Schema } from "mongoose";

// Read-only model over BetterAuth's own `user` collection.
// BetterAuth creates it and fills it at register time; we only read it in the
// auth middlewares (role / isVerified checks) and when copying the operator's
// name and farm name onto a batch. Never write to it from here.
const userSchema = new Schema(
  {
    name: {
      type: String,
    },

    email: {
      type: String,
      required: true,
    },

    image: {
      type: String,
    },

    role: {
      type: String,
      enum: ["user", "operator", "admin"],
      default: "user",
    },

    phone: {
      type: String,
    },

    district: {
      type: String,
    },

    address: {
      type: String,
    },

    farmName: {
      type: String,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    collection: "user",
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;
