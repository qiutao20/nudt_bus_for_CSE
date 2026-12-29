const EMAILJS_CONFIG = {
  publicKey: "LO15atCFtgwf_cNMb",
  serviceId: "service_pfl0z5l",
  templateId: "template_hfn70fr",
};

const COLLEGE_OFFSET_SPECIAL_MINUTES = 7;
const ARRIVAL_FLUCTUATION_MINUTES = 2;
const STOP_STORAGE_KEY = "bus-stop-preference";
const UPDATE_NOTICE_STORAGE_KEY = "bus-update-notice-2026-12-29-map-float";
const UPDATE_NOTICE_DISMISSED_VALUE = "dismissed";
const UPDATE_NOTICE_EXPIRES_AT = new Date(2027, 0, 12, 0, 0, 0, 0).getTime();

const ROUTE_MAPS = {
  "环线1路": {
    title: "环线1路 · 抽象路线图",
    src: "./maps/loop1.png",
  },
  "观光车1路": {
    title: "接驳车1路（一食堂路口左拐） · 抽象路线图",
    src: "./maps/shuttle1.png",
  },
  "观光车2路": {
    title: "接驳车2路（一食堂路口右拐） · 抽象路线图",
    src: "./maps/shuttle2.png",
  },
  "就餐专线": {
    title: "就餐专线 · 抽象路线图",
    src: "./maps/dining.png",
  },
  "就餐专线v2": {
    title: "就餐专线 · 抽象路线图",
    src: "./maps/dining.png",
  },
};

const ROUTE_MAP_ICON_SVG = '<svg class="route-map-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4Zm0 2.2 5 2.08v10.52l-5-2.08V6.2Zm-4 1.67 2-.83v10.52l-2 .83V7.87Zm14 8.26-3 1.25V6.86l3-1.25v10.52Z" fill="currentColor"/></svg>';

const STOPS = {
  dorm: {
    id: "dorm",
    label: "宿舍",
  },
  college: {
    id: "college",
    label: "系统楼",
  },
  eastGate: {
    id: "eastGate",
    label: "东门",
  },
  northGate: {
    id: "northGate",
    label: "北门",
  },
  secondCanteen: {
    id: "secondCanteen",
    label: "二食堂（去往研究生宿舍）",
  },
  secondCanteenToCollege: {
    id: "secondCanteenToCollege",
    label: "二食堂（去往系统楼）",
  },
};

const DAY_PROFILES = {
  monThu: { key: "monThu", label: "周一至周四运行表" },
  friday: { key: "friday", label: "周五运行表" },
  saturday: { key: "saturday", label: "周六运行表" },
  sunday: { key: "sunday", label: "周日运行表" },
  holiday: { key: "holiday", label: "节假日运行表" },
};

const HOLIDAY_CALENDARS = {
  2026: {
    status: "official",
    holidayDates: new Set([
      "2026-01-01", "2026-01-02", "2026-01-03",
      "2026-02-15", "2026-02-16", "2026-02-17", "2026-02-18", "2026-02-19", "2026-02-20", "2026-02-21", "2026-02-22", "2026-02-23",
      "2026-04-04", "2026-04-05", "2026-04-06",
      "2026-05-01", "2026-05-02", "2026-05-03", "2026-05-04", "2026-05-05",
      "2026-06-19", "2026-06-20", "2026-06-21",
      "2026-09-25", "2026-09-26", "2026-09-27",
      "2026-10-01", "2026-10-02", "2026-10-03", "2026-10-04", "2026-10-05", "2026-10-06", "2026-10-07",
    ]),
    adjustedWorkdays: new Set([
      "2026-01-04", "2026-02-14", "2026-02-28",
      "2026-05-09", "2026-09-20", "2026-10-10",
    ]),
  },
  2027: {
    status: "provisional",
    holidayDates: new Set([
      "2027-01-01",
      "2027-02-05", "2027-02-06", "2027-02-07", "2027-02-08", "2027-02-09", "2027-02-10", "2027-02-11", "2027-02-12",
      "2027-04-05",
      "2027-05-01", "2027-05-02", "2027-05-03", "2027-05-04", "2027-05-05",
      "2027-06-09", "2027-09-15",
      "2027-10-01", "2027-10-02", "2027-10-03", "2027-10-04", "2027-10-05", "2027-10-06", "2027-10-07",
    ]),
    adjustedWorkdays: new Set(),
  },
};

const CROWD_RULES = {
  dorm: {
    mild: ["08:10", "08:20"],
    high: ["08:30", "08:40", "08:50"],
  },
  college: {
    mild: ["17:00"],
    high: [],
  },
};

const DORM_WALK_LINES = new Set(["线路2", "线路5", "线路7", "线路8"]);
const ORIGIN_VISIBLE_LINES = new Set(["环线1路", "观光车1路", "观光车2路", "就餐专线"]);
const CIRCULAR_ROUTE_LINES = new Set(["环线1路"]);
const ADDITIONAL_STOP_IDS = new Set([
  "eastGate",
  "northGate",
  "laserInstitute",
  "scienceCollege",
  "secondCanteen",
  "secondCanteenToCollege",
]);
const DORM_WALK_NOTICE = "提醒：这班车的上车点不在宿舍楼下，从宿舍出发需要先步行到对应站点。";

