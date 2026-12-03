const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  DateTime: {
    type: String,
    default: () => new Date().toISOString(), // Automatically set current date and time
  },
  message: {
    type: String,
  },
  typesNotification: {
    type: String,
    enum: [
      'AssignedTechnician',
      'MaintenanceRequest',
      'Approved',
      'Accepted',
      'Rejected',
      'TaskCompleted',
      'Pending',
      'UnderMaintenance', 'TechnicianConfirmed', 'InchargeConfirmation', 'ReAssignedTechnician', 'RequestApproved',
      'NewMessage',
      'StatusUpdate',
      'Reminder',
      'Urgent',
      'General'
    ],
    default: 'General',
    index: true
  },
  Status: {
    type: String,
  },
  Laboratory: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Laboratory", // Reference to the Equipment model
      required: true,
    },
  ],
  To: {
    type: String,
  },
  RequestID: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "RequestMaintenances", // Reference to the
  },
  equipmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Equipments",
  },
  Encharge: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User", // Reference to the
  },
  role: {
    type: String,
    enum: ["Admin", "User", "Technician"],
    default: "User",
    required: true,
  },
  isReassign: { type: Boolean, default: false },
  viewers: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      isRead: {
        type: Boolean,
        default: false,
      },
    },
  ],
  types: {
    type: String,
  },
  read: { type: Boolean, default: false },
  readonUser: { type: Boolean, default: false },
});

const Messages = mongoose.model("Message", messageSchema);

module.exports = Messages;
