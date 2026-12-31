// Owner: Bhargava Sai (252U1R9055) - Emergency Request CRUD and Limit rule controller

const Request = require('../models/Request');
const { AppError } = require('../middleware/errorMiddleware');
const { freeAmbulance } = require('./assignController');

// Limit rule: allowed single-step forward transitions via the status endpoint
const NEXT_STATUS = {
  assigned: 'en_route',
  en_route: 'completed',
};

// @desc    Create a new emergency request
// @route   POST /api/requests
// @access  Logged-in users
const createRequest = async (req, res, next) => {
  try {
    const { patientName, phone, pickupLocation, emergencyType } = req.body;

    const newRequest = await Request.create({
      patientName: patientName.trim(),
      phone: phone.trim(),
      pickupLocation: pickupLocation.trim(),
      emergencyType: emergencyType.trim(),
      status: 'pending',
      ambulance: null,
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: 'Emergency request created successfully',
      request: newRequest,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all requests (user sees only their own; dispatcher sees all)
// @route   GET /api/requests
// @access  Logged-in users
const getAllRequests = async (req, res, next) => {
  try {
    const filter = req.user.role === 'dispatcher' ? {} : { createdBy: req.user._id };

    const requests = await Request.find(filter)
      .populate('ambulance', 'vehicleNumber driverName status')
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: requests.length,
      requests,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single request by ID (owner or dispatcher)
// @route   GET /api/requests/:id
// @access  Logged-in users
const getRequestById = async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id)
      .populate('ambulance', 'vehicleNumber driverName status')
      .populate('createdBy', 'name email role');

    if (!request) {
      return next(new AppError('Request not found', 404));
    }

    const isOwner = request.createdBy._id.toString() === req.user._id.toString();
    if (req.user.role !== 'dispatcher' && !isOwner) {
      return next(new AppError('Forbidden: you can only view your own requests', 403));
    }

    res.status(200).json({ request });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a pending request (owner or dispatcher; status and ambulance cannot be changed)
// @route   PUT/PATCH /api/requests/:id
// @access  Logged-in users
const updateRequest = async (req, res, next) => {
  try {
    const { patientName, phone, pickupLocation, emergencyType, status, ambulance } = req.body;

    if (status !== undefined || ambulance !== undefined) {
      return next(new AppError('Status and ambulance cannot be changed through normal update', 400));
    }

    const request = await Request.findById(req.params.id);
    if (!request) {
      return next(new AppError('Request not found', 404));
    }

    const isOwner = request.createdBy.toString() === req.user._id.toString();
    if (req.user.role !== 'dispatcher' && !isOwner) {
      return next(new AppError('Forbidden: you can only edit your own requests', 403));
    }

    // Only pending requests can be edited
    if (request.status !== 'pending') {
      return next(new AppError('Only pending requests can be edited', 400));
    }

    if (patientName !== undefined) request.patientName = patientName.trim();
    if (phone !== undefined) request.phone = phone.trim();
    if (pickupLocation !== undefined) request.pickupLocation = pickupLocation.trim();
    if (emergencyType !== undefined) request.emergencyType = emergencyType.trim();

    await request.save();

    res.status(200).json({
      message: 'Request updated successfully',
      request,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a request (owner or dispatcher; assigned or en_route cannot be deleted)
// @route   DELETE /api/requests/:id
// @access  Logged-in users
const deleteRequest = async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) {
      return next(new AppError('Request not found', 404));
    }

    const isOwner = request.createdBy.toString() === req.user._id.toString();
    if (req.user.role !== 'dispatcher' && !isOwner) {
      return next(new AppError('Forbidden: you can only delete your own requests', 403));
    }

    if (request.status === 'assigned' || request.status === 'en_route') {
      return next(new AppError('Assigned or en_route requests cannot be deleted', 400));
    }

    await request.deleteOne();

    res.status(200).json({ message: 'Request deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Advance request status by one step forward (Limit rule)
// @route   PATCH /api/requests/:id/status
// @access  Dispatcher only
const updateRequestStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const request = await Request.findById(req.params.id);

    if (!request) {
      return next(new AppError('Request not found', 404));
    }

    // pending -> assigned can ONLY happen through the /assign endpoint
    if (request.status === 'pending') {
      return next(
        new AppError('Pending requests must be assigned through the assign endpoint', 400)
      );
    }

    const allowedNext = NEXT_STATUS[request.status];
    if (!allowedNext || status !== allowedNext) {
      return next(
        new AppError(
          `Invalid status transition from "${request.status}" to "${status}". Allowed next status: ${allowedNext || 'none'}`,
          400
        )
      );
    }

    const updatedRequest = await Request.findOneAndUpdate(
      { _id: request._id, status: request.status },
      { $set: { status } },
      { new: true }
    )
      .populate('ambulance', 'vehicleNumber driverName status')
      .populate('createdBy', 'name email role');

    if (!updatedRequest) {
      return next(new AppError('Request status changed concurrently, please retry', 409));
    }

    // Data rule: free the ambulance when its request is completed
    let freedAmbulance = null;
    if (status === 'completed' && updatedRequest.ambulance) {
      freedAmbulance = await freeAmbulance(updatedRequest.ambulance._id, updatedRequest._id);
      // Reflect freed status in the response copy if populated
      if (freedAmbulance) {
        updatedRequest.ambulance.status = freedAmbulance.status;
      }
    }

    res.status(200).json({
      message: `Request status updated to ${status}`,
      request: updatedRequest,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRequest,
  getAllRequests,
  getRequestById,
  updateRequest,
  deleteRequest,
  updateRequestStatus,
};

