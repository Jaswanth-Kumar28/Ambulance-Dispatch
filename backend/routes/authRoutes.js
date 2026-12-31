// Owners: Jaydeep (252U1R9047) [register] & Sudeshna (252U1R9039) [login] - Auth routes

const express = require('express');
const { registerUser } = require('../controllers/registerController');
const { loginUser } = require('../controllers/loginController');
const { validateRegister, validateLogin } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post('/register', validateRegister, registerUser);
router.post('/login', validateLogin, loginUser);

module.exports = router;

