import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { ApiHandler } from './apiRouter';
import { db } from './db';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// --- Session auth: every /api route except login requires a valid Bearer token ---
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/auth/login') return next();

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : undefined;
  const session = token ? db.getSession(token) : null;

  if (!session) {
    return res.status(401).json({ success: false, error: 'Non authentifié. Veuillez vous reconnecter.' });
  }

  ApiHandler.setActiveUserId(session.user.id);
  (req as any).authToken = token;
  next();
});

const wrap = (fn: (req: Request, res: Response) => Promise<unknown> | unknown) =>
  async (req: Request, res: Response) => {
    try {
      const result = await fn(req, res);
      if (!res.headersSent) res.json(result);
    } catch (err) {
      console.error(`[API ERROR] ${req.method} ${req.path}:`, err);
      if (!res.headersSent) res.status(500).json({ success: false, error: 'Internal server error' });
    }
  };

// --- Auth ---
app.get('/api/auth/me', wrap(async () => ({ user: ApiHandler.getCurrentUser() })));
app.post('/api/auth/login', wrap(async (req) => ApiHandler.handleLogin(req.body)));
app.post('/api/auth/logout', wrap(async (req) => ApiHandler.logout((req as any).authToken)));
app.post('/api/auth/change-password', wrap(async (req) => ApiHandler.changePassword(req.body)));

// --- Plates Whitelist ---
app.get('/api/plates', wrap(async (req) => ApiHandler.getPlates({
  search: req.query.search as string | undefined,
  status: req.query.status as string | undefined,
})));
app.get('/api/plates/:id', wrap(async (req) => ApiHandler.getPlateById(req.params.id)));
app.get('/api/plates/:id/history', wrap(async (req) => ApiHandler.getPlateHistory(req.params.id)));
app.post('/api/plates', wrap(async (req) => ApiHandler.addPlate(req.body)));
app.put('/api/plates/:id', wrap(async (req) => ApiHandler.updatePlate(req.params.id, req.body)));
app.patch('/api/plates/:id/status', wrap(async (req) =>
  ApiHandler.togglePlateStatus(req.params.id, req.body.newStatus, req.body.reason)
));
app.delete('/api/plates/:id', wrap(async (req) =>
  ApiHandler.deletePlatePermanent(req.params.id, req.query.reason as string | undefined)
));

// --- Audit Logs ---
app.get('/api/audit-logs', wrap(async (req) => ApiHandler.getAuditLogs({
  user: req.query.user as string | undefined,
  action: req.query.action as string | undefined,
  result: req.query.result as string | undefined,
  search: req.query.search as string | undefined,
})));

// --- SQL Integration & Config ---
app.get('/api/sql/config', wrap(async () => ApiHandler.getSqlConfig()));
app.put('/api/sql/config', wrap(async (req) => ApiHandler.updateSqlConfig(req.body)));
app.post('/api/sql/test-connection', wrap(async () => ApiHandler.testSqlConnection()));
app.post('/api/sql/test-query', wrap(async (req) =>
  ApiHandler.testSqlQuery(req.body.queryTemplate, req.body.params)
));
app.get('/api/sql/desktop-records', wrap(async () => ApiHandler.getDesktopDbRecords()));
app.post('/api/sql/simulate-barrier', wrap(async (req) => ApiHandler.simulateBarrierScan(req.body.plate)));
app.post('/api/sql/toggle-failure', wrap(async (req) => ApiHandler.toggleSimulatedSqlFailure(!!req.body.simulate)));

// --- User Management ---
app.get('/api/users', wrap(async () => ApiHandler.getUsers()));
app.post('/api/users', wrap(async (req) => ApiHandler.createUser(req.body)));
app.put('/api/users/:id', wrap(async (req) => ApiHandler.updateUser(req.params.id, req.body)));
app.delete('/api/users/:id', wrap(async (req) => ApiHandler.deleteUser(req.params.id)));
app.patch('/api/users/:id/toggle-status', wrap(async (req) => ApiHandler.toggleUserStatus(req.params.id)));
app.patch('/api/users/:id/password', wrap(async (req) => ApiHandler.adminResetPassword(req.params.id, req.body)));

// --- Scanner Management & Diagnostics ---
app.get('/api/scanners', wrap(async () => ApiHandler.getScanners()));
app.post('/api/scanners', wrap(async (req) => ApiHandler.addScanner(req.body)));
app.put('/api/scanners/:id', wrap(async (req) => ApiHandler.updateScanner(req.params.id, req.body)));
app.delete('/api/scanners/:id', wrap(async (req) => ApiHandler.deleteScanner(req.params.id)));
app.post('/api/scanners/:id/default', wrap(async (req) => ApiHandler.setDefaultScanner(req.params.id)));
app.post('/api/scanners/:id/test', wrap(async (req) => ApiHandler.runScannerDiagnostics(req.params.id)));

// --- Stats ---
app.get('/api/stats', wrap(async () => ApiHandler.getStats()));

app.listen(PORT, () => {
  console.log(`Security App backend listening on http://localhost:${PORT}`);
});