// New-stop offsets use whole minutes. Existing dorm and college offsets stay
// unchanged so this version does not alter the results already used in
// production.
const LOOP_ONE_ADDITIONAL_STOP_OFFSETS = {
  eastGate: 1,
  laserInstitute: 5,
  northGate: 6,
  scienceCollege: 8,
  secondCanteen: 11,
};

const DINING_ADDITIONAL_STOP_OFFSETS = {
  scienceCollege: 1,
  secondCanteen: 5,
  secondCanteenToCollege: 8,
};

function createService(lineLabel, origin, destination, departures, stopOffsets) {
  return {
    lineLabel,
    origin,
    destination,
    routeLabel: `${origin} -> ${destination}`,
    departures,
    stopOffsets,
  };
}

const HOLIDAY_SIGHTSEEING_DEPARTURES = "07:50 08:15 08:40 09:05 09:30 09:55 10:20 10:45 11:20 11:45 12:10 12:35 14:20 14:45 15:10 15:35 16:00 16:25 16:50 17:15 17:40 18:05 18:30 18:55 19:20 19:45 20:10 20:35 21:00 21:25 21:50 22:15".split(" ");

const HOLIDAY_LOOP_TWO_SERVICES = [
  createService("观光车1路", "宿舍", "系统楼",
    HOLIDAY_SIGHTSEEING_DEPARTURES.filter((_, index) => index % 2 === 0), {
      dorm: 0, secondCanteenToCollege: 3, laserInstitute: 6, college: 8,
    }),
  createService("观光车2路", "宿舍", "二食堂（去往研究生宿舍）",
    HOLIDAY_SIGHTSEEING_DEPARTURES.filter((_, index) => index % 2 === 1), {
      dorm: 0, college: 5, secondCanteen: 8,
    }),
];

const WEEKEND_SHUTTLE_SERVICES = [
  { ...HOLIDAY_LOOP_TWO_SERVICES[0], departures: "07:50 08:30 09:10 09:50 10:30 11:10 11:50 12:30 14:40 15:20 16:00 16:40 17:25 17:50 18:15 18:40 19:05 19:30 19:55 20:20 20:45 21:10 21:35 22:00 22:25".split(" ") },
  { ...HOLIDAY_LOOP_TWO_SERVICES[1], departures: "08:10 08:50 09:30 10:10 10:50 11:30 12:10 14:20 15:00 15:40 16:20 17:00".split(" ") },
];

