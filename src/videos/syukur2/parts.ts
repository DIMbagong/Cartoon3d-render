// Measured sprite geometry (opaque bbox, PIL) — generated from public/syukur2/*.png.
// asp = bbox w/h; bx0/by0/bw/bh = bbox fractions of the file; piv = joint x
// as a fraction of bbox width (DELIVERY-ASET.md pivot table, cut_chibi.py log).
// HEAD_PIV: 0.5 except `look` (full profile): ibu 0.383, anak 0.411.
export const PARTS = {
 "ibu": {
  "to": {
   "asp": 1.036,
   "bx0": 0.008,
   "by0": 0.008,
   "bw": 0.987,
   "bh": 0.986,
   "piv": 0.5
  },
  "ua": {
   "asp": 0.595,
   "bx0": 0.015,
   "by0": 0.009,
   "bw": 0.97,
   "bh": 0.984,
   "piv": 0.503
  },
  "fa": {
   "asp": 0.493,
   "bx0": 0.016,
   "by0": 0.008,
   "bw": 0.974,
   "bh": 0.987,
   "piv": 0.598
  },
  "th": {
   "asp": 0.626,
   "bx0": 0.009,
   "by0": 0.013,
   "bw": 0.624,
   "bh": 0.987,
   "piv": 0.33
  },
  "sh": {
   "asp": 1.014,
   "bx0": 0.041,
   "by0": 0.0,
   "bw": 0.948,
   "bh": 0.991,
   "piv": 0.305
  }
 },
 "anak": {
  "to": {
   "asp": 1.254,
   "bx0": 0.008,
   "by0": 0.009,
   "bw": 0.986,
   "bh": 0.984,
   "piv": 0.5
  },
  "ua": {
   "asp": 0.501,
   "bx0": 0.017,
   "by0": 0.009,
   "bw": 0.97,
   "bh": 0.985,
   "piv": 0.484
  },
  "fa": {
   "asp": 0.548,
   "bx0": 0.013,
   "by0": 0.007,
   "bw": 0.976,
   "bh": 0.985,
   "piv": 0.544
  },
  "th": {
   "asp": 0.777,
   "bx0": 0.01,
   "by0": 0.011,
   "bw": 0.849,
   "bh": 0.989,
   "piv": 0.418
  },
  "sh": {
   "asp": 0.874,
   "bx0": 0.09,
   "by0": 0.0,
   "bw": 0.898,
   "bh": 0.993,
   "piv": 0.404
  }
 },
 "ayah": {
  "to": {
   "asp": 0.801,
   "bx0": 0.009,
   "by0": 0.007,
   "bw": 0.984,
   "bh": 0.988,
   "piv": 0.5
  },
  "ua": {
   "asp": 0.609,
   "bx0": 0.015,
   "by0": 0.009,
   "bw": 0.974,
   "bh": 0.984,
   "piv": 0.521
  },
  "fa": {
   "asp": 0.486,
   "bx0": 0.013,
   "by0": 0.007,
   "bw": 0.976,
   "bh": 0.988,
   "piv": 0.565
  },
  "th": {
   "asp": 0.732,
   "bx0": 0.009,
   "by0": 0.011,
   "bw": 0.771,
   "bh": 0.989,
   "piv": 0.373
  },
  "sh": {
   "asp": 0.946,
   "bx0": 0.055,
   "by0": 0.0,
   "bw": 0.933,
   "bh": 0.991,
   "piv": 0.398
  }
 },
 "tetangga1": {
  "to": {
   "asp": 0.834,
   "bx0": 0.007,
   "by0": 0.006,
   "bw": 0.987,
   "bh": 0.989,
   "piv": 0.5
  },
  "ua": {
   "asp": 0.551,
   "bx0": 0.019,
   "by0": 0.01,
   "bw": 0.97,
   "bh": 0.981,
   "piv": 0.475
  },
  "fa": {
   "asp": 0.456,
   "bx0": 0.011,
   "by0": 0.006,
   "bw": 0.978,
   "bh": 0.988,
   "piv": 0.624
  },
  "th": {
   "asp": 0.57,
   "bx0": 0.009,
   "by0": 0.011,
   "bw": 0.605,
   "bh": 0.989,
   "piv": 0.332
  },
  "sh": {
   "asp": 0.975,
   "bx0": 0.021,
   "by0": 0.0,
   "bw": 0.968,
   "bh": 0.991,
   "piv": 0.262
  }
 },
 "tetangga2": {
  "to": {
   "asp": 1.34,
   "bx0": 0.007,
   "by0": 0.007,
   "bw": 0.989,
   "bh": 0.985,
   "piv": 0.5
  },
  "ua": {
   "asp": 0.721,
   "bx0": 0.015,
   "by0": 0.011,
   "bw": 0.975,
   "bh": 0.98,
   "piv": 0.471
  },
  "fa": {
   "asp": 0.587,
   "bx0": 0.013,
   "by0": 0.008,
   "bw": 0.976,
   "bh": 0.987,
   "piv": 0.663
  },
  "th": {
   "asp": 0.875,
   "bx0": 0.01,
   "by0": 0.014,
   "bw": 0.743,
   "bh": 0.986,
   "piv": 0.372
  },
  "sh": {
   "asp": 1.133,
   "bx0": 0.084,
   "by0": 0.0,
   "bw": 0.904,
   "bh": 0.991,
   "piv": 0.376
  }
 }
} as const;
export const HEAD_ASP = {
 "ibu": { "blink": 0.828, "bliss": 0.833, "determined": 0.831, "happy": 0.831, "look": 0.799, "neutral": 0.831, "sad": 0.826, "smile": 0.828, "surprised": 0.828, "thinking": 0.828 },
 "anak": { "blink": 0.968, "bliss": 0.971, "happy": 0.971, "look": 0.97, "neutral": 0.968, "sad": 0.969, "smile": 0.968, "surprised": 0.969, "thinking": 0.962, "tired": 0.971 },
 "ayah": { "blink": 0.917, "happy": 0.918, "neutral": 0.918, "smile": 0.918 },
 "tetangga1": { "blink": 0.927, "laugh": 0.934, "neutral": 0.934, "smile": 0.933 },
 "tetangga2": { "blink": 0.905, "neutral": 0.905, "smile": 0.898, "tired": 0.9 }
} as const;
export const HEAD_PIV = {
 "ibu": { "blink": 0.5, "bliss": 0.5, "determined": 0.5, "happy": 0.5, "look": 0.383, "neutral": 0.5, "sad": 0.5, "smile": 0.5, "surprised": 0.5, "thinking": 0.5 },
 "anak": { "blink": 0.5, "bliss": 0.5, "happy": 0.5, "look": 0.411, "neutral": 0.5, "sad": 0.5, "smile": 0.5, "surprised": 0.5, "thinking": 0.5, "tired": 0.5 },
 "ayah": { "blink": 0.5, "happy": 0.5, "neutral": 0.5, "smile": 0.5 },
 "tetangga1": { "blink": 0.5, "laugh": 0.5, "neutral": 0.5, "smile": 0.5 },
 "tetangga2": { "blink": 0.5, "neutral": 0.5, "smile": 0.5, "tired": 0.5 }
} as const;
