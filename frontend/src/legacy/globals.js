// Akses terkontrol ke data dan fungsi mesin HCM (script biasa) dari komponen React.
// Variabel `let/const` top-level script biasa tidak menjadi properti window, tetapi terbaca sebagai nama global.
export const legacy = {
  get state() { return state; },        // eslint-disable-line no-undef
  get current() { return current; },    // eslint-disable-line no-undef
  groupOf: id => (meta[id] ? meta[id].group : ''), // eslint-disable-line no-undef
  activeAssignment: (empId, date) => activeAssignment(empId, date), // eslint-disable-line no-undef
  project: id => project(id),           // eslint-disable-line no-undef
  go: id => window.go(id),
};