const SCHEDULES = {
  everyday: [
    createService("环线1路", "宿舍", "系统楼", [
      "07:30", "07:40", "07:50",
      "08:00", "08:10", "08:20",
      "08:30", "08:40", "08:50",
      "09:00", "09:10", "09:20", "09:30", "09:40", "09:50",
      "10:00", "10:20", "10:30", "10:40",
      "11:00", "11:20", "11:40",
      "12:00", "12:20", "12:40",
      "14:00", "14:10", "14:20", "14:30", "14:40", "14:50",
      "15:00", "15:10", "15:20", "15:30", "15:40", "15:50",
      "16:00", "16:10", "16:20", "16:30", "16:40", "16:50",
      "17:00", "17:10", "17:20", "17:30", "17:40",
      "18:00", "18:20", "18:40",
      "19:00", "19:20", "19:40",
      "20:00", "20:20", "20:40",
      "21:00", "21:20", "21:40", "21:50",
      "22:10", "22:30"
    ], {
      dorm: 0,
      college: COLLEGE_OFFSET_SPECIAL_MINUTES,
      ...LOOP_ONE_ADDITIONAL_STOP_OFFSETS,
    }),
    createService("就餐专线", "系统楼", "二食堂", [
      "11:20", "11:40", "12:00", "12:20", "12:40",
      "16:30", "16:50", "17:10", "17:30", "17:50"
    ], {
      college: 0,
      ...DINING_ADDITIONAL_STOP_OFFSETS,
    }),
    createService("观光车1路", "宿舍", "系统楼", "07:35 07:55 08:15 08:35 08:55 09:15 09:35 10:05 10:35 10:55 11:15 11:35 11:55 12:15 12:25 12:35 14:15 14:35 14:55 15:25 15:45 16:15 16:35 16:55 17:15 17:35 17:55 18:35 19:05 19:35 20:05 20:35 21:05 21:35 22:25".split(" "), { dorm: 0, secondCanteenToCollege: 3, laserInstitute: 6, college: 8 }),
    createService("观光车2路", "宿舍", "二食堂（去往研究生宿舍）", "07:45 08:05 08:25 08:45 09:05 09:25 09:45 10:15 10:45 11:05 11:25 11:45 12:05 14:05 14:25 14:45 15:15 15:35 16:05 16:25 16:45 17:05 17:25 17:45 18:05".split(" "), { dorm: 0, college: 5, secondCanteen: 8 }),
  ],
  monThu: [
    createService("线路2", "科大佳园", "系统楼", ["07:05", "07:20", "14:00"], { dorm: 20 }),
    createService("线路2", "系统楼", "科大佳园", ["12:05", "17:35", "21:35"], { college: 0 }),
    createService("线路5", "科大景园东门", "系统楼", ["07:20"], { dorm: 15 }),
    createService("线路5", "系统楼", "科大景园东门", ["17:30"], { college: 0 }),
    createService("线路7", "四号院家属区", "系统楼", ["07:00"], { dorm: 40 }),
    createService("线路7", "系统楼", "四号院家属区", ["17:10"], { college: 0 }),
    createService("线路8", "一号院", "系统楼", [
      "07:10", "07:20", "07:30", "09:20", "09:30", "11:25",
      "13:50", "14:00", "15:30", "16:25", "18:55", "21:00"
    ], { dorm: 25 }),
    createService("线路8", "系统楼", "一号院", [
      "07:50", "09:45", "10:00", "12:00", "12:35", "13:45",
      "16:25", "17:05", "17:30", "17:40", "17:55", "18:25",
      "21:00", "21:30", "21:35", "21:55", "22:15"
    ], { college: 0 }),
  ],
  friday: [
    createService("线路2", "科大佳园", "系统楼", ["07:05", "07:20", "14:00"], { dorm: 20 }),
    createService("线路2", "系统楼", "科大佳园", ["12:05", "17:35", "21:35"], { college: 0 }),
    createService("线路5", "科大景园东门", "系统楼", ["07:20"], { dorm: 15 }),
    createService("线路5", "系统楼", "科大景园东门", ["17:30"], { college: 0 }),
    createService("线路7", "四号院家属区", "系统楼", ["07:00"], { dorm: 40 }),
    createService("线路7", "系统楼", "四号院家属区", ["17:10"], { college: 0 }),
    createService("线路8", "一号院", "系统楼", [
      "07:10", "07:20", "07:30", "09:20", "09:30", "11:25",
      "13:50", "14:00", "15:30", "16:25", "18:55", "21:00"
    ], { dorm: 25 }),
    createService("线路8", "系统楼", "一号院", [
      "07:50", "09:45", "10:00", "12:00", "12:35", "13:45",
      "16:25", "17:05", "17:30", "17:40", "17:55", "18:25",
      "21:00", "21:35", "21:55", "22:15"
    ], { college: 0 }),
  ],
  saturday: [
    createService("线路2", "科大佳园", "系统楼", ["07:23", "13:55"], { dorm: 20 }),
    createService("线路8", "一号院", "系统楼", ["07:20", "09:30", "11:25", "13:50", "15:30", "18:55"], { dorm: 25 }),
    createService("线路8", "系统楼", "一号院", ["07:50", "10:00", "12:00", "12:35", "16:25", "17:30", "18:25", "21:35", "22:15"], { college: 0 }),
  ],
  sunday: [
    createService("线路8", "一号院", "系统楼", ["07:20", "09:30", "13:50"], { dorm: 25 }),
    createService("线路8", "系统楼", "一号院", ["12:35", "17:30", "22:15"], { college: 0 }),
  ],
};

const elements = {
  currentTime: document.getElementById("currentTime"),
  currentDate: document.getElementById("currentDate"),
  activeScheduleLabel: document.getElementById("activeScheduleLabel"),
  queryReferenceText: document.getElementById("queryReferenceText"),
  queryReferenceNote: document.getElementById("queryReferenceNote"),
  queryDateTime: document.getElementById("queryDateTime"),
  queryDate: document.getElementById("queryDate"),
  queryHour: document.getElementById("queryHour"),
  queryMinute: document.getElementById("queryMinute"),
  manualField: document.getElementById("manualField"),
  selectedStopLabel: document.getElementById("selectedStopLabel"),
  nextDayLabel: document.getElementById("nextDayLabel"),
  nextTime: document.getElementById("nextTime"),
  nextTimeHint: document.getElementById("nextTimeHint"),
  nextMapButton: document.getElementById("nextMapButton"),
  nextLineLabel: document.getElementById("nextLineLabel"),
  waitText: document.getElementById("waitText"),
  tripMeta: document.getElementById("tripMeta"),
  walkWarning: document.getElementById("walkWarning"),
  crowdNote: document.getElementById("crowdNote"),
  secondaryTrip: document.getElementById("secondaryTrip"),
  timeline: document.getElementById("timeline"),
  timelineNote: document.getElementById("timelineNote"),
  feedbackForm: document.getElementById("feedbackForm"),
  feedbackText: document.getElementById("feedbackText"),
  feedbackContact: document.getElementById("feedbackContact"),
  feedbackStatus: document.getElementById("feedbackStatus"),
  updateNotice: document.getElementById("updateNotice"),
  updateNoticeClose: document.getElementById("updateNoticeClose"),
  updateNoticeDismiss: document.getElementById("updateNoticeDismiss"),
  routeMapModal: document.getElementById("routeMapModal"),
  routeMapTitle: document.getElementById("routeMapTitle"),
  routeMapImage: document.getElementById("routeMapImage"),
  routeMapOpenLink: document.getElementById("routeMapOpenLink"),
  routeMapClose: document.getElementById("routeMapClose"),
  stopButtons: [...document.querySelectorAll("[data-stop]")],
  modeButtons: [...document.querySelectorAll("[data-query-mode]")],
};

