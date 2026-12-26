const express = require('express');
const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const studentsRoutes = require('./studentsRoutes');
const sponsorsRoutes = require('./sponsorsRoutes');
const feesRoutes = require('./feesRoutes');
const paymentsRoutes = require('./paymentsRoutes');
const expensesRoutes = require('./expensesRoutes');
const lessonsRoutes = require('./lessonsRoutes');
const academicRoutes = require('./academicRoutes');
const usersRoutes = require('./usersRoutes');

const router = express.Router();
router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/students', studentsRoutes);
router.use('/sponsors', sponsorsRoutes);
router.use('/fees', feesRoutes);
router.use('/payments', paymentsRoutes);
router.use('/expenses', expensesRoutes);
router.use('/lessons', lessonsRoutes);
router.use('/academic-years', academicRoutes);

module.exports = router;
