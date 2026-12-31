// Owner: Bhargava Sai (252U1R9055) - Ambulance schema

const mongoose = require('mongoose');

const ambulanceSchema = new mongoose.Schema(
  {
    vehicleNumber: {
      type: String,
      required: [true, 'Vehicle number is required'],
      unique: true,
      trim: true,
    },
    driverName: {
      type: String,
      required: [true, 'Driver name is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['available', 'busy'],
      default: 'available',
    },
    currentRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Request',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Ambulance', ambulanceSchema);

