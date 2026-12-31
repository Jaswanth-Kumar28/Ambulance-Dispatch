// Owner: Bhargava Sai (252U1R9055) - Request routes

const express = require('express');
const {
  createRequest,
  getAllRequests,
  getRequestById,
  updateRequest,
  deleteRequest,
  updateRequestStatus,
} = require('../controllers/requestController');
const { assignAmbulance } = require('../controllers/assignController');
const { protect } = require('../middleware/authMiddleware');
const { requireDispatcher } = require('../middleware/roleMiddleware');
const {
  validateObjectId,
  validateCreateRequest,
  validateUpdateRequest,
  validateAssign,
  validateStatusUpdate,
} = require('../middleware/validateMiddleware');

const router = express.Router();

// All request routes require a valid JWT token
router.use(protect);

router
  .route('/')
  .get(getAllRequests)
  .post(validateCreateRequest, createRequest);

router
  .route('/:id')
  .get(validateObjectId('id'), getRequestById)
  .put(validateObjectId('id'), validateUpdateRequest, updateRequest)
  .patch(validateObjectId('id'), validateUpdateRequest, updateRequest)
  .delete(validateObjectId('id'), deleteRequest);

// Access rule + Data rule: only dispatcher can assign an ambulance
router.patch(
  '/:id/assign',
  validateObjectId('id'),
  requireDispatcher,
  validateAssign,
  assignAmbulance
);

// Access rule + Limit rule: only dispatcher can advance request status
router.patch(
  '/:id/status',
  validateObjectId('id'),
  requireDispatcher,
  validateStatusUpdate,
  updateRequestStatus
);

module.exports = router;

