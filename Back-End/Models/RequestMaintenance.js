const mongoose = require("mongoose");

// Feedback sub-schema
// NOTE: may field na pinangalanang "type", kaya gumamit ng typeKey: "$type"
// para hindi ituring ng Mongoose na type declaration ang field na "type".
const FeedbackSchema = new mongoose.Schema(
  {
    type: {
      $type: String,
      enum: ["Satisfied", "Dissatisfied", ""],
      default: "",
    },
    rating: {
      $type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    message: {
      $type: String,
      default: "",
    },
    submittedBy: {
      $type: String,
      default: "User",
    },
    submittedAt: {
      $type: Date,
      default: Date.now,
    },
  },
  { _id: false, typeKey: "$type" }
);

// Define the MaintenanceRequest schema
const MaintenanceRequestSchema = new mongoose.Schema(
  {
    DateTime: {
      type: Date,
      default: () => new Date(),
    },
    Ref: {
      type: String,
      unique: true, // Ensures uniqueness for Ref
    },
    Description: {
      type: String, // Description is required
    },
    Remarks: {
      type: String,
      default: "",
    },

    Status: {
      type: String,
    },

    // Feedback (with star rating)
    feedback: {
      type: FeedbackSchema,
      default: () => ({}),
    },

    Equipments: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Equipment", // Reference to the Equipment model
    },

    DepartmentHead: {
      type: String,
      default: "",
    },
    ContactPerson: {
      type: String,
      default: "",
    },
    ContactEmail: {
      type: String,
      default: "",
    },
    ContactPhone: {
      type: String,
      default: "",
    },
    location_areas: {
      type: String,
      default: "",
    },
    type_works: {
      type: String,
      default: "",
    },
    Printed_name_requestor: {
      type: String,
      default: "",
    },
    isConfirmed: { type: Boolean, default: false },

    Department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
    },

    Laboratory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Laboratory",
      required: true,
    },
    SetSchedule: {
      type: Date,
      default: null,
    },

    levelprioritized: {
      type: String,
      enum: ["Low", "Medium", "High"],
    },
    Technician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // Reference to the User model
    },

    read: { type: Boolean, default: false }, // Para sa unread status
    remarksread: { type: Boolean, default: false },
    feedbackread: { type: Boolean, default: false },
    DateTimeAccomplish: {
      type: String,
    },
  },
  { timestamps: true }
);

// Pre-save hook to automatically generate a unique Ref value
MaintenanceRequestSchema.pre("save", async function (next) {
  if (!this.Ref) {
    // Generate a unique Ref value based on timestamp and a random string
    const timestamp = new Date().getTime(); // Current timestamp in milliseconds
    const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase(); // Random alphanumeric string
    this.Ref = `0001-${timestamp}-${randomStr}`; // Concatenate them to create a unique value
  }

  next();
});

const RequestMaintenance = mongoose.model(
  "RequestMaintenance",
  MaintenanceRequestSchema
);

module.exports = RequestMaintenance;