const state = {
  selectedStop: readInitialStop(),
  queryMode: "now",
};

initializeEmailJs();
elements.queryHour.innerHTML = Array.from({ length: 24 }, (_, hour) => {
  const value = String(hour).padStart(2, "0");
  return `<option value="${value}">${value}</option>`;
}).join("");
elements.queryMinute.innerHTML = Array.from({ length: 60 }, (_, minute) => {
  const value = String(minute).padStart(2, "0");
  return `<option value="${value}">${value}</option>`;
}).join("");
setQueryDateTime(new Date());

function initializeEmailJs() {
  if (!window.emailjs) {
    return;
  }

  if (!EMAILJS_CONFIG.publicKey || EMAILJS_CONFIG.publicKey === "YOUR_EMAILJS_PUBLIC_KEY") {
    return;
  }

  window.emailjs.init({
    publicKey: EMAILJS_CONFIG.publicKey,
  });
}

function isEmailJsConfigured() {
  return window.emailjs
    && EMAILJS_CONFIG.publicKey !== "YOUR_EMAILJS_PUBLIC_KEY"
    && EMAILJS_CONFIG.serviceId !== "YOUR_EMAILJS_SERVICE_ID"
    && EMAILJS_CONFIG.templateId !== "YOUR_EMAILJS_TEMPLATE_ID";
}

function shouldShowUpdateNotice() {
  return Date.now() < UPDATE_NOTICE_EXPIRES_AT
    && window.localStorage.getItem(UPDATE_NOTICE_STORAGE_KEY) !== UPDATE_NOTICE_DISMISSED_VALUE;
}

function showUpdateNotice() {
  elements.updateNotice.hidden = false;
  document.body.classList.add("notice-open");
  elements.updateNoticeClose.focus();
}

function hideUpdateNotice() {
  elements.updateNotice.hidden = true;
  document.body.classList.remove("notice-open");
}

function dismissUpdateNoticePermanently() {
  window.localStorage.setItem(UPDATE_NOTICE_STORAGE_KEY, UPDATE_NOTICE_DISMISSED_VALUE);
  hideUpdateNotice();
}

function initializeUpdateNotice() {
  if (!elements.updateNotice) {
    return;
  }

  elements.updateNoticeClose.addEventListener("click", hideUpdateNotice);
  elements.updateNoticeDismiss.addEventListener("click", dismissUpdateNoticePermanently);
  elements.updateNotice.addEventListener("click", (event) => {
    if (event.target.dataset.updateNoticeClose !== undefined) {
      hideUpdateNotice();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !elements.updateNotice.hidden) {
      hideUpdateNotice();
    }
  });

  if (shouldShowUpdateNotice()) {
    showUpdateNotice();
  }
}

function getRouteMapForLine(lineLabel) {
  return ROUTE_MAPS[lineLabel] || null;
}

function openRouteMap(lineLabel) {
  const mapInfo = getRouteMapForLine(lineLabel);
  if (!mapInfo || !elements.routeMapModal) {
    return;
  }

  elements.routeMapTitle.textContent = mapInfo.title;
  elements.routeMapImage.src = mapInfo.src;
  elements.routeMapImage.alt = mapInfo.title;
  if (elements.routeMapOpenLink) {
    elements.routeMapOpenLink.href = mapInfo.src;
  }
  elements.routeMapModal.hidden = false;
  document.body.classList.add("map-open");
  elements.routeMapClose.focus();
}

function closeRouteMap() {
  if (!elements.routeMapModal || elements.routeMapModal.hidden) {
    return;
  }

  elements.routeMapModal.hidden = true;
  document.body.classList.remove("map-open");
}

