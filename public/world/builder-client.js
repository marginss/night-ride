// Builds worlds off the main thread. The scene somebody waits for goes first, scenes nobody will see are never begun.
export class WorldBuilder {
  constructor() {
    this.queue = []; this.running = new Map(); this.workers = [];
    // Look-ahead scenes only ever use one worker, so a second one is always free for the scene that is needed now.
    this.max = (navigator.hardwareConcurrency || 1) >= 4 && (navigator.deviceMemory || 8) >= 4 ? 2 : 1;
    this.start();
  }

  start() {
    const w = new Worker(new URL('./builder.worker.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => {
      const job = this.running.get(w);
      this.running.delete(w);
      if (data.error) job?.reject(new Error(data.error)); else job?.resolve(data.world);
      this.next();
    };
    w.onerror = (e) => {
      // A second worker that cannot start is no loss, the first one goes on alone.
      const job = this.running.get(w);
      this.running.delete(w); this.workers = this.workers.filter((x) => x !== w); w.terminate(); this.max = 1;
      if (this.workers.length) { if (job) this.queue.unshift(job); this.next(); return; }
      this.dead = true;
      for (const j of [job, ...this.queue.splice(0)]) j?.reject(new Error(e.message || 'World builder failed'));
    };
    this.workers.push(w);
    return w;
  }

  // Resolves with the world, or with null when it was cancelled before it began.
  build(recipe, urgent = false) {
    if (this.dead) return Promise.reject(new Error('World builder is not running'));
    return new Promise((resolve, reject) => { this.queue.push({ recipe, urgent, resolve, reject }); this.next(); });
  }

  hurry(recipe) {
    const job = this.queue.find((j) => j.recipe === recipe);
    if (job) { job.urgent = true; this.next(); }
  }

  cancel(recipe) {
    const i = this.queue.findIndex((j) => j.recipe === recipe);
    if (i >= 0) this.queue.splice(i, 1)[0].resolve(null);
  }

  next() {
    while (this.queue.length) {
      const i = Math.max(0, this.queue.findIndex((j) => j.urgent)), job = this.queue[i];
      if (this.running.size && !job.urgent) return;
      // The second worker starts with the second job, so it does not slow down the first scene of all.
      const w = this.begun && this.workers.length < this.max ? this.start() : this.workers.find((x) => !this.running.has(x));
      if (!w) return;
      this.begun = true;
      // Taking turns keeps both workers warm.
      this.workers.push(...this.workers.splice(this.workers.indexOf(w), 1));
      this.queue.splice(i, 1);
      this.running.set(w, job);
      w.postMessage({ recipe: job.recipe });
    }
  }
}
