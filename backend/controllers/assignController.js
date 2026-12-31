// Owner: Rithwik Reddy (252U1R9059) - Atomic ambulance assignment and release (Data rule)

const Ambulance = require('../models/Ambulance');
const Request = require('../models/Request');
const { AppError } = require('../middleware/errorMiddleware');

// Free an ambulance atomically when its assigned request is completed
const freeAmbulance = async (ambulanceId, requestId) => {
  if (!ambulanceId) {
    return null;
  }

  return Ambulance.findOneAndUpdate(
    { _id: ambulanceId, currentRequest: requestId },
    { $set: { status: 'available', currentRequest: null } },
    { new: true }
  );
};

// @desc    Assign an available ambulance to a pending request (atomic Data rule)
// @route   PATCH /api/requests/:id/assign
// @access  Dispatcher only
const assignAmbulance = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { ambulanceId } = req.body;

    // Step 1: Verify the request exists and is currently pending
    const existingRequest = await Request.findById(id);
    if (!existingRequest) {
      return next(new AppError('Request not found', 404));
    }

    if (existingRequest.status !== 'pending') {
      return next(
        new AppError(
          `Only pending requests can be assigned (current status: ${existingRequest.status})`,
          400
        )
      );
    }

    // Step 2: Atomically claim an available ambulance so two concurrent assigns cannot both succeed
    const claimedAmbulance = await Ambulance.findOneAndUpdate(
      { _id: ambulanceId, status: 'available' },
      { $set: { status: 'busy', currentRequest: existingRequest._id } },
      { new: true }
    );

    if (!claimedAmbulance) {
      const ambulanceExists = await Ambulance.exists({ _id: ambulanceId });
      if (!ambulanceExists) {
        return next(new AppError('Ambulance not found', 404));
      }
      return next(new AppError('Ambulance is currently busy with another request', 409));
    }

    // Step 3: Atomically move the request from pending -> assigned
    const updatedRequest = await Request.findOneAndUpdate(
      { _id: existingRequest._id, status: 'pending' },
      { $set: { status: 'assigned', ambulance: claimedAmbulance._id } },
      { new: true }
    )
      .populate('ambulance', 'vehicleNumber driverName status')
      .populate('createdBy', 'name email role');

    // If another request updated this same request concurrently, release the ambulance
    if (!updatedRequest) {
      await freeAmbulance(claimedAmbulance._id, existingRequest._id);
      return next(new AppError('Request is no longer pending', 409));
    }

    res.status(200).json({
      message: 'Ambulance assigned successfully',
      request: updatedRequest,
      ambulance: claimedAmbulance,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { assignAmbulance, freeAmbulance };