function initializeRouteMapModal() {
  if (!elements.routeMapModal) {
    return;
  }

  elements.routeMapClose.addEventListener("click", closeRouteMap);
  elements.routeMapModal.addEventListener("click", (event) => {
    if (event.target.dataset.routeMapClose !== undefined) {
      closeRouteMap();
    }
  });

  if (elements.nextMapButton) {
    elements.nextMapButton.addEventListener("click", () => {
      if (elements.nextMapButton.dataset.lineLabel) {
        openRouteMap(elements.nextMapButton.dataset.lineLabel);
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !elements.routeMapModal.hidden) {
      closeRouteMap();
    }
  });
}

function readInitialStop() {
  const params = new URLSearchParams(window.location.search);
  const paramStop = params.get("stop");

  if (paramStop && STOPS[paramStop]) {
    return paramStop;
  }

  const storedStop = window.localStorage.getItem(STOP_STORAGE_KEY);
  return STOPS[storedStop] ? storedStop : "dorm";
}

function toMinutes(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, date.getHours(), date.getMinutes(), 0, 0);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function differenceInCalendarDays(later, earlier) {
  const laterStart = startOfDay(later).getTime();
  const earlierStart = startOfDay(earlier).getTime();
  return Math.round((laterStart - earlierStart) / (24 * 60 * 60 * 1000));
}

function formatTime(date) {
  return date.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateLabel(date) {
  return date.toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

function formatDateTimeLabel(date) {
  return `${formatDateLabel(date)} ${formatTime(date)}`;
}

function formatShortDateTime(date) {
  return `${date.toLocaleDateString("zh-CN", {
    month: "numeric",
    day: "numeric",
    weekday: "short",
  })} ${formatTime(date)}`;
}

function setQueryDateTime(date) {
  const value = formatDateTimeLocal(date);
  elements.queryDateTime.value = value;
  elements.queryDate.value = value.slice(0, 10);
  elements.queryHour.value = value.slice(11, 13);
  elements.queryMinute.value = value.slice(14, 16);
}

function syncQueryDateTime() {
  elements.queryDateTime.value = elements.queryDate.value
    ? `${elements.queryDate.value}T${elements.queryHour.value}:${elements.queryMinute.value}`
    : "";
}

function formatDateTimeLocal(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateTimeLocal(value) {
  if (!value) {
    return null;
  }

  const [datePart, timePart] = value.split("T");
  if (!datePart || !timePart) {
    return null;
  }

  const [year, month, day] = datePart.split("-").map(Number);
  const [hours, minutes] = timePart.split(":").map(Number);

  if ([year, month, day, hours, minutes].some((part) => Number.isNaN(part))) {
    return null;
  }

  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

function resolveDayProfile(date) {
  const dateKey = formatDateKey(date);
  const calendar = HOLIDAY_CALENDARS[date.getFullYear()];

  if (calendar?.adjustedWorkdays.has(dateKey)) {
    return DAY_PROFILES.monThu;
  }
  if (calendar?.holidayDates.has(dateKey)) {
    return DAY_PROFILES.holiday;
  }

  const day = date.getDay();

  if (day === 0) {
    return DAY_PROFILES.sunday;
  }
  if (day === 6) {
    return DAY_PROFILES.saturday;
  }
  if (day === 5) {
    return DAY_PROFILES.friday;
  }
  return DAY_PROFILES.monThu;
}

function getServicesForDate(date) {
  const profile = resolveDayProfile(date);
  if (profile.key === "holiday") return [...HOLIDAY_LOOP_TWO_SERVICES];
  const everydayServices = profile.key === "saturday" || profile.key === "sunday"
    ? []
    : SCHEDULES.everyday;
  const loopTwoServices = profile.key === "saturday" || profile.key === "sunday"
    ? WEEKEND_SHUTTLE_SERVICES : [];
  return [...everydayServices, ...loopTwoServices, ...SCHEDULES[profile.key]];
}

function buildDateAtTime(date, hhmm) {
  const totalMinutes = toMinutes(hhmm);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(totalMinutes / 60), totalMinutes % 60, 0, 0);
}

function getCrowdLevel(lineLabel, stopId, departureTime) {
  if (lineLabel !== "环线1路") {
    return null;
  }

  const stopRules = CROWD_RULES[stopId];
  if (!stopRules) {
    return null;
  }

  if (stopRules.high.includes(departureTime)) {
    return { level: "high", text: "高度拥挤" };
  }

  if (stopRules.mild.includes(departureTime)) {
    return { level: "mild", text: "轻微拥挤" };
  }

  return null;
}

function buildTrip(service, departure, date, stopId) {
  const selectedStopOffset = service.stopOffsets[stopId];
  if (selectedStopOffset === undefined) {
    return null;
  }

  const departureDate = buildDateAtTime(date, departure);
  const stopDates = {};

  Object.entries(service.stopOffsets).forEach(([key, offset]) => {
    stopDates[key] = addMinutes(departureDate, offset);
  });

  const boardingDate = stopDates[stopId];
  const isFloatingArrival = selectedStopOffset > 0;
  const earliestBoardingDate = isFloatingArrival
    ? addMinutes(boardingDate, -ARRIVAL_FLUCTUATION_MINUTES)
    : boardingDate;
  const latestBoardingDate = isFloatingArrival
    ? addMinutes(boardingDate, ARRIVAL_FLUCTUATION_MINUTES)
    : boardingDate;

  return {
    lineLabel: service.lineLabel,
    origin: service.origin,
    destination: service.destination,
    routeLabel: CIRCULAR_ROUTE_LINES.has(service.lineLabel) && ADDITIONAL_STOP_IDS.has(stopId)
      ? `${service.origin} -> ${service.destination} -> ${service.origin}（环线）`
      : service.routeLabel,
    departureTime: departure,
    stopOffset: selectedStopOffset,
    isFloatingArrival,
    boardingDate,
    earliestBoardingDate,
    latestBoardingDate,
    stopDates,
    crowd: getCrowdLevel(service.lineLabel, stopId, departure),
  };
}

function buildTripsForDate(date, stopId) {
  return getServicesForDate(date)
    .flatMap((service) => service.departures.map((departure) => buildTrip(service, departure, date, stopId)))
    .filter(Boolean)
    .sort((left, right) => left.boardingDate - right.boardingDate);
}

function getUpcomingTrips(queryDate, stopId, count = 6) {
  const firstDay = startOfDay(queryDate);
  const nextDay = addDays(firstDay, 1);
  return buildTripsForDate(firstDay, stopId)
    .filter((trip) => trip.latestBoardingDate >= queryDate && trip.boardingDate < nextDay)
    .slice(0, count);
}

function getQueryDate() {
  if (state.queryMode === "manual") {
    return parseDateTimeLocal(elements.queryDateTime.value) || new Date();
  }
  return new Date();
}

function getReferenceDayLabel(date, referenceDate) {
  const dayDiff = differenceInCalendarDays(date, referenceDate);
  if (dayDiff === 0) {
    return "今天";
  }
  if (dayDiff === 1) {
    return "明天";
  }
  if (dayDiff === 2) {
    return "后天";
  }

  return date.toLocaleDateString("zh-CN", {
    month: "numeric",
    day: "numeric",
    weekday: "short",
  });
}

function describeWait(fromDate, toDate) {
  const waitMinutes = Math.max(0, Math.round((toDate - fromDate) / (60 * 1000)));
  if (waitMinutes === 0) {
    return "就是现在";
  }

  const days = Math.floor(waitMinutes / 1440);
  const hours = Math.floor((waitMinutes % 1440) / 60);
  const minutes = waitMinutes % 60;
  const parts = [];

  if (days > 0) {
    parts.push(`${days} 天`);
  }
  if (hours > 0) {
    parts.push(`${hours} 小时`);
  }
  if (minutes > 0) {
    parts.push(`${minutes} 分钟`);
  }

  return `${parts.join(" ")}后`;
}

function formatTripTimeDisplay(trip) {
  if (!trip.isFloatingArrival) {
    return formatTime(trip.boardingDate);
  }
  return `${formatTime(trip.earliestBoardingDate)}–${formatTime(trip.latestBoardingDate)}`;
}

function describeTripWait(fromDate, trip) {
  if (!trip.isFloatingArrival) {
    return describeWait(fromDate, trip.boardingDate);
  }

  const minWait = Math.round((trip.earliestBoardingDate - fromDate) / (60 * 1000));
  const maxWait = Math.round((trip.latestBoardingDate - fromDate) / (60 * 1000));

  if (maxWait <= 0) {
    return `可能刚过站或正在进站（±${ARRIVAL_FLUCTUATION_MINUTES} 分钟浮动）`;
  }

  if (minWait <= 0) {
    if (fromDate > trip.boardingDate) {
      return `可能刚过站或即将到站（最晚约 ${maxWait} 分钟后）`;
    }
    return `即将到站（最晚约 ${maxWait} 分钟后）`;
  }

  if (maxWait < 60) {
    return `约 ${minWait}–${maxWait} 分钟后`;
  }

  return `约 ${describeWait(fromDate, trip.boardingDate)}（±${ARRIVAL_FLUCTUATION_MINUTES} 分钟）`;
}

function buildBoardingText(trip, stopId) {
  if (trip.isFloatingArrival) {
    return `${STOPS[stopId].label} 预计 ${formatTripTimeDisplay(trip)} 到站（±${ARRIVAL_FLUCTUATION_MINUTES}分钟）`;
  }
  return `${STOPS[stopId].label} ${formatTime(trip.boardingDate)} 可上车`;
}

function buildDepartureText(trip) {
  if (ORIGIN_VISIBLE_LINES.has(trip.lineLabel)) {
    return `起点为${trip.origin} ${trip.departureTime} 发车`;
  }

  return `起点 ${trip.departureTime} 发车`;
}

function getWalkWarning(trip, stopId) {
  if (stopId !== "dorm") {
    return "";
  }

  return DORM_WALK_LINES.has(trip.lineLabel) ? DORM_WALK_NOTICE : "";
}

function renderClock() {
  const now = new Date();
  elements.currentTime.textContent = formatTime(now);
  elements.currentDate.textContent = formatDateLabel(now);
}

function renderQueryControls(queryDate, profile) {
  const isManual = state.queryMode === "manual";

  elements.modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.queryMode === state.queryMode);
  });

  elements.manualField.classList.toggle("is-hidden", !isManual);
  elements.queryDateTime.disabled = !isManual;
  elements.queryDate.disabled = !isManual;
  elements.queryHour.disabled = !isManual;
  elements.queryMinute.disabled = !isManual;
  elements.activeScheduleLabel.textContent = profile.label;
  elements.queryReferenceText.textContent = state.queryMode === "manual"
    ? formatDateTimeLabel(queryDate)
    : `现在 · ${formatDateTimeLabel(queryDate)}`;
  elements.queryReferenceNote.textContent = "";
  elements.queryReferenceNote.hidden = true;
}

function renderToggle() {
  elements.stopButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.stop === state.selectedStop);
  });
}

