const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const projectRoot = path.resolve(__dirname, "..");

function createClassList() {
  return {
    add() {},
    remove() {},
    toggle() {},
  };
}

function createElement() {
  return {
    appendChild() {},
    addEventListener() {},
    classList: createClassList(),
    className: "",
    dataset: {},
    disabled: false,
    focus() {},
    hidden: false,
    innerHTML: "",
    textContent: "",
    value: "",
  };
}

function loadAppForTesting() {
  const elements = new Map();
  const storage = new Map();
  const document = {
    addEventListener() {},
    body: createElement(),
    createElement,
    getElementById(id) {
      if (!elements.has(id)) {
        elements.set(id, createElement());
      }
      return elements.get(id);
    },
    querySelectorAll() {
      return [];
    },
  };
  const window = {
    addEventListener() {},
    emailjs: null,
    localStorage: {
      getItem(key) {
        return storage.get(key) ?? null;
      },
      setItem(key, value) {
        storage.set(key, String(value));
      },
    },
    location: {
      href: "http://localhost/",
      search: "",
    },
  };
  const context = vm.createContext({
    console,
    document,
    navigator: {},
    setInterval() {},
    URLSearchParams,
    window,
  });
  const source = fs.readFileSync(path.join(projectRoot, "app.js"), "utf8");

  vm.runInContext(source, context);
  return vm.runInContext(`({
    STOPS,
    SCHEDULES,
    LOOP_ONE_ADDITIONAL_STOP_OFFSETS,
    DINING_ADDITIONAL_STOP_OFFSETS,
    HOLIDAY_CALENDARS,
    resolveDayProfile,
    buildTrip,
    getServicesForDate,
    getUpcomingTrips,
    renderMainTrip,
    formatTripLineHtml,
    formatTripTimeDisplay,
    describeTripWait,
    getRouteMapForLine,
    ARRIVAL_FLUCTUATION_MINUTES,
  })`, context);
}

const app = loadAppForTesting();

test("the HTML stop buttons match the configured stops", () => {
  const html = fs.readFileSync(path.join(projectRoot, "index.html"), "utf8");
  const buttonStopIds = [...html.matchAll(/data-stop="([^"]+)"/g)].map((match) => match[1]);

  assert.deepEqual(buttonStopIds, Object.keys(app.STOPS));
});

test("existing production offsets remain unchanged", () => {
  const loopOne = app.SCHEDULES.everyday.find((service) => service.lineLabel === "环线1路");

  assert.equal(app.STOPS.college.label, "系统楼");
  assert.equal(app.STOPS.secondCanteen.label, "二食堂（去往研究生宿舍）");
  assert.equal(app.STOPS.secondCanteenToCollege.label, "二食堂（去往系统楼）");
  assert.equal(loopOne.stopOffsets.dorm, 0);
  assert.equal(loopOne.stopOffsets.college, 7);
});

test("new stop offsets use rounded whole minutes", () => {
  assert.deepEqual({ ...app.LOOP_ONE_ADDITIONAL_STOP_OFFSETS }, {
    eastGate: 1,
    laserInstitute: 5,
    northGate: 6,
    scienceCollege: 8,
    secondCanteen: 11,
  });
  assert.deepEqual({ ...app.DINING_ADDITIONAL_STOP_OFFSETS }, {
    scienceCollege: 1,
    secondCanteen: 5,
    secondCanteenToCollege: 8,
  });
});

test("new boarding points are attached only to their intended services", () => {
  const loopOne = app.SCHEDULES.everyday.find((service) => service.lineLabel === "环线1路");
  const loopTwo = app.SCHEDULES.everyday.find((service) => service.lineLabel === "观光车1路");
  const dining = app.SCHEDULES.everyday.find((service) => service.lineLabel === "就餐专线");

  [
    "eastGate",
    "northGate",
    "laserInstitute",
    "scienceCollege",
    "secondCanteen",
  ].forEach((stopId) => assert.ok(loopOne.stopOffsets[stopId] !== undefined));
  assert.ok(dining.stopOffsets.scienceCollege !== undefined);
  assert.ok(dining.stopOffsets.secondCanteen !== undefined);
  assert.equal(dining.stopOffsets.secondCanteenToCollege, 8);
  assert.equal(dining.stopOffsets.gaochaoNorth, undefined);
  assert.deepEqual(Object.keys(loopTwo.stopOffsets), [
    "dorm",
    "secondCanteenToCollege",
    "laserInstitute",
    "college",
  ]);
});

