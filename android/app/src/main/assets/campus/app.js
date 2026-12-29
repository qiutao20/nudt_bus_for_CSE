const EMAILJS_CONFIG = {
  publicKey: "LO15atCFtgwf_cNMb",
  serviceId: "service_pfl0z5l",
  templateId: "template_hfn70fr",
};

const STOP_STORAGE_KEY = "campus-link-stop-preference";
const ANALYTICS_USER_STORAGE_KEY = "campus-link-user-id-v1";
const INSTALL_PROMPT_STORAGE_KEY = "campus-link-install-prompt-dismissed-at-v5";
const INSTALL_PROMPT_VISIT_COUNT_STORAGE_KEY = "campus-link-install-prompt-visit-count-v1";
const INSTALL_PROMPT_MIN_VISITS = 2;
const INSTALL_PROMPT_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
const INSTALL_PROMPT_READY_WAIT_MS = 6500;
const HOLIDAY_NOTICE_START_DATE = "2026-08-03";
const HOLIDAY_NOTICE_END_EXCLUSIVE_DATE = "2026-08-29";
const ANALYTICS_ENDPOINT = window.CAMPUS_LINK_ANALYTICS_ENDPOINT || "./api/analytics";
const ANALYTICS_USER_COOKIE_NAME = "campus_link_user_id_v1";
const APP_VERSION = "v41-query-dividers";
const volatileStorage = new Map();
let refreshedByServiceWorker = false;
let analyticsMemoryUserId = "";

const STOPS = {
  one: {
    id: "one",
    label: "一号院",
    destinationStop: "three",
  },
  three: {
    id: "three",
    label: "三号院",
    selectionLabel: "三号院（去往一号院）",
    destinationStop: "one",
  },
  garden: {
    id: "garden",
    label: "科大佳园",
    destinationStop: "three",
  },
  threeGarden: {
    id: "threeGarden",
    label: "三号院",
    selectionLabel: "三号院（去往科大佳园）",
    originStop: "three",
    destinationStop: "garden",
  },
};

function getStopSelectionLabel(stopId) {
  return STOPS[stopId].selectionLabel || STOPS[stopId].label;
}

const COLLEGE_SHUTTLE_LABELS = ["气海班车", "系统班车", "理学院班车", "空天班车"];
const EXPRESS_BADGE_HTML = '<span class="express-label">（快车）</span>';

const DAY_PROFILES = {
  holiday: { key: "holiday", label: "法定节假日 · 全部班车停运" },
  makeup: { key: "monThu", label: "调休上班 · 按周一运行表" },
  monThu: { key: "monThu", label: "周一至周四运行表" },
  friday: { key: "friday", label: "周五运行表" },
  saturday: { key: "saturday", label: "周六运行表" },
  sunday: { key: "sunday", label: "周日运行表" },
};

// 国办发明电〔2025〕7号，包含连休日期，不能仅按节日当天停运。
// https://www.beijing.gov.cn/fuwu/bmfw/sy/jrts/202511/t20251104_4258838.html
const HOLIDAY_CALENDARS = {
  2026: {
    status: "official",
    holidays: [
      ["2026-01-01", "2026-01-03"],
      ["2026-02-15", "2026-02-23"],
      ["2026-04-04", "2026-04-06"],
      ["2026-05-01", "2026-05-05"],
      ["2026-06-19", "2026-06-21"],
      ["2026-09-25", "2026-09-27"],
      ["2026-10-01", "2026-10-07"],
    ],
    makeupWorkdays: [
      "2026-01-04", "2026-02-14", "2026-02-28",
      "2026-05-09", "2026-09-20", "2026-10-10",
    ],
  },
  // 截至 2026-09-20 未查到官方年度通知，不填入预测放假或调休日期。
  2027: { status: "pending", holidays: [], makeupWorkdays: [] },
};

function createService(lineLabel, dayProfile, originStop, destinationStop, departures, note = "") {
  return {
    lineLabel,
    dayProfile,
    originStop,
    destinationStop,
    routeLabel: `${STOPS[originStop].label} -> ${STOPS[destinationStop].label}`,
    departures,
    note: note || getDefaultServiceNote(lineLabel, originStop),
  };
}

function getDefaultServiceNote(lineLabel, originStop) {
  if (lineLabel !== "8号线") {
    return "";
  }

  return originStop === "one" ? "主楼旁发车" : "系统楼东侧发车";
}