function renderCrowdNote(trip) {
  elements.crowdNote.className = "crowd-note is-hidden";
  elements.crowdNote.textContent = "";

  if (!trip.crowd) {
    return;
  }

  elements.crowdNote.className = `crowd-note ${trip.crowd.level}`;
  elements.crowdNote.textContent = trip.crowd.text;
}

function formatTripLineHtml(trip) {
  const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
  const names = {
    "观光车1路": '接驳车1路（一食堂路口<span class="turn-direction">左</span>拐）',
    "观光车2路": '接驳车2路（一食堂路口<span class="turn-direction">右</span>拐）',
  };
  return `${names[trip.lineLabel] || escapeHtml(trip.lineLabel)} · ${escapeHtml(trip.routeLabel)}`;
}

function renderMainTrip(queryDate, stopId) {
  const trips = getUpcomingTrips(queryDate, stopId, 2);
  const nextTrip = trips[0];
  const secondTrip = trips[1];
  if (!nextTrip) {
    elements.selectedStopLabel.textContent = `${STOPS[stopId].label}最近一班`;
    elements.nextDayLabel.textContent = "今天";
    elements.nextTime.textContent = "—";
    elements.nextTime.classList.remove("next-time--range");
    if (elements.nextTimeHint) {
      elements.nextTimeHint.classList.add("is-hidden");
    }
    if (elements.nextMapButton) {
      elements.nextMapButton.classList.add("is-hidden");
      elements.nextMapButton.dataset.lineLabel = "";
    }
    elements.nextLineLabel.textContent = "当天已无可乘班次";
    elements.waitText.textContent = "请查看其他上车点或选择其他日期";
    elements.tripMeta.textContent = "";
    elements.tripMeta.hidden = true;
    elements.walkWarning.classList.add("is-hidden");
    elements.walkWarning.textContent = "";
    elements.crowdNote.className = "crowd-note is-hidden";
    elements.crowdNote.textContent = "";
    elements.secondaryTrip.textContent = "当天没有更多班次";
    return;
  }
  const walkWarning = getWalkWarning(nextTrip, stopId);
  const routeMap = getRouteMapForLine(nextTrip.lineLabel);

  elements.selectedStopLabel.textContent = `${STOPS[stopId].label}最近一班`;
  elements.nextDayLabel.textContent = getReferenceDayLabel(nextTrip.boardingDate, queryDate);
  elements.nextTime.textContent = formatTripTimeDisplay(nextTrip);
  elements.nextTime.classList.toggle("next-time--range", Boolean(nextTrip.isFloatingArrival));
  if (elements.nextTimeHint) {
    elements.nextTimeHint.classList.toggle("is-hidden", !nextTrip.isFloatingArrival);
    elements.nextTimeHint.textContent = `预计到站 ±${ARRIVAL_FLUCTUATION_MINUTES}分钟`;
  }
  if (elements.nextMapButton) {
    elements.nextMapButton.classList.toggle("is-hidden", !routeMap);
    elements.nextMapButton.dataset.lineLabel = routeMap ? nextTrip.lineLabel : "";
  }
  elements.nextLineLabel.innerHTML = formatTripLineHtml(nextTrip);
  elements.waitText.textContent = `${describeTripWait(queryDate, nextTrip)} · ${buildBoardingText(nextTrip, stopId)} · ${buildDepartureText(nextTrip)}`;
  elements.tripMeta.textContent = "";
  elements.tripMeta.hidden = true;
  elements.walkWarning.classList.toggle("is-hidden", !walkWarning);
  elements.walkWarning.textContent = walkWarning;
  renderCrowdNote(nextTrip);
  elements.secondaryTrip.textContent = secondTrip
    ? `下一班 ${formatTripTimeDisplay(secondTrip)}${secondTrip.isFloatingArrival ? "（±2分）" : ""} · （${buildDepartureText(secondTrip)}）`
    : "当天没有更多班次";
}

