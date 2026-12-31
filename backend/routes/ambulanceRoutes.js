// Owner: Bhargava Sai (252U1R9055) - Ambulance routes

const express = require('express');
const {
  createAmbulance,
  getAllAmbulances,
  getAmbulanceById,
  updateAmbulance,
  deleteAmbulance,
} = require('../controllers/ambulanceController');
const { protect } = require('../middleware/authMiddleware');
const { requireDispatcher } = require('../middleware/roleMiddleware');
const {
  validateObjectId,
  validateCreateAmbulance,
  validateUpdateAmbulance,
} = require('../middleware/validateMiddleware');

const router = express.Router();

// All ambulance routes require a valid JWT token
router.use(protect);

router
  .route('/')
  .get(getAllAmbulances)
  .post(requireDispatcher, validateCreateAmbulance, createAmbulance);

router
  .route('/:id')
  .get(validateObjectId('id'), getAmbulanceById)
  .put(validateObjectId('id'), requireDispatcher, validateUpdateAmbulance, updateAmbulance)
  .patch(validateObjectId('id'), requireDispatcher, validateUpdateAmbulance, updateAmbulance)
  .delete(validateObjectId('id'), requireDispatcher, deleteAmbulance);

module.exports = router;

