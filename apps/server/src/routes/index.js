import { Router } from 'express';
import authRoutes from './auth.routes.js';
import publicRoutes from './public.routes.js';
import complaintRoutes from './complaints.routes.js';
import departmentRoutes from './departments.routes.js';
import workerRoutes from './workers.routes.js';
import notificationRoutes from './notifications.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import userRoutes from './users.routes.js';
import chatbotRoutes from './chatbot.routes.js';
import { reviewRoutes, galleryRoutes, settingsRoutes } from './content.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/public', publicRoutes);
router.use('/complaints', complaintRoutes);
router.use('/departments', departmentRoutes);
router.use('/workers', workerRoutes);
router.use('/notifications', notificationRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/users', userRoutes);
router.use('/chatbot', chatbotRoutes);
router.use('/reviews', reviewRoutes);
router.use('/gallery', galleryRoutes);
router.use('/settings', settingsRoutes);

export default router;
