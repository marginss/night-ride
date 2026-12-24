// Builds worlds off the main thread.
export class WorldBuilder {
  constructor() {
    this.jobs = new Map(); this.next = 1;
    this.worker = new Worker(new URL('./builder.worker.js', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data }) => { const j = this.jobs.get(data.id); if (!j) return; this.jobs.delete(data.id); if (data.error) j.reject(new Error(data.error)); else j.resolve(data.world); };
    this.worker.onerror = (e) => { this.dead = true; for (const j of this.jobs.values()) j.reject(new Error(e.message || 'World builder failed')); this.jobs.clear(); };
  }
  build(recipe) { if (this.dead) return Promise.reject(new Error('World builder is not running')); return new Promise((resolve, reject) => { const id = this.next++; this.jobs.set(id, { resolve, reject }); this.worker.postMessage({ id, recipe }); }); }
}
