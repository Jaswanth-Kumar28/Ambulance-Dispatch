// Owner: Bhargava Sai (252U1R9055) - Ambulance CRUD controller

const Ambulance = require('../models/Ambulance');
const { AppError } = require('../middleware/errorMiddleware');

// @desc    Create a new ambulance
// @route   POST /api/ambulances
// @access  Dispatcher only
const createAmbulance = async (req, res, next) => {
  try {
    const { vehicleNumber, driverName } = req.body;

    const ambulance = await Ambulance.create({
      vehicleNumber: vehicleNumber.trim(),
      driverName: driverName.trim(),
      status: 'available',
      currentRequest: null,
    });

    res.status(201).json({
      message: 'Ambulance created successfully',
      ambulance,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all ambulances
// @route   GET /api/ambulances
// @access  Logged-in users
const getAllAmbulances = async (req, res, next) => {
  try {
    const ambulances = await Ambulance.find()
      .populate('currentRequest', 'patientName pickupLocation emergencyType status')
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: ambulances.length,
      ambulances,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single ambulance by ID
// @route   GET /api/ambulances/:id
// @access  Logged-in users
const getAmbulanceById = async (req, res, next) => {
  try {
    const ambulance = await Ambulance.findById(req.params.id).populate(
      'currentRequest',
      'patientName pickupLocation emergencyType status'
    );

    if (!ambulance) {
      return next(new AppError('Ambulance not found', 404));
    }

    res.status(200).json({ ambulance });
  } catch (error) {
    next(error);
  }
};

// @desc    Update ambulance vehicleNumber or driverName (status cannot be changed here)
// @route   PUT/PATCH /api/ambulances/:id
// @access  Dispatcher only
const updateAmbulance = async (req, res, next) => {
  try {
    const { vehicleNumber, driverName, status, currentRequest } = req.body;

    if (status !== undefined || currentRequest !== undefined) {
      return next(new AppError('Status and currentRequest cannot be changed through normal update', 400));
    }

    const updates = {};
    if (vehicleNumber !== undefined) updates.vehicleNumber = vehicleNumber.trim();
    if (driverName !== undefined) updates.driverName = driverName.trim();

    const ambulance = await Ambulance.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!ambulance) {
      return next(new AppError('Ambulance not found', 404));
    }

    res.status(200).json({
      message: 'Ambulance updated successfully',
      ambulance,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an ambulance (only if not busy)
// @route   DELETE /api/ambulances/:id
// @access  Dispatcher only
const deleteAmbulance = async (req, res, next) => {
  try {
    const ambulance = await Ambulance.findById(req.params.id);

    if (!ambulance) {
      return next(new AppError('Ambulance not found', 404));
    }

    if (ambulance.status === 'busy') {
      return next(new AppError('Busy ambulances cannot be deleted', 409));
    }

    await ambulance.deleteOne();

    res.status(200).json({ message: 'Ambulance deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createAmbulance,
  getAllAmbulances,
  getAmbulanceById,
  updateAmbulance,
  deleteAmbulance,
};