const SERVICES = [
  createService("2号线", "weekday", "garden", "three", ["07:05", "07:20", "14:00"]),
  createService("2号线", "saturday", "garden", "three", ["07:23"]),
  createService("2号线", "weekday", "three", "garden", ["12:05", "17:35"]),
  createService("8号线", "monThu", "one", "three", [
    "07:10", "07:20", "07:30", "09:20", "09:30", "11:25",
    "13:50", "14:00", "15:30", "16:25", "18:55", "21:00",
  ]),
  createService("8号线", "monThu", "three", "one", [
    "07:50", "09:45", "10:00", "12:00", "12:35", "13:45",
    "16:25", "17:05", "17:30", "17:40", "17:55", "18:25",
    "21:00", "21:30", "21:35", "21:55", "22:15",
  ]),
  createService("8号线", "friday", "one", "three", [
    "07:10", "07:20", "07:30", "09:20", "09:30", "11:25",
    "13:50", "14:00", "15:30", "16:25", "18:55", "21:00",
  ]),
  createService("8号线", "friday", "three", "one", [
    "07:50", "09:45", "10:00", "12:00", "12:35", "13:45",
    "16:25", "17:05", "17:30", "17:40", "17:55", "18:25",
    "21:00", "21:35", "21:55", "22:15",
  ]),
  createService("8号线", "saturday", "one", "three", [
    "07:20", "09:30", "11:25", "13:50", "15:30", "18:55",
  ]),
  createService("8号线", "saturday", "three", "one", [
    "07:50", "10:00", "12:00", "12:35", "16:25", "17:30",
    "18:25", "21:35", "22:15",
  ]),
  createService("8号线", "sunday", "one", "three", [
    "07:20", "09:30", "13:50",
  ]),
  createService("8号线", "sunday", "three", "one", [
    "12:35", "17:30", "22:15",
  ]),
  createService("气海班车", "weekday", "three", "one", [
    "07:30", "18:00", "20:30",
  ], "气海学院楼北侧发车"),
  createService("气海班车", "weekday", "one", "three", [
    "08:30", "18:50", "21:10",
  ], "气海学院楼前发车"),
  createService("系统班车", "weekday", "one", "three", [
    "07:25", "14:00",
  ], "老系统楼前发车"),
  createService("系统班车", "weekday", "three", "one", [
    "12:05", "17:50", "21:00",
  ], "系统楼东侧发车"),
  createService("理学院班车", "weekday", "one", "three", [
    "07:15", "20:55",
  ], "主楼旁发车"),
  createService("理学院班车", "weekday", "three", "one", [
    "20:20",
  ], "理学院南侧发车"),
  createService("空天班车", "weekday", "one", "three", [
    "07:25",
  ], "空天楼前发车"),
  createService("空天班车", "weekday", "three", "one", [
    "09:50",
  ], "高超楼前发车"),
];

const elements = {
  currentTime: document.getElementById("currentTime"),
  currentDate: document.getElementById("currentDate"),
  queryResultPanel: document.getElementById("queryResultPanel"),
  activeScheduleLabel: document.getElementById("activeScheduleLabel"),
  queryReferenceText: document.getElementById("queryReferenceText"),
  queryDateTime: document.getElementById("queryDateTime"),
  queryDate: document.getElementById("queryDate"),
  queryHour: document.getElementById("queryHour"),
  queryMinute: document.getElementById("queryMinute"),
  manualField: document.getElementById("manualField"),
  selectedStopLabel: document.getElementById("selectedStopLabel"),
  nextDayLabel: document.getElementById("nextDayLabel"),
  nextTime: document.getElementById("nextTime"),
  nextLineLabel: document.getElementById("nextLineLabel"),
  waitText: document.getElementById("waitText"),
  tripMeta: document.getElementById("tripMeta"),
  secondaryTrip: document.getElementById("secondaryTrip"),
  timeline: document.getElementById("timeline"),
  timelineNote: document.getElementById("timelineNote"),
  nextCard: document.getElementById("nextCard"),
  querySubmit: document.getElementById("querySubmit"),
  visitCounter: document.getElementById("visitCounter"),
  feedbackForm: document.getElementById("feedbackForm"),
  feedbackText: document.getElementById("feedbackText"),
  feedbackContact: document.getElementById("feedbackContact"),
  feedbackStatus: document.getElementById("feedbackStatus"),
  installDialog: document.getElementById("installDialog"),
  installDialogTitle: document.getElementById("installDialogTitle"),
  installDialogBody: document.getElementById("installDialogBody"),
  installSteps: document.getElementById("installSteps"),
  installPrimaryButton: document.getElementById("installPrimaryButton"),
  installSecondaryButton: document.getElementById("installSecondaryButton"),
  installCloseButton: document.getElementById("installCloseButton"),
  holidayNoticeDialog: document.getElementById("holidayNoticeDialog"),
  holidayNoticeConfirmButton: document.getElementById("holidayNoticeConfirmButton"),
  holidayNoticeCloseButton: document.getElementById("holidayNoticeCloseButton"),
  stopButtons: [...document.querySelectorAll("[data-stop]")],
  modeButtons: [...document.querySelectorAll("[data-query-mode]")],
};

const state = {
  selectedStop: readInitialStop(),
  queryMode: "now",
  lastQuery: null,
  installPromptEvent: null,
  installPromptMode: "confirm",
  installPromptWaitTimer: null,
};

initializeManualTimeControls();
setManualQueryDate(new Date());

initializeEmailJs();
render();
renderClock();
initializeEvents();
initializeHolidayNotice();
initializeServiceWorker();
initializeInstallPrompt();
initializeAnalytics();

setInterval(() => {
  renderClock();
  render();
}, 30 * 1000);

function readInitialStop() {
  const params = new URLSearchParams(window.location.search);
  const paramStop = params.get("stop");

  if (paramStop && STOPS[paramStop]) {
    return paramStop;
  }

  const storedStop = readLocalStorageValue(STOP_STORAGE_KEY);
  return STOPS[storedStop] ? storedStop : "one";
}

