// Owner: Rithwik Reddy (252U1R9059) - Input and ObjectId validation middleware

const mongoose = require('mongoose');
const { AppError } = require('./errorMiddleware');

// Helper checks
const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;
const VALID_ROLES = ['user', 'dispatcher'];
const VALID_STATUSES = ['pending', 'assigned', 'en_route', 'completed'];

// Validate a route parameter is a valid MongoDB ObjectId
const validateObjectId = (paramName = 'id') => {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (!isNonEmptyString(id) || !mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError(`Invalid ${paramName} format`, 400));
    }
    next();
  };
};

// Validate POST /api/auth/register
const validateRegister = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a JSON object', 400));
  }

  const { name, email, password, role, dispatcherCode } = req.body;

  if (!isNonEmptyString(name)) {
    return next(new AppError('Valid name is required', 400));
  }

  if (!isNonEmptyString(email) || !EMAIL_REGEX.test(email.trim())) {
    return next(new AppError('Valid email address is required', 400));
  }

  if (typeof password !== 'string' || password.length < 6) {
    return next(new AppError('Password must be a string with at least 6 characters', 400));
  }

  if (role !== undefined && (typeof role !== 'string' || !VALID_ROLES.includes(role))) {
    return next(new AppError('Role must be either "user" or "dispatcher"', 400));
  }

  if (role === 'dispatcher' && !isNonEmptyString(dispatcherCode)) {
    return next(new AppError('dispatcherCode is required when registering as dispatcher', 400));
  }

  next();
};

// Validate POST /api/auth/login
const validateLogin = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a JSON object', 400));
  }

  const { email, password } = req.body;

  if (!isNonEmptyString(email) || !EMAIL_REGEX.test(email.trim())) {
    return next(new AppError('Valid email address is required', 400));
  }

  if (!isNonEmptyString(password)) {
    return next(new AppError('Password is required', 400));
  }

  next();
};

// Validate POST /api/ambulances
const validateCreateAmbulance = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a JSON object', 400));
  }

  const { vehicleNumber, driverName, status, currentRequest } = req.body;

  if (status !== undefined || currentRequest !== undefined) {
    return next(new AppError('Status and currentRequest cannot be set manually', 400));
  }

  if (!isNonEmptyString(vehicleNumber)) {
    return next(new AppError('Valid vehicleNumber is required', 400));
  }

  if (!isNonEmptyString(driverName)) {
    return next(new AppError('Valid driverName is required', 400));
  }

  next();
};

// Validate PUT/PATCH /api/ambulances/:id
const validateUpdateAmbulance = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a JSON object', 400));
  }

  const { vehicleNumber, driverName, status, currentRequest } = req.body;

  if (status !== undefined || currentRequest !== undefined) {
    return next(new AppError('Status and currentRequest cannot be changed through normal update', 400));
  }

  if (vehicleNumber === undefined && driverName === undefined) {
    return next(new AppError('Provide at least vehicleNumber or driverName to update', 400));
  }

  if (vehicleNumber !== undefined && !isNonEmptyString(vehicleNumber)) {
    return next(new AppError('vehicleNumber must be a non-empty string', 400));
  }

  if (driverName !== undefined && !isNonEmptyString(driverName)) {
    return next(new AppError('driverName must be a non-empty string', 400));
  }

  next();
};

// Validate POST /api/requests
const validateCreateRequest = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a JSON object', 400));
  }

  const { patientName, phone, pickupLocation, emergencyType, status, ambulance, createdBy } = req.body;

  if (status !== undefined || ambulance !== undefined || createdBy !== undefined) {
    return next(new AppError('Status, ambulance, and createdBy cannot be set manually', 400));
  }

  if (!isNonEmptyString(patientName)) {
    return next(new AppError('Valid patientName is required', 400));
  }

  if (!isNonEmptyString(phone) || !PHONE_REGEX.test(phone.trim())) {
    return next(new AppError('Valid phone number (7-20 characters) is required', 400));
  }

  if (!isNonEmptyString(pickupLocation)) {
    return next(new AppError('Valid pickupLocation is required', 400));
  }

  if (!isNonEmptyString(emergencyType)) {
    return next(new AppError('Valid emergencyType is required', 400));
  }

  next();
};

// Validate PUT/PATCH /api/requests/:id
const validateUpdateRequest = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a JSON object', 400));
  }

  const { patientName, phone, pickupLocation, emergencyType, status, ambulance, createdBy } = req.body;

  if (status !== undefined || ambulance !== undefined || createdBy !== undefined) {
    return next(new AppError('Status and ambulance cannot be changed through normal update', 400));
  }

  if (
    patientName === undefined &&
    phone === undefined &&
    pickupLocation === undefined &&
    emergencyType === undefined
  ) {
    return next(new AppError('Provide at least one editable field to update', 400));
  }

  if (patientName !== undefined && !isNonEmptyString(patientName)) {
    return next(new AppError('patientName must be a non-empty string', 400));
  }

  if (phone !== undefined && (!isNonEmptyString(phone) || !PHONE_REGEX.test(phone.trim()))) {
    return next(new AppError('phone must be a valid phone number (7-20 characters)', 400));
  }

  if (pickupLocation !== undefined && !isNonEmptyString(pickupLocation)) {
    return next(new AppError('pickupLocation must be a non-empty string', 400));
  }

  if (emergencyType !== undefined && !isNonEmptyString(emergencyType)) {
    return next(new AppError('emergencyType must be a non-empty string', 400));
  }

  next();
};

// Validate PATCH /api/requests/:id/assign
const validateAssign = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a JSON object', 400));
  }

  const { ambulanceId } = req.body;

  if (!isNonEmptyString(ambulanceId) || !mongoose.Types.ObjectId.isValid(ambulanceId)) {
    return next(new AppError('Valid ambulanceId is required', 400));
  }

  next();
};

// Validate PATCH /api/requests/:id/status
const validateStatusUpdate = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a JSON object', 400));
  }

  const { status } = req.body;

  if (typeof status !== 'string' || !VALID_STATUSES.includes(status)) {
    return next(
      new AppError('status must be one of: pending, assigned, en_route, completed', 400)
    );
  }

  next();
};

module.exports = {
  validateObjectId,
  validateRegister,
  validateLogin,
  validateCreateAmbulance,
  validateUpdateAmbulance,
  validateCreateRequest,
  validateUpdateRequest,
  validateAssign,
  validateStatusUpdate,
};