test("the active bus schedules exactly match the September update", () => {
  const loopOne = app.SCHEDULES.everyday.find((service) => service.lineLabel === "环线1路");
  const loopTwo = app.SCHEDULES.everyday.find((service) => service.lineLabel === "观光车1路");
  const dining = app.SCHEDULES.everyday.find((service) => service.lineLabel === "就餐专线");

  assert.deepEqual(Array.from(loopOne.departures), [
    "07:30", "07:40", "07:50", "08:00", "08:10", "08:20", "08:30", "08:40", "08:50",
    "09:00", "09:10", "09:20", "09:30", "09:40", "09:50", "10:00", "10:20", "10:30",
    "10:40", "11:00", "11:20", "11:40", "12:00", "12:20", "12:40", "14:00", "14:10",
    "14:20", "14:30", "14:40", "14:50", "15:00", "15:10", "15:20", "15:30", "15:40", "15:50", "16:00", "16:10", "16:20", "16:30", "16:40", "16:50", "17:00", "17:10", "17:20",
    "17:30", "17:40", "18:00", "18:20", "18:40", "19:00", "19:20", "19:40", "20:00",
    "20:20", "20:40", "21:00", "21:20", "21:40", "21:50", "22:10", "22:30",
  ]);
  assert.deepEqual(Array.from(dining.departures), [
    "11:20", "11:40", "12:00", "12:20", "12:40",
    "16:30", "16:50", "17:10", "17:30", "17:50",
  ]);
  assert.deepEqual(Array.from(loopTwo.departures), "07:35 07:55 08:15 08:35 08:55 09:15 09:35 10:05 10:35 10:55 11:15 11:35 11:55 12:15 12:25 12:35 14:15 14:35 14:55 15:25 15:45 16:15 16:35 16:55 17:15 17:35 17:55 18:35 19:05 19:35 20:05 20:35 21:05 21:35 22:25".split(" "));
  assert.deepEqual({ ...loopTwo.stopOffsets }, {
    dorm: 0,
    secondCanteenToCollege: 3,
    laserInstitute: 6,
    college: 8,
  });
});

test("regular line 2 and the renamed loop line are distinct services", () => {
  const services = Object.values(app.SCHEDULES).flat();
  const monThuLineTwo = app.SCHEDULES.monThu.filter((service) => service.lineLabel === "线路2");
  const fridayLineTwo = app.SCHEDULES.friday.filter((service) => service.lineLabel === "线路2");
  const saturdayLineTwo = app.SCHEDULES.saturday.filter((service) => service.lineLabel === "线路2");

  assert.equal(services.some((service) => service.lineLabel === "线路2"), true);
  assert.equal(services.some((service) => service.lineLabel === "观光车1路"), true);
  assert.equal(services.some((service) => service.lineLabel === "环线2路"), false);
  assert.equal(services.some((service) => service.lineLabel.includes("环线3路")), false);
  assert.deepEqual(Array.from(monThuLineTwo, (service) => Array.from(service.departures)), [
    ["07:05", "07:20", "14:00"],
    ["12:05", "17:35", "21:35"],
  ]);
  assert.deepEqual(Array.from(fridayLineTwo, (service) => Array.from(service.departures)), [
    ["07:05", "07:20", "14:00"],
    ["12:05", "17:35", "21:35"],
  ]);
  assert.deepEqual(Array.from(saturdayLineTwo, (service) => Array.from(service.departures)), [
    ["07:23", "13:55"],
  ]);
  assert.equal(app.SCHEDULES.sunday.some((service) => service.lineLabel === "线路2"), false);
  assert.equal(app.STOPS.gaochaoSouth, undefined);
});