function initializeEvents() {
  elements.modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const nextMode = button.dataset.queryMode;
      if (state.queryMode === nextMode) {
        return;
      }

      state.queryMode = nextMode;
      setPendingQueryStatus();
      render();
    });
  });

  elements.stopButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const nextStop = button.dataset.stop;
      if (state.selectedStop === nextStop) {
        return;
      }

      state.selectedStop = nextStop;
      writeLocalStorageValue(STOP_STORAGE_KEY, state.selectedStop);
      setPendingQueryStatus();
      render();
    });
  });

  const handleDraftQueryTimeChange = () => {
    setPendingQueryStatus();
    render();
  };
  [elements.queryDate, elements.queryHour, elements.queryMinute].forEach((input) => {
    const updateManualTime = () => {
      elements.queryDateTime.value = elements.queryDate.value
        ? `${elements.queryDate.value}T${elements.queryHour.value}:${elements.queryMinute.value}`
        : "";
      handleDraftQueryTimeChange();
    };
    input.addEventListener("input", updateManualTime);
    input.addEventListener("change", updateManualTime);
  });
  elements.querySubmit.addEventListener("click", handleQuerySubmit);
  elements.feedbackForm.addEventListener("submit", handleFeedbackSubmit);
}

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

function initializeServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  if (!["http:", "https:"].includes(window.location.protocol)) {
    return;
  }

  const hadController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || refreshedByServiceWorker) {
      return;
    }

    refreshedByServiceWorker = true;
    window.location.reload();
  });

  navigator.serviceWorker.register("./sw.js")
    .then((registration) => registration.update().catch(() => {}))
    .catch(() => {});
}

function initializeHolidayNotice() {
  if (!elements.holidayNoticeDialog || !isWithinHolidayNoticeWindow()) {
    return;
  }

  const closeNotice = () => {
    elements.holidayNoticeDialog.hidden = true;
  };

  elements.holidayNoticeConfirmButton.addEventListener("click", closeNotice);
  elements.holidayNoticeCloseButton.addEventListener("click", closeNotice);
  elements.holidayNoticeDialog.addEventListener("click", (event) => {
    if (event.target === elements.holidayNoticeDialog) {
      closeNotice();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !elements.holidayNoticeDialog.hidden) {
      closeNotice();
    }
  });

  window.setTimeout(() => {
    elements.holidayNoticeDialog.hidden = false;
    elements.holidayNoticeConfirmButton.focus();
  }, 0);
}

function isWithinHolidayNoticeWindow(date = new Date()) {
  const start = parseLocalDate(HOLIDAY_NOTICE_START_DATE);
  const endExclusive = parseLocalDate(HOLIDAY_NOTICE_END_EXCLUSIVE_DATE);
  return date >= start && date < endExclusive;
}

function parseLocalDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function initializeInstallPrompt() {
  if (!elements.installDialog) {
    return;
  }

  if (isStandaloneMode()) {
    return;
  }

  recordInstallPromptVisit();

  elements.installPrimaryButton.addEventListener("click", handleInstallPrimaryClick);
  elements.installSecondaryButton.addEventListener("click", () => hideInstallPrompt(true));
  elements.installCloseButton.addEventListener("click", () => hideInstallPrompt(true));
  elements.installDialog.addEventListener("click", (event) => {
    if (event.target === elements.installDialog) {
      hideInstallPrompt(true);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !elements.installDialog.hidden) {
      hideInstallPrompt(true);
    }
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.installPromptEvent = event;

    if (state.installPromptMode === "waiting" && !elements.installDialog.hidden) {
      presentNativeInstallPrompt();
      return;
    }

    if (shouldShowInstallPrompt() && !elements.installDialog.hidden && !hasOpenHolidayNotice()) {
      showInstallPrompt("native");
    }
  });

  window.addEventListener("appinstalled", () => {
    state.installPromptEvent = null;
    clearInstallPromptWaitTimer();
    hideInstallPrompt(false);
  });

  window.setTimeout(() => {
    if (!shouldShowInstallPrompt() || !hasInstallPromptVisitThreshold() || isStandaloneMode() || !elements.installDialog.hidden || hasOpenHolidayNotice()) {
      return;
    }

    showInstallPrompt(getInitialInstallPromptMode());
  }, 0);
}

function hasOpenHolidayNotice() {
  return Boolean(elements.holidayNoticeDialog && !elements.holidayNoticeDialog.hidden);
}

function isStandaloneMode() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function isIosLikeBrowser() {
  const userAgent = window.navigator.userAgent || "";
  const isTouchMac = window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1;
  return /iphone|ipad|ipod/i.test(userAgent) || isTouchMac;
}

function isAndroidEdge() {
  return /android/i.test(window.navigator.userAgent || "") && /edga\//i.test(window.navigator.userAgent || "");
}

function isDesktopEdge() {
  const userAgent = window.navigator.userAgent || "";
  return /edg\//i.test(userAgent) && !isIosLikeBrowser() && !/android/i.test(userAgent);
}

function getInitialInstallPromptMode() {
  if (state.installPromptEvent) {
    return "native";
  }

  return "confirm";
}

