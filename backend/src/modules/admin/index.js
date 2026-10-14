import adminRoutes from './routes.js';

export function registerAdminRoutes(app) {
  app.use('/api/admin', adminRoutes);
}