test("official holidays use the holiday schedule and adjusted workdays use Monday schedule", () => {
  const hasLoopTwo = (date) => app.getServicesForDate(date)
    .some((service) => service.lineLabel === "观光车1路");

  assert.equal(hasLoopTwo(new Date(2026, 8, 10)), true);
  assert.equal(hasLoopTwo(new Date(2026, 8, 11)), true);
  assert.equal(hasLoopTwo(new Date(2026, 8, 12)), true);
  assert.equal(hasLoopTwo(new Date(2026, 8, 13)), true);
  assert.equal(hasLoopTwo(new Date(2026, 8, 24)), true);
  assert.equal(hasLoopTwo(new Date(2026, 8, 25)), true);
  assert.equal(hasLoopTwo(new Date(2026, 8, 20)), true);
  assert.equal(app.resolveDayProfile(new Date(2026, 8, 20)).key, "monThu");
  assert.equal(app.resolveDayProfile(new Date(2026, 8, 25)).key, "holiday");
  assert.equal(app.resolveDayProfile(new Date(2026, 9, 10)).key, "monThu");
});

test("2026 official and 2027 provisional holiday calendars are loaded", () => {
  assert.equal(app.HOLIDAY_CALENDARS[2026].status, "official");
  assert.equal(app.HOLIDAY_CALENDARS[2026].adjustedWorkdays.has("2026-09-20"), true);
  assert.equal(app.HOLIDAY_CALENDARS[2027].status, "provisional");
  assert.equal(app.HOLIDAY_CALENDARS[2027].holidayDates.has("2027-02-05"), true);
  assert.equal(app.HOLIDAY_CALENDARS[2027].holidayDates.has("2027-10-07"), true);
  assert.equal(app.resolveDayProfile(new Date(2027, 0, 1)).key, "holiday");
});

test("whole-minute offsets produce a zero-second boarding timestamp", () => {
  const loopOne = app.SCHEDULES.everyday.find((service) => service.lineLabel === "环线1路");
  const trip = app.buildTrip(loopOne, "07:30", new Date(2026, 6, 22), "eastGate");

  assert.equal(trip.boardingDate.getHours(), 7);
  assert.equal(trip.boardingDate.getMinutes(), 31);
  assert.equal(trip.boardingDate.getSeconds(), 0);
  assert.equal(trip.routeLabel, "宿舍 -> 系统楼 -> 宿舍（环线）");
});

test("holiday sightseeing routes alternate without changing the combined timetable", () => {
  const expected = "07:50 08:15 08:40 09:05 09:30 09:55 10:20 10:45 11:20 11:45 12:10 12:35 14:20 14:45 15:10 15:35 16:00 16:25 16:50 17:15 17:40 18:05 18:30 18:55 19:20 19:45 20:10 20:35 21:00 21:25 21:50 22:15".split(" ");
  for (const date of [new Date(2026, 9, 1)]) {
    const services = app.getServicesForDate(date).filter(service => service.lineLabel.startsWith("观光车"));
    assert.equal(services.length, 2);
    assert.deepEqual([...services[0].departures], expected.filter((_, index) => index % 2 === 0));
    assert.deepEqual([...services[1].departures], expected.filter((_, index) => index % 2 === 1));
    assert.deepEqual([...services].flatMap(service => [...service.departures]).sort(), expected);
    assert.deepEqual({...services[0].stopOffsets}, {dorm: 0, secondCanteenToCollege: 3, laserInstitute: 6, college: 8});
    assert.deepEqual({...services[1].stopOffsets}, {dorm: 0, college: 5, secondCanteen: 8});
    const trip = app.buildTrip(services[1], "08:15", date, "college");
    assert.equal(trip.boardingDate.getHours(), 8);
    assert.equal(trip.boardingDate.getMinutes(), 20);
    const canteenTrip = app.buildTrip(services[1], "08:15", date, "secondCanteen");
    assert.equal(canteenTrip.boardingDate.getMinutes(), 23);
    assert.ok(!app.getServicesForDate(date).some(service => service.lineLabel === "环线1路"));
  }
});