function recordInstallPromptVisit() {
  const visitCount = Number(readLocalStorageValue(INSTALL_PROMPT_VISIT_COUNT_STORAGE_KEY));
  const nextVisitCount = Number.isFinite(visitCount) ? visitCount + 1 : 1;
  writeLocalStorageValue(INSTALL_PROMPT_VISIT_COUNT_STORAGE_KEY, String(nextVisitCount));
}

function hasInstallPromptVisitThreshold() {
  const visitCount = Number(readLocalStorageValue(INSTALL_PROMPT_VISIT_COUNT_STORAGE_KEY));
  return Number.isFinite(visitCount) && visitCount >= INSTALL_PROMPT_MIN_VISITS;
}

function shouldShowInstallPrompt() {
  const dismissedAt = Number(readLocalStorageValue(INSTALL_PROMPT_STORAGE_KEY));
  return !Number.isFinite(dismissedAt) || Date.now() - dismissedAt > INSTALL_PROMPT_SNOOZE_MS;
}

function rememberInstallPromptDismissal() {
  writeLocalStorageValue(INSTALL_PROMPT_STORAGE_KEY, String(Date.now()));
}

function showInstallPrompt(mode) {
  state.installPromptMode = mode;

  const isManual = mode === "manual";
  const isWaiting = mode === "waiting";
  const canUseNativePrompt = mode === "native" && state.installPromptEvent;

  elements.installDialogTitle.textContent = getInstallPromptTitle(mode);
  elements.installDialogBody.textContent = getInstallPromptMessage(mode);
  elements.installSteps.hidden = !isManual;
  renderInstallSteps(isManual ? getManualInstallSteps() : []);
  elements.installPrimaryButton.textContent = getInstallPromptPrimaryText(mode);
  elements.installSecondaryButton.textContent = isWaiting ? "取消" : "暂不添加";
  elements.installPrimaryButton.classList.toggle("is-wide", isManual);
  elements.installSecondaryButton.hidden = isManual;
  elements.installPrimaryButton.disabled = isWaiting;
  elements.installPrimaryButton.setAttribute("aria-busy", isWaiting ? "true" : "false");

  if (canUseNativePrompt) {
    elements.installDialogBody.textContent = "是否把「去三号院上班」添加到桌面？点击添加后，手机会弹出系统安装确认。";
  }

  elements.installDialog.hidden = false;
  (isWaiting ? elements.installSecondaryButton : elements.installPrimaryButton).focus();
}

function getInstallPromptTitle(mode) {
  if (mode === "waiting") {
    return "正在准备安装提示...";
  }

  if (mode === "manual") {
    return "无法自动添加";
  }

  return "添加到桌面？";
}

function getInstallPromptMessage(mode) {
  if (mode === "waiting") {
    return "请稍等，浏览器正在准备系统安装确认框。准备好后会自动打开。";
  }

  if (mode === "manual") {
    return getManualInstallMessage();
  }

  return "是否把「去三号院上班」添加到桌面？点击添加后，如果手机安装提示还没准备好，会先等待几秒。";
}

function getInstallPromptPrimaryText(mode) {
  if (mode === "manual") {
    return "知道了";
  }

  if (mode === "waiting") {
    return "准备中...";
  }

  return "添加";
}

function getManualInstallMessage() {
  if (isIosLikeBrowser()) {
    return "在浏览器分享菜单里选择“添加到桌面”，即可把这个小工具放到桌面。";
  }

  if (isAndroidEdge()) {
    return "Edge 安卓版可能不会稳定弹出系统安装框。请通过浏览器菜单添加；如果只出现“创建快捷方式”，确认后也会在桌面生成入口。";
  }

  if (isDesktopEdge()) {
    return "Edge 桌面版可通过地址栏右侧的应用图标安装；如果没有看到图标，请在浏览器菜单里选择“应用”并安装此站点。";
  }

  return "如果浏览器没有弹出安装确认，请在地址栏或浏览器菜单里选择“安装应用”或“添加到桌面”。";
}

function getManualInstallSteps() {
  if (isIosLikeBrowser()) {
    return [
      "打开浏览器分享菜单。",
      "选择“添加到桌面”。",
      "确认名称后点击“添加”。",
    ];
  }

  if (isAndroidEdge()) {
    return [
      "点击 Edge 浏览器菜单按钮。",
      "选择“添加到手机”或“添加到桌面”。",
      "如果出现“创建快捷方式”，确认后会在桌面生成入口。",
    ];
  }

  if (isDesktopEdge()) {
    return [
      "点击地址栏右侧的应用图标，或打开 Edge 菜单。",
      "选择“应用”或“更多工具”里的“安装此站点为应用”。",
      "安装后可在 edge://apps 里创建桌面快捷方式。",
    ];
  }

  return [
    "打开浏览器分享或菜单按钮。",
    "选择“安装应用”或“添加到桌面”。",
    "确认名称后点击“添加”。",
  ];
}

function renderInstallSteps(steps) {
  elements.installSteps.replaceChildren(...steps.map((step) => {
    const item = document.createElement("li");
    item.textContent = step;
    return item;
  }));
}

function hideInstallPrompt(rememberDismissal) {
  clearInstallPromptWaitTimer();
  elements.installDialog.hidden = true;
  elements.installPrimaryButton.disabled = false;
  elements.installPrimaryButton.setAttribute("aria-busy", "false");

  if (rememberDismissal) {
    rememberInstallPromptDismissal();
  }
}

