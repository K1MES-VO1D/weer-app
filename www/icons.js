// SVG-iconen (geen externe bestanden nodig). Weer-iconen: kleur; interface-iconen: currentColor.
(function () {
  const CLOUD = "M15 37h20a8 8 0 0 0 1.2-15.9A11 11 0 0 0 15.4 19.5 9 9 0 0 0 15 37z";
  const svg = (inner, cls) =>
    '<svg class="' + cls + '" viewBox="0 0 48 48" aria-hidden="true">' + inner + "</svg>";

  const cloud = (c1 = "#f4f7fb", c2 = "#c5d1e3", x = 0, y = 0, s = 1) =>
    '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' +
    '<path d="' + CLOUD + '" fill="' + c2 + '" transform="translate(0 2)"/>' +
    '<path d="' + CLOUD + '" fill="' + c1 + '"/></g>';

  const sun = (cx, cy, r) => {
    let rays = "";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
      rays += '<line x1="' + (cx + c * (r + 3.5)).toFixed(1) + '" y1="' + (cy + s * (r + 3.5)).toFixed(1) +
        '" x2="' + (cx + c * (r + 7)).toFixed(1) + '" y2="' + (cy + s * (r + 7)).toFixed(1) + '"/>';
    }
    return '<g stroke="#ffc233" stroke-width="3" stroke-linecap="round">' + rays + "</g>" +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#ffd54a"/>' +
      '<circle cx="' + (cx - r * 0.3) + '" cy="' + (cy - r * 0.3) + '" r="' + r * 0.45 + '" fill="#ffe589" opacity=".7"/>';
  };

  const moon = (x, y, s) =>
    '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' +
    '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" fill="#dfe6ff"/>' +
    '<circle cx="9" cy="12" r="1.2" fill="#b7c3f5"/><circle cx="13" cy="15" r=".8" fill="#b7c3f5"/></g>';

  const lines = (xs, y1, y2, dx, color, w = 3) =>
    '<g stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round">' +
    xs.map((x) => '<line x1="' + x + '" y1="' + y1 + '" x2="' + (x + dx) + '" y2="' + y2 + '"/>').join("") + "</g>";

  const GREY = ["#b9c5d8", "#8d9db6"];
  const STORM = ["#9aa8bf", "#6c7c97"];

  const W = {
    sun: sun(24, 24, 9),
    moon: moon(6, 6, 1.6),
    partly: sun(17, 17, 7) + cloud("#f4f7fb", "#c5d1e3", 5, 6, 0.95),
    partlyNight: moon(3, 4, 1.15) + cloud("#f4f7fb", "#c5d1e3", 5, 6, 0.95),
    cloud: cloud("#f4f7fb", "#c5d1e3", 0, 2, 1),
    fog: cloud("#f4f7fb", "#c5d1e3", 0, -5, 1) +
      '<g stroke="#cdd8e8" stroke-width="3" stroke-linecap="round"><line x1="12" y1="38" x2="36" y2="38"/><line x1="16" y1="44" x2="40" y2="44"/></g>',
    drizzle: cloud("#f4f7fb", "#c5d1e3", 0, -5, 1) + lines([17, 25, 33], 39, 43, -1.5, "#8cc8ff", 2.6),
    rain: cloud(GREY[0], GREY[1], 0, -5, 1) + lines([16, 24, 32], 38, 45, -3, "#4ea8ff"),
    heavyRain: cloud(GREY[0], GREY[1], 0, -6, 1) + lines([14, 21, 28, 35], 36, 44, -3, "#2f8dff"),
    rainSun: sun(15, 14, 6) + cloud(GREY[0], GREY[1], 5, -2, 0.92) + lines([19, 26, 33], 36, 43, -3, "#4ea8ff"),
    storm: cloud(STORM[0], STORM[1], 0, -7, 1) +
      '<polygon points="27,29 19,40 24.5,40 21,48 32,36 26,36" fill="#ffc933" stroke="#ff9f1a" stroke-width="1" stroke-linejoin="round"/>',
    snow: cloud("#f4f7fb", "#c5d1e3", 0, -5, 1) +
      '<g fill="#dff0ff"><circle cx="16" cy="40" r="2.4"/><circle cx="25" cy="44" r="2.4"/><circle cx="34" cy="40" r="2.4"/></g>',
  };

  // Interface-iconen (24x24, lijn)
  const ui = (d) =>
    '<svg class="ui" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";

  const U = {
    menu: ui('<path d="M4 7h16M4 12h16M4 17h10"/>'),
    search: ui('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
    locate: ui('<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
    pin: ui('<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    drop: ui('<path d="M12 3.5s6 6.2 6 10.3a6 6 0 0 1-12 0C6 9.7 12 3.5 12 3.5z"/>'),
    wind: ui('<path d="M3 9h10a2.6 2.6 0 1 0-2.6-2.6M3 13h14a2.8 2.8 0 1 1-2.8 2.8M3 17h6"/>'),
    thermo: ui('<path d="M14 14.5V5a2 2 0 0 0-4 0v9.5a4 4 0 1 0 4 0z"/><path d="M12 9v7"/>'),
    humidity: ui('<path d="M12 3.5s6 6.2 6 10.3a6 6 0 0 1-12 0C6 9.7 12 3.5 12 3.5z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2"/>'),
    uv: ui('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>'),
    rainChance: ui('<path d="M7 15a4 4 0 0 1-.6-7.9A5.5 5.5 0 0 1 17 8.5a3.5 3.5 0 0 1 .5 6.9"/><path d="M9 18.5l-1 2M13 18.5l-1 2M17 18.5l-1 2"/>'),
    sunrise: ui('<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v6M9.2 6.8 12 4l2.8 2.8"/>'),
    sunset: ui('<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 10V4M9.2 7.2 12 10l2.8-2.8"/>'),
  };

  window.ICONS = {
    weather: (name) => svg(W[name] || W.cloud, "wi"),
    ui: (name) => U[name] || "",
  };
})();