function createTimelineItem(trip, queryDate, stopId) {
  const item = document.createElement("article");
  const head = document.createElement("div");
  const headMain = document.createElement("div");
  const time = document.createElement("strong");
  const day = document.createElement("span");
  const line = document.createElement("p");
  const meta = document.createElement("p");
  const warning = document.createElement("p");
  const wait = document.createElement("p");

  item.className = "timeline-item";
  head.className = "timeline-head";
  headMain.className = "timeline-head-main";
  time.className = "timeline-time";
  day.className = "timeline-day";
  line.className = "timeline-line";
  meta.className = "timeline-meta";
  warning.className = "timeline-warning";
  wait.className = "timeline-wait";

  time.textContent = formatTripTimeDisplay(trip);
  day.textContent = getReferenceDayLabel(trip.boardingDate, queryDate);
  line.innerHTML = formatTripLineHtml(trip);
  meta.textContent = `（${buildDepartureText(trip)}） · ${buildBoardingText(trip, stopId)}`;
  warning.textContent = getWalkWarning(trip, stopId);
  wait.textContent = describeTripWait(queryDate, trip);

  headMain.appendChild(time);
  if (trip.isFloatingArrival) {
    const floatBadge = document.createElement("span");
    floatBadge.className = "timeline-float-badge";
    floatBadge.textContent = `±${ARRIVAL_FLUCTUATION_MINUTES}分`;
    headMain.appendChild(floatBadge);
  }
  headMain.appendChild(day);
  head.appendChild(headMain);

  const routeMap = getRouteMapForLine(trip.lineLabel);
  if (routeMap) {
    const mapButton = document.createElement("button");
    mapButton.type = "button";
    mapButton.className = "route-map-button route-map-button--compact";
    mapButton.dataset.lineLabel = trip.lineLabel;
    mapButton.innerHTML = `${ROUTE_MAP_ICON_SVG}<span>路线图</span>`;
    mapButton.addEventListener("click", () => openRouteMap(trip.lineLabel));
    head.appendChild(mapButton);
  }

  item.appendChild(head);
  item.appendChild(line);
  item.appendChild(meta);
  if (warning.textContent) {
    item.appendChild(warning);
  }

  if (trip.crowd) {
    const crowd = document.createElement("p");
    crowd.className = `timeline-crowd ${trip.crowd.level}`;
    crowd.textContent = trip.crowd.text;
    item.appendChild(crowd);
  }

  item.appendChild(wait);
  return item;
}