async function handleInstallPrimaryClick() {
  if (state.installPromptMode === "manual") {
    hideInstallPrompt(true);
    return;
  }

  if (!state.installPromptEvent) {
    waitForNativeInstallPrompt();
    return;
  }

  await presentNativeInstallPrompt();
}

function waitForNativeInstallPrompt() {
  clearInstallPromptWaitTimer();
  showInstallPrompt("waiting");

  state.installPromptWaitTimer = window.setTimeout(() => {
    state.installPromptWaitTimer = null;

    if (state.installPromptMode === "waiting" && !elements.installDialog.hidden) {
      showInstallPrompt("manual");
    }
  }, INSTALL_PROMPT_READY_WAIT_MS);
}

function clearInstallPromptWaitTimer() {
  if (!state.installPromptWaitTimer) {
    return;
  }

  window.clearTimeout(state.installPromptWaitTimer);
  state.installPromptWaitTimer = null;
}

async function presentNativeInstallPrompt() {
  const installPromptEvent = state.installPromptEvent;
  if (!installPromptEvent) {
    waitForNativeInstallPrompt();
    return;
  }

  clearInstallPromptWaitTimer();
  state.installPromptMode = "native";
  elements.installPrimaryButton.disabled = true;
  elements.installPrimaryButton.setAttribute("aria-busy", "true");
  elements.installPrimaryButton.textContent = "打开中...";

  try {
    await installPromptEvent.prompt();
    state.installPromptEvent = null;
    const choice = await installPromptEvent.userChoice;
    hideInstallPrompt(choice?.outcome !== "accepted");
  } catch (error) {
    state.installPromptEvent = null;
    showInstallPrompt("manual");
  }
}

function initializeAnalytics() {
  elements.visitCounter.hidden = false;
  elements.visitCounter.textContent = APP_VERSION;

  trackAnalytics("visit", {
    path: window.location.pathname,
    localDateTime: formatDateTimeLocal(new Date()),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
  })
    .then((payload) => {
      if (Number.isFinite(payload.visitCount)) {
        elements.visitCounter.textContent = `累计访问量：${payload.visitCount} · ${APP_VERSION}`;
        elements.visitCounter.hidden = false;
        return;
      }

      elements.visitCounter.textContent = APP_VERSION;
      elements.visitCounter.hidden = false;
    })
    .catch(() => {
      elements.visitCounter.textContent = APP_VERSION;
      elements.visitCounter.hidden = false;
    });
}

function readLocalStorageValue(key) {
  if (volatileStorage.has(key)) {
    return volatileStorage.get(key);
  }

  const storage = getStorage("localStorage");
  if (!storage) {
    return "";
  }

  try {
    const value = storage.getItem(key) || "";
    if (value) {
      volatileStorage.set(key, value);
    }
    return value;
  } catch (error) {
    return "";
  }
}

function writeLocalStorageValue(key, value) {
  volatileStorage.set(key, value);

  const storage = getStorage("localStorage");
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(key, value);
    return true;
  } catch (error) {
    return false;
  }
}

function getStorage(name) {
  try {
    return window[name] || null;
  } catch (error) {
    return null;
  }
}

function readCookieValue(name) {
  try {
    const encodedName = `${encodeURIComponent(name)}=`;
    const item = document.cookie
      .split("; ")
      .find((cookie) => cookie.startsWith(encodedName));
    return item ? decodeURIComponent(item.slice(encodedName.length)) : "";
  } catch (error) {
    return "";
  }
}

function writeCookieValue(name, value, maxAgeSeconds) {
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = [
      `${encodeURIComponent(name)}=${encodeURIComponent(value)}`,
      `Max-Age=${maxAgeSeconds}`,
      "Path=/",
      "SameSite=Lax",
    ].join("; ") + secure;
    return true;
  } catch (error) {
    return false;
  }
}

function getAnalyticsUserId() {
  const storedUserId = readLocalStorageValue(ANALYTICS_USER_STORAGE_KEY)
    || readCookieValue(ANALYTICS_USER_COOKIE_NAME)
    || analyticsMemoryUserId;
  if (isAnalyticsUserId(storedUserId)) {
    rememberAnalyticsUserId(storedUserId);
    return storedUserId;
  }

  const randomPart = window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  const nextUserId = `u-${randomPart}`.slice(0, 80);
  rememberAnalyticsUserId(nextUserId);
  return nextUserId;
}

function isAnalyticsUserId(value) {
  return /^[A-Za-z0-9_-]{6,80}$/.test(value || "");
}

function rememberAnalyticsUserId(userId) {
  analyticsMemoryUserId = userId;
  writeLocalStorageValue(ANALYTICS_USER_STORAGE_KEY, userId);
  writeCookieValue(ANALYTICS_USER_COOKIE_NAME, userId, 365 * 24 * 60 * 60);
}

function getClientContext() {
  return {
    deviceType: getDeviceType(),
    browserType: getBrowserType(),
    osType: getOsType(),
    accessMode: getAccessMode(),
  };
}

function getDeviceType() {
  const userAgent = window.navigator.userAgent || "";
  const userAgentData = window.navigator.userAgentData;

  if (/ipad|tablet/i.test(userAgent) || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1)) {
    return "tablet";
  }
  if (userAgentData?.mobile || /mobile|iphone|ipod|android.*mobile/i.test(userAgent)) {
    return "mobile";
  }
  if (/android/i.test(userAgent)) {
    return "tablet";
  }
  return "desktop";
}

