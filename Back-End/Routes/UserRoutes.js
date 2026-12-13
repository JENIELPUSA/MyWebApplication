const express = require('express');
const router = express.Router();//express router
const userController = require('./../Controller/userController')
const authController = require('./../Controller/authController')

router.route('/')
    .get(authController.protect, userController.DisplayAll)
    .post(authController.protect, userController.createUser)

router.route('/Technician')
    .get(authController.protect, userController.DisplayAllTechnician)

router.route('/DisplayAllTypesOfTechnician')
    .get(authController.protect, userController.DisplayAllTypesOfTechnician)

router.route('/Incharge')
    .get(authController.protect, userController.DisplayAllIncharge)

router.route('/:id')
    .delete(authController.protect, userController.deleteUser)
    .patch(authController.protect, userController.Updateuser)
    .get(authController.protect, userController.Getiduser)
router.route('/updatePassword').patch(
    authController.protect,
    userController.updatePassword
)

module.exports = router
