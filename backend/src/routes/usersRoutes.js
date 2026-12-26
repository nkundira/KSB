const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const { list, listRoles, create, update, uploadPhoto, deletePhoto } = require('../controllers/usersController');
const { uploader } = require('../middleware/upload');
const photoUpload = uploader('staff');

const router = express.Router();
router.use(auth, requireRole('director', 'administrator'));
router.get('/roles', listRoles);
router.get('/', list);
router.post('/', create);
router.put('/:id', update);
router.post('/:id/photo', photoUpload.single('photo'), uploadPhoto);
router.delete('/:id/photo', deletePhoto);

module.exports = router;