test("removed boarding stops and same-day-only results", () => {
  assert.equal(app.STOPS.militaryCenter, undefined);
  assert.equal(app.STOPS.gaochaoNorth, undefined);
  assert.equal(app.STOPS.scienceCollege, undefined);
  assert.equal(app.STOPS.laserInstitute, undefined);
  const query = new Date(2026, 9, 1, 21, 50);
  const trips = app.getUpcomingTrips(query, "dorm", 100);
  assert.ok(trips.length > 0);
  assert.ok(trips.every(trip => trip.boardingDate >= query && trip.boardingDate.getDate() === 1));
  const late = new Date(2026, 9, 1, 23, 59);
  assert.equal(app.getUpcomingTrips(late, "dorm").length, 0);
  assert.doesNotThrow(() => app.renderMainTrip(late, "dorm"));
  assert.equal(app.getUpcomingTrips(new Date(2026, 9, 1, 12), "eastGate").length, 0);
  assert.doesNotThrow(() => app.renderMainTrip(new Date(2026, 9, 1, 12), "eastGate"));
});

test("holidays run both sightseeing routes while weekends and adjusted workdays stay distinct", () => {
  for (const date of [new Date(2026, 9, 1), new Date(2026, 9, 3), new Date(2026, 9, 4), new Date(2027, 0, 1)]) {
    const services = app.getServicesForDate(date);
    assert.equal(services.length, 2);
    assert.deepEqual(Array.from(services, service => service.lineLabel), ["观光车1路", "观光车2路"]);
    assert.ok(services.every(service => service.departures.length === 16));
    assert.equal(app.resolveDayProfile(date).key, "holiday");
  }
  const saturday = app.getServicesForDate(new Date(2026, 8, 12)).map(service => service.lineLabel);
  assert.ok(saturday.includes("线路2"));
  assert.ok(saturday.includes("线路8"));
  assert.ok(saturday.some(label => label.includes("观光车1路")));
  const sunday = app.getServicesForDate(new Date(2026, 8, 13)).map(service => service.lineLabel);
  assert.ok(sunday.includes("线路8"));
  assert.ok(!sunday.includes("线路2"));
  assert.ok(sunday.some(label => label.includes("观光车1路")));
  assert.ok(app.getServicesForDate(new Date(2026, 9, 10)).some(service => service.lineLabel === "线路8"));
});

test("loop 2 system-building boarding is eight minutes after departure", () => {
  for (const date of [new Date(2026, 8, 10), new Date(2026, 8, 12), new Date(2026, 9, 2)]) {
    const service = app.getServicesForDate(date).find(service => service.lineLabel.includes("观光车1路"));
    const trip = app.buildTrip(service, "07:50", date, "college");
    assert.equal(trip.boardingDate.getHours(), 7);
    assert.equal(trip.boardingDate.getMinutes(), 58);
  }
});


test("sightseeing routes have exact departures and direction-specific boarding times", () => {
  const services = app.getServicesForDate(new Date(2026, 9, 15));
  const first = services.find(service => service.lineLabel === "观光车1路");
  const second = services.find(service => service.lineLabel === "观光车2路");
  assert.deepEqual([...first.departures], "07:35 07:55 08:15 08:35 08:55 09:15 09:35 10:05 10:35 10:55 11:15 11:35 11:55 12:15 12:25 12:35 14:15 14:35 14:55 15:25 15:45 16:15 16:35 16:55 17:15 17:35 17:55 18:35 19:05 19:35 20:05 20:35 21:05 21:35 22:25".split(" "));
  assert.deepEqual([...second.departures], "07:45 08:05 08:25 08:45 09:05 09:25 09:45 10:15 10:45 11:05 11:25 11:45 12:05 14:05 14:25 14:45 15:15 15:35 16:05 16:25 16:45 17:05 17:25 17:45 18:05".split(" "));
  assert.deepEqual({...second.stopOffsets}, { dorm: 0, college: 5, secondCanteen: 8 });
  for (const [stop, minute] of [["dorm", 45], ["college", 50], ["secondCanteen", 53]]) {
    const trip = app.buildTrip(second, "07:45", new Date(2026, 9, 15), stop);
    assert.equal(trip.boardingDate.getHours(), 7);
    assert.equal(trip.boardingDate.getMinutes(), minute);
  }
  assert.equal(second.stopOffsets.secondCanteenToCollege, undefined);
  assert.equal(second.stopOffsets.laserInstitute, undefined);
});


