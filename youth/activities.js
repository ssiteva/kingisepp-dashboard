"use strict";

(() => {
  const canvas = document.getElementById("activity-art");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const map = window.STUDY.map;
  const width = 820;
  const height = 650;
  const printScale = 2;
  canvas.width = width * printScale;
  canvas.height = height * printScale;
  ctx.scale(printScale, printScale);

  const ink = "#243555";
  const rust = "#aa4d13";
  const green = "#4c795f";
  const paper = "#fbfaf6";
  const project = ([x, y], lift = 0) => [
    458 + .262 * (x + 275) + .194 * y,
    355 + .104 * (x + 275) - .210 * y - lift,
  ];

  function trace(line, height = 0, close = false) {
    ctx.moveTo(...project(line[0], height));
    for (const point of line.slice(1)) ctx.lineTo(...project(point, height));
    if (close) ctx.closePath();
  }

  function circle(x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(30, 32, width - 60, height - 64);
  ctx.clip();
  ctx.fillStyle = "#f0f2e9";
  ctx.fillRect(30, 32, width - 60, height - 64);
  ctx.fillStyle = "#b5cbd5";
  for (const water of map.water) {
    ctx.beginPath();
    for (const ring of water) trace(ring, 0, true);
    ctx.fill("evenodd");
  }
  ctx.beginPath();
  for (const road of map.roads) trace(road);
  ctx.lineWidth = 1.35;
  ctx.strokeStyle = "#d1d7d1";
  ctx.stroke();
  ctx.lineWidth = .45;
  ctx.strokeStyle = "#fcfcfa";
  ctx.stroke();

  const houses = map.activityFootprints.map(([ring, roof]) => ({
    ring, roof: Math.max(2, roof * .74),
    depth: Math.max(...ring.map(point => project(point)[1])),
  })).sort((a, b) => a.depth - b.depth);

  for (const { ring, roof } of houses) {
    ctx.beginPath();
    trace(ring, -3, true);
    ctx.fillStyle = "#dadfd5";
    ctx.fill();
    for (let i = 1; i < ring.length; i += 1) {
      const earlier = ring[i - 1];
      const next = ring[i];
      const [x, y] = project(earlier);
      const [nx, ny] = project(next);
      if (x > nx) continue;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.lineTo(nx, ny - roof);
      ctx.lineTo(x, y - roof);
      ctx.closePath();
      ctx.fillStyle = ny < y ? "#a8b2b6" : "#c5cece";
      ctx.fill();
    }
    ctx.beginPath();
    trace(ring, roof, true);
    ctx.fillStyle = "#f7f7f3";
    ctx.strokeStyle = "#c9d0cb";
    ctx.lineWidth = .65;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "#d3dad4";
  ctx.lineWidth = 1;
  ctx.strokeRect(30, 32, width - 60, height - 64);

  function callout({ site, title, label, x, y, tone, side }) {
    const [px, py] = project(map.sites[site][1]);
    const end = side === "left" ? x + 198 : x;
    const elbow = side === "left" ? end + 22 : end - 22;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(elbow, y + 27);
    ctx.lineTo(end, y + 27);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = tone;
    ctx.stroke();
    circle(px, py, 15, paper);
    circle(px, py, 11, tone);
    circle(px, py, 3.1, paper);
    ctx.fillStyle = paper;
    ctx.fillRect(x, y, 198, 58);
    ctx.fillStyle = tone;
    ctx.fillRect(x, y, 198, 3);
    ctx.font = "700 21px Segoe UI, sans-serif";
    ctx.fillText(title, x + 10, y + 27, 177);
    ctx.font = "16px Segoe UI, sans-serif";
    ctx.fillStyle = ink;
    ctx.fillText(label, x + 10, y + 47, 177);
  }

  callout({ site: "cinema", title: "Кинотеатр", label: "Открытые показы", x: 56, y: 96, tone: rust, side: "left" });
  callout({ site: "dk", title: "Арт-кластер", label: "Площадка ДК", x: 570, y: 236, tone: rust, side: "right" });
  callout({ site: "park", title: "Романовка", label: "Парк аттракционов", x: 67, y: 440, tone: green, side: "left" });

  ctx.font = "700 18px Segoe UI, sans-serif";
  ctx.fillStyle = ink;
  ctx.fillText("КИНГИСЕПП", 57, 571);
})();
