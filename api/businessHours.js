const express = require('express');
const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
function publicHours(location) {
  const periods = location.businessHours?.periods;
  if (!Array.isArray(periods) || !periods.length) return null;
  return days.map(day => ({
    day,
    periods: periods.filter(p => (p.dayOfWeek === day || p.dayOfWeek === day.slice(0, 3))).map(p => ({ start: p.startLocalTime, end: p.endLocalTime })).sort((a, b) => a.start.localeCompare(b.start)),
  }));
}
module.exports = function businessHoursRouter({ square, configuredLocations }) {
  const router = express.Router();
  let cached;
  router.get('/', async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      if (!square) throw new Error('Square unavailable');
      if (!cached || cached.until <= Date.now()) {
        const locations = await Promise.all(configuredLocations().map(async configured => {
          const { location } = await square.locations.get({ locationId: configured.squareLocationId });
          if (!location) throw new Error('Location unavailable');
          return { id: configured.id, name: configured.name, hours: location.status === 'ACTIVE' ? publicHours(location) : null };
        }));
        cached = { locations, until: Date.now() + 60000 };
      }
      res.json(cached.locations);
    } catch {
      res.status(503).json({ error: 'Store hours are temporarily unavailable.' });
    }
  });
  return router;
};
module.exports.publicHours = publicHours;
