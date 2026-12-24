"use strict";

(() => {
  const study = window.STUDY;
  const format = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
  const signed = new Intl.NumberFormat("ru-RU", { signDisplay: "exceptZero" });
  const el = id => document.getElementById(id);
  const share = study.youthAgeProfile.ages18to29 / study.youthAgeProfile.residents;
  const localYouth = study.cases.core.dk[2].residents * share;
  const weekly = [
    { year: 2030, fraction: .08, sessions: 10, seats: 15 },
    { year: 2036, fraction: .12, sessions: 16, seats: 18 },
    { year: 2041, fraction: .16, sessions: 22, seats: 20 },
  ];
  const annual = [
    { events: 24, attendance: 80, visitsPerPerson: 2.4, guestShare: .15 },
    { events: 36, attendance: 110, visitsPerPerson: 2.2, guestShare: .30 },
  ];

  function rows(id, values) {
    el(id).replaceChildren(...values.map(([heading, ...cells]) => {
      const row = document.createElement("tr");
      const title = row.appendChild(document.createElement("th"));
      title.scope = "row";
      title.textContent = heading;
      for (const value of cells) {
        const cell = row.appendChild(document.createElement("td"));
        if (Array.isArray(value)) {
          const [main, note] = value;
          cell.textContent = main;
          cell.appendChild(document.createElement("small")).textContent = note;
        } else {
          cell.textContent = value;
        }
      }
      return row;
    }));
  }

  function demand() {
    const multiplier = Number(el("demand-level").value);
    rows("demand-rows", weekly.map(({ year, fraction, sessions, seats }) => {
      const uptake = fraction * multiplier;
      const participants = Math.round(localYouth * uptake);
      const capacity = sessions * seats;
      return [({2030:"Первые 5 лет",2036:"6–10 лет",2041:"11–15 лет"})[year],
        [format.format(participants), `${format.format(uptake * 100)} %`],
        [format.format(capacity), `${sessions} × ${seats}`],
        signed.format(capacity - participants)];
    }));
  }

  function noise() {
    const level = Number(el("sound-setting").value);
    rows("noise-rows", [
      ["Сцена у ДК¹", study.exposure.dk],
      ["Кинотеатр", study.exposure.cinema],
    ].map(([site, exposure]) => {
      const entry = exposure.noise.find(result => result.level === level);
      return [site, `${entry.radius} м`, format.format(entry.buildings), format.format(entry.residents)];
    }));
  }

  el("youth-estimate").textContent = `В 15 минутах пешком от ДК живут примерно ${format.format(Math.round(localYouth / 10) * 10)} человек 18–29 лет, если доля этой группы в районе такая же, как в городе (${format.format(share * 100)} %).`;
  el("noise-note").textContent += " ¹ Для сцены принята условная точка у ДК.";
  rows("view-rows", [["ДК", study.exposure.dk.view], ["Кинотеатр", study.exposure.cinema.view]]
    .map(([site, view]) => [site, `${view.visible} из ${view.total}`, `${view.offset} м`]));

  const projections = annual.map(({ events, attendance, visitsPerPerson, guestShare }) => {
    const visits = events * attendance;
    const unique = Math.round(visits / visitsPerPerson);
    return { events, attendance, visitsPerPerson, guestShare, visits, unique,
      repeats: visits - unique, guests: Math.round(unique * guestShare) };
  });
  const metrics = [
    ["События", item => format.format(item.events)],
    ["Посещений на событие", item => format.format(item.attendance)],
    ["Визитов на человека", item => format.format(item.visitsPerPerson)],
    ["Всего посещений", item => format.format(item.visits)],
    ["Уникальные участники", item => format.format(item.unique)],
    ["Повторные посещения", item => format.format(item.repeats)],
    ["Иногородние участники", item => [format.format(item.guests), `${format.format(item.guestShare * 100)} %`]],
  ];
  rows("audience-rows", metrics.map(([label, value]) => [label, ...projections.map(value)]));
  el("audience-change").textContent = `В сценарии третьей пятилетки на ${format.format(projections[1].unique - projections[0].unique)} уникальных участников больше.`;
  el("demand-level").addEventListener("change", demand);
  el("sound-setting").addEventListener("change", noise);
  demand();
  noise();
})();