function getBrowserType() {
  const userAgent = window.navigator.userAgent || "";
  const brands = window.navigator.userAgentData?.brands || [];
  const brandNames = brands.map((brand) => brand.brand).join(" ");

  if (/micromessenger/i.test(userAgent)) {
    return "WeChat";
  }
  if (/edg(?:a|ios)?\//i.test(userAgent) || /Microsoft Edge/i.test(brandNames)) {
    return "Edge";
  }
  if (/firefox|fxios/i.test(userAgent)) {
    return "Firefox";
  }
  if (/crios|chrome|chromium/i.test(userAgent) || /Google Chrome|Chromium/i.test(brandNames)) {
    return "Chrome";
  }
  if (/safari/i.test(userAgent)) {
    return "Safari";
  }
  return "unknown";
}

function getOsType() {
  const userAgent = window.navigator.userAgent || "";
  const platform = window.navigator.userAgentData?.platform || window.navigator.platform || "";

  if (/iphone|ipad|ipod/i.test(userAgent) || (platform === "MacIntel" && window.navigator.maxTouchPoints > 1)) {
    return "iOS";
  }
  if (/android/i.test(userAgent) || /Android/i.test(platform)) {
    return "Android";
  }
  if (/win/i.test(platform) || /windows/i.test(userAgent)) {
    return "Windows";
  }
  if (/mac/i.test(platform) || /mac os/i.test(userAgent)) {
    return "macOS";
  }
  if (/linux/i.test(platform) || /linux/i.test(userAgent)) {
    return "Linux";
  }
  return "unknown";
}

function getAccessMode() {
  if (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true) {
    return "pwa";
  }
  if (window.matchMedia("(display-mode: fullscreen)").matches) {
    return "fullscreen";
  }
  if (window.matchMedia("(display-mode: minimal-ui)").matches) {
    return "minimal-ui";
  }
  return "browser";
}

async function handleQuerySubmit(event) {
  event.preventDefault();

  const queryDate = getDraftQueryDate();
  const trips = getUpcomingTrips(queryDate, state.selectedStop, 6);
  const queryId = createAnalyticsEventId("q");
  setManualQueryDate(queryDate);
  state.lastQuery = {
    date: queryDate,
    mode: state.queryMode,
    stopId: state.selectedStop,
    queryId,
    trips,
  };
  writeLocalStorageValue(STOP_STORAGE_KEY, state.selectedStop);
  render();

  const nextTrip = trips[0] || null;
  trackAnalytics("demand", buildDemandPayload(queryId, queryDate, state.selectedStop, nextTrip)).catch(() => {});

  window.requestAnimationFrame(() => {
    elements.queryResultPanel.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  });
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
    elements.feedbackStatus.textContent = "意见提交暂不可用，请稍后再试。";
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
      selected_stop: getStopSelectionLabel(state.selectedStop),
      query_mode: state.queryMode === "manual" ? "手动时间" : "现在出发",
      query_time: elements.queryReferenceText.textContent,
    });

    elements.feedbackText.value = "";
    elements.feedbackContact.value = "";
    elements.feedbackStatus.textContent = "已经提交意见。";
  } catch (error) {
    elements.feedbackStatus.textContent = "意见提交失败，EmailJS 服务暂时不可用。";
  }
}

function buildDemandPayload(queryId, queryDate, stopId, nextTrip) {
  const destinationStop = nextTrip?.destinationStop || STOPS[stopId].destinationStop;

  return {
    queryId,
    originStop: stopId,
    originLabel: getStopSelectionLabel(stopId),
    destinationStop,
    destinationLabel: STOPS[destinationStop].label,
    queryDateTime: queryDate.toISOString(),
    queryDateTimeLocal: formatDateTimeLocal(queryDate),
    dayProfile: resolveDayProfile(queryDate).key,
    matchedTrip: nextTrip ? {
      lineLabel: nextTrip.lineLabel,
      departureTime: nextTrip.departureTime,
      boardingDateTime: nextTrip.boardingDate.toISOString(),
      boardingDateTimeLocal: formatDateTimeLocal(nextTrip.boardingDate),
      note: nextTrip.note,
    } : null,
  };
}

