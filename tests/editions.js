// Fijar el alcance de las regresiones antiguas aunque la portada cambie de edición.
import { editions as registry } from '../js/config.js';
export const archive = registry.filter((e) => ['c1', 'c2'].includes(e.id));
export const current = { ...registry.find((e) => e.id === 'c3'), status: 'active' };
export const editions = [...archive, current];