test("shuttle display names highlight only the turning character and escape route text", () => {
  for (const [lineLabel, number, direction] of [["观光车1路", 1, "左"], ["观光车2路", 2, "右"]]) {
    assert.equal(app.formatTripLineHtml({lineLabel, routeLabel: "宿舍 -> 系统楼"}),
      `接驳车${number}路（一食堂路口<span class="turn-direction">${direction}</span>拐） · 宿舍 -&gt; 系统楼`);
  }
  assert.equal(app.formatTripLineHtml({lineLabel: "<线路>", routeLabel: "<img>"}), "&lt;线路&gt; · &lt;img&gt;");
});

test("both weekend days follow the posted departure times for each shuttle", () => {
  for (const date of [new Date(2026, 10, 14), new Date(2026, 10, 15)]) {
    const services = app.getServicesForDate(date).filter(service => service.lineLabel.startsWith("观光车"));
    assert.deepEqual([...services[0].departures], "07:50 08:30 09:10 09:50 10:30 11:10 11:50 12:30 14:40 15:20 16:00 16:40 17:25 17:50 18:15 18:40 19:05 19:30 19:55 20:20 20:45 21:10 21:35 22:00 22:25".split(" "));
    assert.deepEqual([...services[1].departures], "08:10 08:50 09:30 10:10 10:50 11:30 12:10 14:20 15:00 15:40 16:20 17:00".split(" "));
  }
});

test("non-origin arrivals use a +-2 minute floating window and stay visible in queries", () => {
  assert.equal(app.ARRIVAL_FLUCTUATION_MINUTES, 2);
  const weekday = new Date(2026, 11, 29); // Tuesday
  const loopOne = app.SCHEDULES.everyday.find((service) => service.lineLabel === "环线1路");

  const originTrip = app.buildTrip(loopOne, "07:30", weekday, "dorm");
  assert.equal(originTrip.isFloatingArrival, false);
  assert.equal(originTrip.earliestBoardingDate.getTime(), originTrip.boardingDate.getTime());
  assert.equal(originTrip.latestBoardingDate.getTime(), originTrip.boardingDate.getTime());

  const enRouteTrip = app.buildTrip(loopOne, "07:30", weekday, "college");
  assert.equal(enRouteTrip.isFloatingArrival, true);
  assert.equal(enRouteTrip.earliestBoardingDate.getMinutes(), 35);
  assert.equal(enRouteTrip.boardingDate.getMinutes(), 37);
  assert.equal(enRouteTrip.latestBoardingDate.getMinutes(), 39);
  assert.equal(app.formatTripTimeDisplay(enRouteTrip), "07:37");

  // Querying at 07:38 (1 min past nominal 07:37) should still include the 07:30->07:37 trip
  const tripsAt738 = app.getUpcomingTrips(new Date(2026, 11, 29, 7, 38), "college", 3);
  assert.equal(tripsAt738[0].lineLabel, "环线1路");
  assert.equal(tripsAt738[0].departureTime, "07:30");
  assert.match(app.describeTripWait(new Date(2026, 11, 29, 7, 38), tripsAt738[0]), /可能刚过站或即将到站/);

  // Querying at 07:40 (3 min past nominal 07:37) should exclude the 07:30 trip
  const tripsAt740 = app.getUpcomingTrips(new Date(2026, 11, 29, 7, 40), "college", 3);
  assert.ok(!tripsAt740.some((t) => t.lineLabel === "环线1路" && t.departureTime === "07:30"));
});

test("route abstract maps are configured and exist on disk", () => {
  for (const lineLabel of ["环线1路", "观光车1路", "观光车2路", "就餐专线"]) {
    const mapInfo = app.getRouteMapForLine(lineLabel);
    assert.ok(mapInfo, `missing map for ${lineLabel}`);
    assert.ok(fs.existsSync(path.join(projectRoot, mapInfo.src)), `missing file ${mapInfo.src}`);
  }
  assert.equal(app.getRouteMapForLine("线路8"), null);

  const html = fs.readFileSync(path.join(projectRoot, "index.html"), "utf8");
  assert.match(html, /2026年12月29日/);
  assert.match(html, /一般浮动2分钟左右/);
  assert.match(html, /增加每一线路的运行图/);
  assert.match(html, /id="routeMapModal"/);
  assert.match(html, /点此查看路线图/);
  assert.doesNotMatch(html, /抽象路线图/);
});