function createAnalyticsEventId(prefix) {
  const randomPart = window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}-${randomPart}`.slice(0, 100);
}

async function trackAnalytics(type, payload) {
  if (!ANALYTICS_ENDPOINT) {
    throw new Error("Analytics endpoint is not configured");
  }

  const eventDate = new Date();
  const enrichedPayload = {
    ...payload,
    userId: getAnalyticsUserId(),
    eventLocalDateTime: formatDateTimeLocal(eventDate),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
    ...getClientContext(),
  };

  const response = await fetch(ANALYTICS_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ type, payload: enrichedPayload }),
    cache: "no-store",
    keepalive: type === "visit",
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.ok === false) {
    throw new Error(data.error || `Analytics HTTP ${response.status}`);
  }

  return data;
}

function resolveDayProfile(date) {
  const calendarDay = resolveCalendarDay(date);
  if (calendarDay === "holiday") {
    return DAY_PROFILES.holiday;
  }
  if (calendarDay === "makeup") {
    return DAY_PROFILES.makeup;
  }
  const profile = resolveRegularDayProfile(date);
  if (calendarDay === "unknown") {
    return { ...profile, label: `${profile.label} · ${date.getFullYear()}年节假日安排待更新，仅供参考` };
  }
  return profile;
}

function resolveCalendarDay(date) {
  const calendar = HOLIDAY_CALENDARS[date.getFullYear()];
  if (!calendar || calendar.status !== "official") {
    return "unknown";
  }
  const dateKey = formatDateTimeLocal(date).slice(0, 10);
  if (calendar.holidays.some(([start, end]) => dateKey >= start && dateKey <= end)) {
    return "holiday";
  }
  return calendar.makeupWorkdays.includes(dateKey) ? "makeup" : "regular";
}

function resolveRegularDayProfile(date) {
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

function isWeekday(date) {
  const calendarDay = resolveCalendarDay(date);
  if (calendarDay === "holiday") return false;
  if (calendarDay === "makeup") return true;
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

function getServicesForDate(date, stopId) {
  const profile = resolveDayProfile(date);
  if (profile.key === "holiday") return [];

  return SERVICES
    .filter((service) => service.originStop === (STOPS[stopId].originStop || stopId)
      && (service.destinationStop === STOPS[stopId].destinationStop
        || (stopId === "threeGarden" && service.destinationStop === "one")))
    .filter((service) => service.dayProfile === profile.key || (service.dayProfile === "weekday" && isWeekday(date)));
}

function buildDateAtTime(date, hhmm) {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes, 0, 0);
}

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, date.getHours(), date.getMinutes(), 0, 0);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function differenceInCalendarDays(later, earlier) {
  return Math.round((startOfDay(later) - startOfDay(earlier)) / (24 * 60 * 60 * 1000));
}

function buildTrip(service, departure, date) {
  return {
    lineLabel: service.lineLabel,
    originStop: service.originStop,
    destinationStop: service.destinationStop,
    routeLabel: service.routeLabel,
    departureTime: departure,
    boardingDate: buildDateAtTime(date, departure),
    note: resolveCalendarDay(date) === "unknown"
      ? `${date.getFullYear()}年节假日安排待更新，班次仅供参考。${service.note}`
      : service.note,
  };
}

function buildTripsForDate(date, stopId) {
  return getServicesForDate(date, stopId)
    .flatMap((service) => service.departures.map((departure) => buildTrip(service, departure, date)))
    .sort((left, right) => left.boardingDate - right.boardingDate || left.lineLabel.localeCompare(right.lineLabel, "zh-CN"));
}

function getUpcomingTrips(queryDate, stopId, count = 6) {
  return buildTripsForDate(queryDate, stopId)
    .filter((trip) => trip.boardingDate >= queryDate)
    .slice(0, count);
}

function initializeManualTimeControls() {
  for (const [select, count] of [[elements.queryHour, 24], [elements.queryMinute, 60]]) {
    for (let value = 0; value < count; value += 1) {
      const option = document.createElement("option");
      option.value = option.textContent = String(value).padStart(2, "0");
      select.appendChild(option);
    }
  }
}

function setManualQueryDate(date) {
  const value = formatDateTimeLocal(date);
  elements.queryDateTime.value = value;
  elements.queryDate.value = value.slice(0, 10);
  elements.queryHour.value = value.slice(11, 13);
  elements.queryMinute.value = value.slice(14, 16);
}

function getDraftQueryDate() {
  if (state.queryMode === "manual") {
    return parseDateTimeLocal(elements.queryDateTime.value) || new Date();
  }
  return new Date();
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

function isCollegeShuttle(trip) {
  return COLLEGE_SHUTTLE_LABELS.includes(trip.lineLabel);
}

function formatTripTime(date, trip) {
  return `${formatTime(date)}${isCollegeShuttle(trip) ? EXPRESS_BADGE_HTML : ""}`;
}

function formatTripShortDateTime(date, trip) {
  return `${formatShortDateTime(date)}${isCollegeShuttle(trip) ? EXPRESS_BADGE_HTML : ""}`;
}

function formatDateTimeLocal(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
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

function renderClock() {
  const now = new Date();
  elements.currentTime.textContent = formatTime(now);
  elements.currentDate.textContent = formatDateLabel(now);
}

function render() {
  const draftQueryDate = getDraftQueryDate();
  const queryControlsMatchResult = controlsMatchLastQuery();
  const referenceDate = queryControlsMatchResult ? state.lastQuery.date : draftQueryDate;
  const profile = resolveDayProfile(referenceDate);

  renderQueryControls(draftQueryDate, profile, queryControlsMatchResult);
  renderToggle();

  if (!queryControlsMatchResult) {
    renderEmptyResult();
    return;
  }

  renderMainTrip(state.lastQuery.date, state.lastQuery.stopId);
  renderTimeline(state.lastQuery.date, state.lastQuery.stopId);
}

function renderQueryControls(queryDate, profile, queryControlsMatchResult) {
  const isManual = state.queryMode === "manual";

  elements.modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.queryMode === state.queryMode);
  });

  elements.manualField.classList.toggle("is-hidden", !isManual);
  [elements.queryDate, elements.queryHour, elements.queryMinute].forEach((input) => {
    input.disabled = !isManual;
  });
  elements.activeScheduleLabel.textContent = profile.label;
  elements.queryReferenceText.textContent = queryControlsMatchResult
    ? `查询的出发时间：${formatDateTimeLabel(state.lastQuery.date)}`
    : `待查询 · ${isManual ? formatDateTimeLabel(queryDate) : `现在 · ${formatDateTimeLabel(queryDate)}`}`;
}

function controlsMatchLastQuery() {
  if (!state.lastQuery) {
    return false;
  }

  if (state.selectedStop !== state.lastQuery.stopId || state.queryMode !== state.lastQuery.mode) {
    return false;
  }

  if (state.queryMode === "manual") {
    return elements.queryDateTime.value === formatDateTimeLocal(state.lastQuery.date);
  }

  return true;
}

function renderToggle() {
  elements.stopButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.stop === state.selectedStop);
  });
}

function renderEmptyResult() {
  elements.selectedStopLabel.textContent = `${getStopSelectionLabel(state.selectedStop)}待查询`;
  elements.nextDayLabel.textContent = "--";
  elements.nextTime.textContent = "--:--";
  elements.nextLineLabel.textContent = "选择从哪上车和时间后点击查询";
  elements.waitText.textContent = "查询后会显示最近一班。";
  elements.tripMeta.hidden = true;
  elements.tripMeta.textContent = "";
  elements.secondaryTrip.textContent = "";
  elements.timeline.innerHTML = "";
  elements.timelineNote.textContent = "点击查询后显示后续班次。";
}

function setPendingQueryStatus() {
  state.lastQuery = null;
}

function renderGardenDriverReminder(trip, stopId) {
  return stopId === "threeGarden" && !["2号线", "8号线"].includes(trip.lineLabel)
    ? '<strong class="driver-reminder">乘车时请提醒司机科大佳园有下</strong>'
    : "";
}

function renderMainTrip(queryDate, stopId) {
  const trips = state.lastQuery?.trips || getUpcomingTrips(queryDate, stopId, 6);
  const nextTrip = trips[0];
  const secondTrip = trips[1];

  elements.selectedStopLabel.textContent = `${getStopSelectionLabel(stopId)}最近一班`;

  if (!nextTrip) {
    elements.nextDayLabel.textContent = "--";
    elements.nextTime.textContent = "--:--";
    elements.nextLineLabel.textContent = "查询当天已无可乘班次";
    elements.waitText.textContent = "可通过手动时间查询其他日期的班次。";
    elements.tripMeta.hidden = true;
    elements.tripMeta.textContent = "";
    elements.secondaryTrip.textContent = "";
    return;
  }

  elements.nextDayLabel.textContent = getReferenceDayLabel(nextTrip.boardingDate, queryDate);
  elements.nextTime.innerHTML = formatTripTime(nextTrip.boardingDate, nextTrip);
  elements.nextLineLabel.innerHTML = `${nextTrip.lineLabel} · ${nextTrip.routeLabel}${renderGardenDriverReminder(nextTrip, stopId)}`;
  elements.waitText.innerHTML = `${describeWait(queryDate, nextTrip.boardingDate)} · ${STOPS[stopId].label} ${formatTripTime(nextTrip.boardingDate, nextTrip)} 发车`;
  elements.tripMeta.hidden = !nextTrip.note;
  elements.tripMeta.textContent = nextTrip.note || "";
  elements.secondaryTrip.innerHTML = secondTrip
    ? `再下一班：${secondTrip.lineLabel} · ${formatTripShortDateTime(secondTrip.boardingDate, secondTrip)}${renderGardenDriverReminder(secondTrip, stopId)}`
    : "当前筛选下暂无再下一班。";
}

function renderTimeline(queryDate, stopId) {
  const trips = state.lastQuery?.trips || getUpcomingTrips(queryDate, stopId, 6);

  elements.timeline.innerHTML = "";

  if (!trips.length) {
    const empty = document.createElement("p");
    empty.className = "timeline-note";
    empty.textContent = "查询当天已无可乘班次。";
    elements.timeline.appendChild(empty);
    elements.timelineNote.textContent = "";
    return;
  }

  trips.slice(1).forEach((trip) => {
    const item = document.createElement("article");
    item.className = "timeline-item";
    item.innerHTML = `
      <div class="timeline-head">
        <span class="timeline-time">${formatTripTime(trip.boardingDate, trip)}</span>
        <span class="timeline-day">${getReferenceDayLabel(trip.boardingDate, queryDate)}</span>
      </div>
      <p class="timeline-line">${trip.lineLabel} · ${trip.routeLabel}${renderGardenDriverReminder(trip, stopId)}</p>
      <p class="timeline-wait">${describeWait(queryDate, trip.boardingDate)} · ${formatShortDateTime(trip.boardingDate)}</p>
      ${trip.note ? `<p class="timeline-meta">${trip.note}</p>` : ""}
    `;
    elements.timeline.appendChild(item);
  });

  elements.timelineNote.textContent = trips.length > 1
    ? `已按发车时间排序，展示最近 ${trips.length - 1} 个后续班次。`
    : "当前查询下只找到这一班。";
}
