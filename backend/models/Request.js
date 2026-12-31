// Owner: Bhargava Sai (252U1R9055) - Emergency Request schema

const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema(
  {
    patientName: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    pickupLocation: {
      type: String,
      required: [true, 'Pickup location is required'],
      trim: true,
    },
    emergencyType: {
      type: String,
      required: [true, 'Emergency type is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'assigned', 'en_route', 'completed'],
      default: 'pending',
    },
    ambulance: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ambulance',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Request', requestSchema);

