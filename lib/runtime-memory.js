// Share only work currently in progress. Completed results are never retained,
// so later requests still see Square's latest catalog and sold-out flags.
function singleFlight(load) {
  const pending = new Map();
  return (key, ...args) => {
    if (pending.has(key)) return pending.get(key);
    const promise = Promise.resolve().then(() => load(...args)).finally(() => pending.delete(key));
    pending.set(key, promise);
    return promise;
  };
}

// Sharp's thread limit does not limit simultaneous HTTP image transformations.
// Keep that work serial, with a bounded queue and original-image client fallback.
function imageRequestGate({ maxQueued = 12, waitMs = 10000 } = {}) {
  let active = false;
  const waiting = [];
  function start(entry) {
    active = true;
    entry.cleanup();
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      entry.res.removeListener('finish', release);
      entry.res.removeListener('close', release);
      active = false;
      const next = waiting.shift();
      if (next) start(next);
    };
    entry.res.once('finish', release);
    entry.res.once('close', release);
    entry.next();
  }
  return (req, res, next) => {
    const reject = () => res.status(503).set('Cache-Control', 'no-store').end();
    if (active && waiting.length >= maxQueued) return reject();
    let timer;
    const remove = () => {
      const index = waiting.indexOf(entry);
      if (index >= 0) waiting.splice(index, 1);
      entry.cleanup();
    };
    const entry = { res, next, cleanup() {
      clearTimeout(timer);
      res.removeListener('close', remove);
    } };
    if (!active) return start(entry);
    waiting.push(entry);
    res.once('close', remove);
    timer = setTimeout(() => { remove(); reject(); }, waitMs);
    timer.unref?.();
  };
}

module.exports = { singleFlight, imageRequestGate };