function renderTimeline(queryDate, stopId) {
  const trips = getUpcomingTrips(queryDate, stopId, 7).slice(1);

  elements.timeline.innerHTML = "";
  trips.forEach((trip) => {
    elements.timeline.appendChild(createTimelineItem(trip, queryDate, stopId));
  });
  elements.timelineNote.textContent = `按 ${formatShortDateTime(queryDate)} 查询 ${STOPS[stopId].label}`;
}

async function handleFeedbackSubmit(event) {
  event.preventDefault();

  const text = elements.feedbackText.value.trim();
  const contact = elements.feedbackContact.value.trim();
  const contactText = contact || "未填写";
  const messageWithContact = contact
    ? `${text}\n\n联系方式：${contact}`
    : `${text}\n\n联系方式：未填写`;

  if (!text) {
    elements.feedbackStatus.textContent = "先填写一点意见再提交。";
    return;
  }

  if (!isEmailJsConfigured()) {
    elements.feedbackStatus.textContent = "还没填 EmailJS 配置。请先在 app.js 顶部填写 public key、service id、template id。";
    return;
  }

  elements.feedbackStatus.textContent = "发送中...";

  try {
    await window.emailjs.send(EMAILJS_CONFIG.serviceId, EMAILJS_CONFIG.templateId, {
      message: messageWithContact,
      contact: contactText,
      user_contact: contactText,
      reply_to: contact,
      submitted_at: formatDateTimeLabel(new Date()),
      page_url: window.location.href,
      selected_stop: STOPS[state.selectedStop].label,
      query_mode: state.queryMode === "manual" ? "手动时间" : "按现在",
      query_time: elements.queryReferenceText.textContent,
    });

    elements.feedbackText.value = "";
    elements.feedbackContact.value = "";
    elements.feedbackStatus.textContent = "已经提交意见。";
  } catch (error) {
    elements.feedbackStatus.textContent = "意见提交失败，EmailIJS服务失效。";
  }
}

function render() {
  const queryDate = getQueryDate();
  const profile = resolveDayProfile(queryDate);

  renderClock();
  renderQueryControls(queryDate, profile);
  renderToggle();
  renderMainTrip(queryDate, state.selectedStop);
  renderTimeline(queryDate, state.selectedStop);
}

function setSelectedStop(stopId) {
  if (!STOPS[stopId]) {
    return;
  }

  state.selectedStop = stopId;
  window.localStorage.setItem(STOP_STORAGE_KEY, stopId);
  render();
}

function setQueryMode(mode) {
  if (mode !== "now" && mode !== "manual") {
    return;
  }

  state.queryMode = mode;
  if (mode === "manual" && !elements.queryDateTime.value) {
    setQueryDateTime(new Date());
  }
  render();
}

elements.stopButtons.forEach((button) => {
  button.addEventListener("click", () => setSelectedStop(button.dataset.stop));
});

elements.modeButtons.forEach((button) => {
  button.addEventListener("click", () => setQueryMode(button.dataset.queryMode));
});

[elements.queryDate, elements.queryHour, elements.queryMinute].forEach((control) => {
  control.addEventListener("change", () => {
    syncQueryDateTime();
    if (state.queryMode === "manual") render();
  });
});

elements.queryDateTime.addEventListener("input", () => {
  if (state.queryMode === "manual") {
    render();
  }
});

elements.feedbackForm.addEventListener("submit", handleFeedbackSubmit);

render();
initializeUpdateNotice();
initializeRouteMapModal();
setInterval(() => {
  renderClock();
  if (state.queryMode === "now") {
    render();
  }
}, 30000);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));

      if (window.caches) {
        const cacheKeys = await window.caches.keys();
        await Promise.all(
          cacheKeys
            .filter((key) => key.startsWith("bus-checker-"))
            .map((key) => window.caches.delete(key))
        );
      }
    } catch {
      // Ignore cleanup errors so the page still works as a plain static site.
    }
  });
}
