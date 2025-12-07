import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import { initializeSocket } from './services/socket.js';
import { startJobs } from './services/jobs.js';

// Routes
import authRoutes from './routes/auth.js';
import bookingsRoutes from './routes/bookings.js';
import customersRoutes from './routes/customers.js';
import paymentsRoutes from './routes/payments.js';
import partnersRoutes from './routes/partners.js';
import packagesRoutes from './routes/packages.js';
import hotelsRoutes from './routes/hotels.js';
import busesRoutes from './routes/buses.js';
import dashboardRoutes from './routes/dashboard.js';
import notificationsRoutes from './routes/notifications.js';
import settingsRoutes from './routes/settings.js';
import pettyCashRoutes from './routes/petty-cash.js';
import tasksRoutes from './routes/tasks.js';
import visasRoutes from './routes/visas.js';
import commissionsRoutes from './routes/commissions.js';
import usersRoutes from './routes/users.js';
import rolesRoutes from './routes/roles.js';
import reportsRoutes from './routes/reports.js';
import crmRoutes from './routes/crm.js';
import leadsRoutes from './routes/leads.js';
import salesSystemRoutes from './routes/sales-system.js';
import { ensureSalesTables } from './db/ensure-sales-tables.js';
import flightsRoutes from './routes/flights.js';
import flightBookingsRoutes from './routes/flight-bookings.js';
import systemRoutes from './routes/system.js';
import systemHealthRoutes from './routes/system-health.js';
import employeesStatsRoutes from './routes/employees-stats.js';
import whatsappRoutes from './routes/whatsapp.js';
import licenseRoutes from './routes/license.js';
import paymentMethodsRoutes from './routes/payment-methods.js';
import accountTransactionsRoutes from './routes/account-transactions.js';
import bookingCancellationsRoutes from './routes/booking-cancellations.js';
import treasuryRoutes from './routes/treasury.js';
import groupsRoutes from './routes/groups.js';
import statsRoutes from './routes/stats.js';
import accountingRoutes from './routes/accounting.js';
import pilgrimageRoutes from './routes/pilgrimage.js';
import suppliersRoutes from './routes/suppliers.js';
import busFinancialsRoutes from './routes/bus-financials.js';
import companiesRoutes from './routes/companies.js';
import accountantTransfersRoutes from './routes/accountant-transfers.js';
import departmentTransfersRoutes from './routes/department-transfers.js';
import b2bRoutes from './routes/b2b.js';
import hotelManagementRoutes from './routes/hotel-management.js';
import afterSalesRoutes from './routes/after-sales.js';
import auditLogsRoutes from './routes/audit-logs.js';
import internalTripsRoutes from './routes/internal-trips.js';
import individualRoomBookingsRoutes from './routes/individual-room-bookings.js';


const app = express();
const PORT = process.env.PORT || 7700;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Parse CORS_ORIGIN - support both string and comma-separated values
const getCorsOrigin = (): string | string[] => {
  const corsOrigin = process.env.CORS_ORIGIN;
  if (!corsOrigin) {
    return NODE_ENV === 'production'
      ? ['http://localhost:7701']
      : ['http://localhost:7701', 'http://93.127.142.203:7701'];
  }
  // If comma-separated, split into array
  if (corsOrigin.includes(',')) {
    return corsOrigin.split(',').map((origin: string) => origin.trim());
  }
  return corsOrigin;
};

// Middleware
app.use(helmet({
  contentSecurityPolicy: NODE_ENV === 'production' ? undefined : false,
}));
app.use(cors({
  origin: getCorsOrigin(),
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Tourism Management API is running' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/expenses', paymentsRoutes); // ✅ Expenses accessible via /api/expenses
app.use('/api/partners', partnersRoutes);
app.use('/api/packages', packagesRoutes);
app.use('/api/hotels', hotelsRoutes);
app.use('/api/buses', busesRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/petty-cash', pettyCashRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/visas', visasRoutes);
app.use('/api/commissions', commissionsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/roles', rolesRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/crm', crmRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/sales', salesSystemRoutes);
app.use('/api/flights', flightsRoutes);
app.use('/api/flight-bookings', flightBookingsRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/system-health', systemHealthRoutes);
app.use('/api/employees-stats', employeesStatsRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/license', licenseRoutes);
app.use('/api/payment-methods', paymentMethodsRoutes);
app.use('/api/account-transactions', accountTransactionsRoutes);
app.use('/api/booking-cancellations', bookingCancellationsRoutes);
app.use('/api/treasury', treasuryRoutes);
app.use('/api/groups', groupsRoutes);
app.use('/api', statsRoutes);
app.use('/api/accounting', accountingRoutes);
app.use('/api/pilgrimage', pilgrimageRoutes);
app.use('/api/suppliers', suppliersRoutes);
app.use('/api/bus-financials', busFinancialsRoutes);
app.use('/api/companies', companiesRoutes);
app.use('/api/accountant-transfers', accountantTransfersRoutes);
app.use('/api/department-transfers', departmentTransfersRoutes);
app.use('/api/b2b', b2bRoutes);
app.use('/api/hotel-management', hotelManagementRoutes);
app.use('/api/after-sales', afterSalesRoutes);
app.use('/api/audit-logs', auditLogsRoutes);
app.use('/api/internal-trips', internalTripsRoutes);
app.use('/api/individual-room-bookings', individualRoomBookingsRoutes);


// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// Create HTTP server
const server = createServer(app);

// Initialize Socket.IO
initializeSocket(server);

// Start scheduled jobs
startJobs();

// Ensure sales system tables exist
try {
  const success = ensureSalesTables();
  if (success) {
    console.log('✅ Sales system tables verified');
  } else {
    console.warn('⚠️ Warning: Could not verify sales system tables');
  }
} catch (error) {
  console.error('❌ Error verifying sales tables:', error);
}

// Start server
const HOST = process.env.HOST || '0.0.0.0'; // Listen on all network interfaces
server.listen(Number(PORT), HOST, () => {
  console.log(`🚀 Server running on http://${HOST}:${PORT}`);
  console.log(`📊 Environment: ${NODE_ENV}`);
  console.log(`🌍 CORS enabled for: ${JSON.stringify(getCorsOrigin())}`);
  if (NODE_ENV === 'production') {
    console.log(`✅ Production mode enabled`);
  } else {
    console.log(`🔧 Development mode - Network access: http://93.127.142.203:${PORT}`);
  }
});

export default app;


