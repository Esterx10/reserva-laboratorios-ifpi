(function () {
  "use strict";

  const API_BASE_URL = "https://reserva-laboratorios-ifpi.onrender.com/api/reservas";
  const LABS_API_URL = "https://reserva-laboratorios-ifpi.onrender.com/api/laboratorios";
  const AUTH_API_URL = "https://reserva-laboratorios-ifpi.onrender.com/api/auth";

  const STORAGE_KEYS = {
    profile: "lab_active_profile_v1",
    user: "lab_logged_user_v1",
    profilePrefs: "lab_profile_prefs_v1",
    language: "lab_lang_v1",
    fontScale: "lab_a11y_font_scale_v1",
    highContrast: "lab_a11y_high_contrast_v1"
  };

  const FONT_LIMITS = {
    min: 80,
    max: 150,
    step: 10,
    defaultScale: 100
  };

  const SHIFTS = [
    {
      id: "manha",
      title: "Turno da Manhã (07:00 às 12:20)",
      slots: [
        { id: "slot-1", time: "07:00 - 08:00", period: "1º Horário - Manhã" },
        { id: "slot-2", time: "08:00 - 09:00", period: "2º Horário - Manhã" },
        { id: "slot-3", time: "09:00 - 10:00", period: "3º Horário - Manhã" },
        { id: "slot-4", time: "10:20 - 11:20", period: "4º Horário - Manhã" },
        { id: "slot-5", time: "11:20 - 12:20", period: "5º Horário - Manhã" }
      ]
    },
    {
      id: "tarde",
      title: "Turno da Tarde (13:00 às 17:20)",
      slots: [
        { id: "slot-6", time: "13:00 - 14:00", period: "6º Horário - Tarde" },
        { id: "slot-7", time: "14:00 - 15:00", period: "7º Horário - Tarde" },
        { id: "slot-8", time: "15:20 - 16:20", period: "8º Horário - Tarde" },
        { id: "slot-9", time: "16:20 - 17:20", period: "9º Horário - Tarde" }
      ]
    },
    {
      id: "noite",
      title: "Turno da Noite (18:00 às 22:00)",
      slots: [
        { id: "slot-10", time: "18:00 - 19:00", period: "10º Horário - Noite" },
        { id: "slot-11", time: "19:00 - 20:00", period: "11º Horário - Noite" },
        { id: "slot-12", time: "20:00 - 21:00", period: "12º Horário - Noite" },
        { id: "slot-13", time: "21:00 - 22:00", period: "13º Horário - Noite" }
      ]
    }
  ];

  const DEFAULT_LABS_META = [
    { dbId: 1, id: "lab-1", name: "Laboratório 01" },
    { dbId: 2, id: "lab-2", name: "Laboratório 02" },
    { dbId: 3, id: "lab-3", name: "Laboratório 03" },
    { dbId: 4, id: "lab-4", name: "Laboratório 04" }
  ];

  // Estado da aplicação
  let labsData = [];
  let activeLabId = "lab-1";
  let activeProfile = "professor";
  let currentUser = null;
  let activeStatusFilter = "todos";
  let activeShiftFilter = "manha";
  let currentLang = "pt-BR";
  let selectedDate = getTodayDateString();
  let currentFontScale = FONT_LIMITS.defaultScale;
  let isHighContrast = false;
  let pendingReservation = null;
  let pendingCancellation = null;
  let lastFocusedTrigger = null;
  let lastFocusedCancelTrigger = null;
  let toastTimerId = null;
  let isRequestInFlight = false;

  // Referências DOM
  const dom = {
    html: document.documentElement,
    tablist: document.getElementById("lab-tablist"),
    labAdminActions: document.getElementById("lab-admin-actions"),
    btnNewLab: document.getElementById("btn-novo-lab"),
    btnDeleteLab: document.getElementById("btn-excluir-lab"),
    newLabDialog: document.getElementById("modal-novo-lab"),
    newLabForm: document.getElementById("form-novo-lab"),
    inputLabName: document.getElementById("input-nome-lab"),
    errorLabName: document.getElementById("erro-nome-lab"),
    btnCloseNewLab: document.getElementById("btn-fechar-novo-lab"),
    btnCancelNewLab: document.getElementById("btn-cancelar-novo-lab"),
    deleteLabDialog: document.getElementById("modal-excluir-lab"),
    deleteLabName: document.getElementById("delete-lab-nome"),
    btnCloseDeleteLab: document.getElementById("btn-fechar-excluir-lab"),
    btnKeepLab: document.getElementById("btn-manter-lab"),
    btnConfirmDeleteLab: document.getElementById("btn-confirmar-exclusao-lab"),
    schedulePanel: document.getElementById("painel-agenda"),
    scheduleTitle: document.getElementById("titulo-agenda"),
    scheduleDate: document.getElementById("data-agenda"),
    btnPrintSchedule: document.getElementById("btn-imprimir-agenda"),
    weekDaysList: document.getElementById("week-days-list"),
    btnPrevDay: document.getElementById("btn-prev-day"),
    btnToday: document.getElementById("btn-today"),
    btnNextDay: document.getElementById("btn-next-day"),
    inputDateAgenda: document.getElementById("input-data-agenda"),
    countTodos: document.getElementById("count-todos"),
    countAvail: document.getElementById("count-avail"),
    countPend: document.getElementById("count-pend"),
    countRes: document.getElementById("count-res"),
    scheduleShifts: document.getElementById("grade-horaria-turnos"),
    conflictAlert: document.getElementById("conflict-alert"),
    conflictAlertLive: document.getElementById("conflict-alert-live"),
    conflictAlertMsg: document.getElementById("conflict-alert-msg"),
    conflictAlertDetail: document.getElementById("conflict-alert-detail"),
    btnCloseConflictAlert: document.getElementById("btn-fechar-conflito"),
    liveFeedback: document.getElementById("live-feedback"),
    toastRegion: document.getElementById("toast-region"),
    reserveDialog: document.getElementById("modal-reserva"),
    modalLabName: document.getElementById("modal-lab-nome"),
    modalSlotTime: document.getElementById("modal-slot-horario"),
    reserveForm: document.getElementById("form-reserva"),
    inputProfessor: document.getElementById("input-professor"),
    inputSubject: document.getElementById("input-disciplina"),
    inputActivity: document.getElementById("input-atividade"),
    multiSlotGroup: document.getElementById("multi-slot-group"),
    multiSlotList: document.getElementById("multi-slot-list"),
    errorProfessor: document.getElementById("erro-professor"),
    errorSubject: document.getElementById("erro-disciplina"),
    btnCloseModal: document.getElementById("btn-fechar-modal"),
    btnCancelModal: document.getElementById("btn-cancelar-reserva"),
    cancelDialog: document.getElementById("modal-cancelamento"),
    cancelLabName: document.getElementById("cancel-lab-nome"),
    cancelSlotTime: document.getElementById("cancel-slot-horario"),
    cancelSubject: document.getElementById("cancel-slot-disciplina"),
    cancelProfessor: document.getElementById("cancel-slot-professor"),
    btnCloseCancelModal: document.getElementById("btn-fechar-cancelamento"),
    btnKeepReservation: document.getElementById("btn-manter-reserva"),
    btnConfirmCancellation: document.getElementById("btn-confirmar-cancelamento"),
    btnFontDecrease: document.getElementById("btn-font-decrease"),
    btnFontIncrease: document.getElementById("btn-font-increase"),
    fontScaleIndicator: document.getElementById("font-scale-indicator"),
    btnHighContrast: document.getElementById("btn-high-contrast"),
    labelThemeBtn: document.getElementById("label-theme-btn"),
    btnLangPt: document.getElementById("btn-lang-pt"),
    btnLangEn: document.getElementById("btn-lang-en"),
    btnProfileMenu: document.getElementById("btn-profile-menu"),
    profilePopover: document.getElementById("profile-popover"),
    headerAvatar: document.getElementById("header-avatar"),
    popoverAvatar: document.getElementById("popover-avatar"),
    profileDisplayName: document.getElementById("profile-display-name"),
    profileDisplayEmail: document.getElementById("profile-display-email"),
    profileDisplayRole: document.getElementById("profile-display-role"),
    inputProfilePhoto: document.getElementById("input-profile-photo"),
    btnRemovePhoto: document.getElementById("btn-remove-photo"),
    formProfileName: document.getElementById("form-profile-name"),
    inputProfileName: document.getElementById("input-profile-name"),
    labelChangePhoto: document.getElementById("label-change-photo"),
    labelProfileName: document.getElementById("label-profile-name"),
    btnSaveProfileName: document.getElementById("btn-save-profile-name"),
    labelBtnLogout: document.getElementById("label-btn-logout"),
    shiftTablist: document.getElementById("shift-tablist"),
    shiftTabButtons: document.querySelectorAll("[data-shift-tab]"),
    statusFilterButtons: document.querySelectorAll("[data-status-filter]"),
    userBadge: document.getElementById("user-badge"),
    btnSair: document.getElementById("btn-sair"),
    authForm: document.getElementById("form-auth"),
    tabAuthLogin: document.getElementById("tab-auth-login"),
    tabAuthRegister: document.getElementById("tab-auth-register"),
    authFieldNome: document.getElementById("auth-field-nome"),
    inputAuthNome: document.getElementById("input-auth-nome"),
    inputAuthEmail: document.getElementById("input-auth-email"),
    inputAuthSenha: document.getElementById("input-auth-senha"),
    errorAuth: document.getElementById("erro-auth"),
    btnSubmitAuth: document.getElementById("btn-submit-auth")
  };

  const SVG_NS = "http://www.w3.org/2000/svg";

  // Utilitários de armazenamento seguro
  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_err) {
      // Mantém funcionamento em memória caso localStorage esteja bloqueado
    }
  }

  function getTodayDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function formatDateToIso(dateObj) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function parseIsoDateLocal(isoStr) {
    const parts = isoStr.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function getMondayOfWeek(dateObj) {
    const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return d;
  }

  function renderWeekStrip() {
    if (!dom.weekDaysList) return;
    dom.weekDaysList.innerHTML = "";

    const dayLabels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const baseDate = parseIsoDateLocal(selectedDate);
    const monday = getMondayOfWeek(baseDate);

    dayLabels.forEach(function (label, index) {
      const current = new Date(
        monday.getFullYear(),
        monday.getMonth(),
        monday.getDate() + index
      );
      const iso = formatDateToIso(current);
      const isSelected = iso === selectedDate;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "week-day-btn";
      btn.dataset.date = iso;
      btn.setAttribute("aria-pressed", String(isSelected));
      btn.setAttribute(
        "aria-label",
        current.toLocaleDateString("pt-BR", {
          weekday: "long",
          day: "numeric",
          month: "long"
        })
      );

      const nameSpan = document.createElement("span");
      nameSpan.className = "week-day-btn__name";
      nameSpan.textContent = label;

      const numSpan = document.createElement("span");
      numSpan.className = "week-day-btn__num";
      numSpan.textContent = String(current.getDate()).padStart(2, "0");

      btn.appendChild(nameSpan);
      btn.appendChild(numSpan);

      btn.addEventListener("click", function () {
        selectDate(iso);
      });

      dom.weekDaysList.appendChild(btn);
    });

    if (dom.inputDateAgenda) {
      dom.inputDateAgenda.value = selectedDate;
    }
    if (dom.btnToday) {
      dom.btnToday.setAttribute("aria-pressed", String(selectedDate === getTodayDateString()));
    }
  }

  function stepDate(deltaDays) {
    const step = deltaDays >= 0 ? 1 : -1;
    const nextDate = parseIsoDateLocal(selectedDate);
    nextDate.setDate(nextDate.getDate() + step);
    while (nextDate.getDay() === 0) {
      nextDate.setDate(nextDate.getDate() + step);
    }
    selectDate(formatDateToIso(nextDate));
  }

  async function selectDate(isoDate) {
    if (!isoDate || isoDate === selectedDate) return;

    const chosen = parseIsoDateLocal(isoDate);
    if (chosen.getDay() === 0) {
      showAlertBanner(
        "Domingo não possui horário de reserva.",
        "Selecione uma data de segunda-feira a sábado.",
        false
      );
      if (dom.inputDateAgenda) dom.inputDateAgenda.value = selectedDate;
      return;
    }

    selectedDate = isoDate;
    hideConflictAlert();
    renderWeekStrip();
    await loadScheduleFromApi();
    const summary = renderSchedule();
    announce(
      "Data alterada para " +
        chosen.toLocaleDateString("pt-BR") +
        ". " +
        formatLabSummaryAnnouncement(summary)
    );
  }

  function getAllSlotDefinitions() {
    const list = [];
    SHIFTS.forEach(function (shift) {
      shift.slots.forEach(function (slot) {
        list.push(slot);
      });
    });
    return list;
  }

  function buildLabsMatrix(laboratorios, reservas) {
    const labList =
      Array.isArray(laboratorios) && laboratorios.length > 0
        ? laboratorios.map(function (lab) {
            return {
              dbId: lab.id,
              id: lab.codigo || "lab-" + lab.id,
              name: lab.nome
            };
          })
        : DEFAULT_LABS_META;

    const allSlots = getAllSlotDefinitions();
    const reservationList = Array.isArray(reservas) ? reservas : [];

    return labList.map(function (labMeta) {
      const slots = allSlots.map(function (slotDef) {
        const match = reservationList.find(function (item) {
          return (
            Number(item.laboratorio_id) === Number(labMeta.dbId) &&
            item.horario_slot === slotDef.id
          );
        });

        if (match) {
          return {
            reservaId: match.id,
            slotId: slotDef.id,
            status: match.status,
            subject: match.disciplina || "",
            activity: match.atividade || "",
            professor: match.professor || ""
          };
        }

        return {
          reservaId: null,
          slotId: slotDef.id,
          status: "Disponível",
          subject: "",
          activity: "",
          professor: ""
        };
      });

      return {
        dbId: labMeta.dbId,
        id: labMeta.id,
        name: labMeta.name,
        slots: slots
      };
    });
  }

  async function loadScheduleFromApi() {
    const url = API_BASE_URL + "?data=" + encodeURIComponent(selectedDate);
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      const payload = await response.json();
      labsData = buildLabsMatrix(payload.laboratorios, payload.reservas);

      if (
        !labsData.some(function (lab) {
          return lab.id === activeLabId;
        })
      ) {
        activeLabId = labsData[0].id;
      }

      return true;
    } catch (_err) {
      if (labsData.length === 0) {
        labsData = buildLabsMatrix(null, []);
      }
      showAlertBanner(
        "Não foi possível conectar ao servidor da API.",
        "Aguarde alguns segundos (o servidor gratuito pode estar iniciando) ou verifique se a API e o banco estão ativos.",
        false
      );
      return false;
    }
  }

  function announce(message) {
    dom.liveFeedback.textContent = "";
    window.requestAnimationFrame(function () {
      dom.liveFeedback.textContent = message;
    });
  }

  function formatLabSummaryAnnouncement(summary, prefix) {
    const availLabel =
      summary.availableCount === 1
        ? "1 horário disponível"
        : summary.availableCount + " horários disponíveis";
    const pendLabel =
      summary.pendingCount === 1
        ? "1 pendente de autorização"
        : summary.pendingCount + " pendentes de autorização";
    const resLabel =
      summary.reservedCount === 1
        ? "1 reservado"
        : summary.reservedCount + " reservados";
    return (
      (prefix ? prefix + " " : "") +
      "Exibindo agenda do " +
      summary.labName +
      ": " +
      availLabel +
      ", " +
      pendLabel +
      " e " +
      resLabel +
      "."
    );
  }

  function showAlertBanner(mainMsg, detailText, shouldFocusAlert) {
    dom.conflictAlertMsg.textContent = "";
    dom.conflictAlertDetail.textContent = "";
    dom.conflictAlert.hidden = false;

    window.requestAnimationFrame(function () {
      dom.conflictAlertMsg.textContent = mainMsg;
      dom.conflictAlertDetail.textContent = detailText || "";
      if (shouldFocusAlert) {
        dom.conflictAlert.focus();
      }
    });
  }

  function showConflictAlert(detailText, shouldFocusAlert) {
    showAlertBanner(
      "Conflito detectado: este laboratório já possui uma solicitação pendente ou está reservado neste horário.",
      detailText,
      shouldFocusAlert
    );
  }

  function hideConflictAlert() {
    dom.conflictAlert.hidden = true;
    dom.conflictAlertMsg.textContent = "";
    dom.conflictAlertDetail.textContent = "";
  }

  function showToast(message, variant) {
    if (toastTimerId) {
      window.clearTimeout(toastTimerId);
      toastTimerId = null;
    }

    dom.toastRegion.innerHTML = "";

    const isNeutral = variant === "neutral";
    const toast = document.createElement("div");
    toast.className = "toast-item" + (isNeutral ? " toast-item--neutral" : "");
    toast.setAttribute("role", "status");

    const iconWrap = document.createElement("span");
    iconWrap.className = "toast-item__icon";
    iconWrap.setAttribute("aria-hidden", "true");
    iconWrap.appendChild(isNeutral ? createAlertSvg() : createStatusSvg("Disponível"));

    const text = document.createElement("p");
    text.className = "toast-item__message";
    text.textContent = message;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "toast-item__close";
    closeBtn.setAttribute("aria-label", "Fechar notificação");

    const closeSvg = createSvgElement(14, 14, 2.25);
    const closePath = document.createElementNS(SVG_NS, "path");
    closePath.setAttribute("d", "M18 6 6 18M6 6l12 12");
    closeSvg.appendChild(closePath);
    closeBtn.appendChild(closeSvg);

    closeBtn.addEventListener("click", function () {
      dom.toastRegion.innerHTML = "";
      if (toastTimerId) {
        window.clearTimeout(toastTimerId);
        toastTimerId = null;
      }
    });

    toast.appendChild(iconWrap);
    toast.appendChild(text);
    toast.appendChild(closeBtn);

    window.requestAnimationFrame(function () {
      dom.toastRegion.appendChild(toast);
    });

    toastTimerId = window.setTimeout(function () {
      dom.toastRegion.innerHTML = "";
      toastTimerId = null;
    }, 6000);
  }

  function createSvgElement(width, height, strokeWidth) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", String(strokeWidth));
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    return svg;
  }

  function createComputerSvg() {
    const svg = createSvgElement(18, 18, 2);
    const monitor = document.createElementNS(SVG_NS, "rect");
    monitor.setAttribute("x", "2");
    monitor.setAttribute("y", "3");
    monitor.setAttribute("width", "20");
    monitor.setAttribute("height", "14");
    monitor.setAttribute("rx", "2");

    const stand = document.createElementNS(SVG_NS, "path");
    stand.setAttribute("d", "M8 21h8M12 17v4");

    svg.appendChild(monitor);
    svg.appendChild(stand);
    return svg;
  }

  function createShiftSvg(shiftId) {
    const svg = createSvgElement(18, 18, 2);
    if (shiftId === "manha") {
      const sun = document.createElementNS(SVG_NS, "circle");
      sun.setAttribute("cx", "12");
      sun.setAttribute("cy", "12");
      sun.setAttribute("r", "4");
      const rays = document.createElementNS(SVG_NS, "path");
      rays.setAttribute(
        "d",
        "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
      );
      svg.appendChild(sun);
      svg.appendChild(rays);
    } else if (shiftId === "noite") {
      const moon = document.createElementNS(SVG_NS, "path");
      moon.setAttribute("d", "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z");
      svg.appendChild(moon);
    } else {
      const clock = document.createElementNS(SVG_NS, "circle");
      clock.setAttribute("cx", "12");
      clock.setAttribute("cy", "12");
      clock.setAttribute("r", "9");
      const hands = document.createElementNS(SVG_NS, "path");
      hands.setAttribute("d", "M12 7v5l3 2");
      svg.appendChild(clock);
      svg.appendChild(hands);
    }
    return svg;
  }

  function createCalendarPlusSvg() {
    const svg = createSvgElement(17, 17, 2);
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", "3");
    rect.setAttribute("y", "4");
    rect.setAttribute("width", "18");
    rect.setAttribute("height", "18");
    rect.setAttribute("rx", "2");
    const hooks = document.createElementNS(SVG_NS, "path");
    hooks.setAttribute("d", "M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4");
    svg.appendChild(rect);
    svg.appendChild(hooks);
    return svg;
  }

  function createCalendarCancelSvg() {
    const svg = createSvgElement(17, 17, 2);
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", "3");
    rect.setAttribute("y", "4");
    rect.setAttribute("width", "18");
    rect.setAttribute("height", "18");
    rect.setAttribute("rx", "2");
    const paths = document.createElementNS(SVG_NS, "path");
    paths.setAttribute("d", "M16 2v4M8 2v4M3 10h18M10 14l4 4M14 14l-4 4");
    svg.appendChild(rect);
    svg.appendChild(paths);
    return svg;
  }

  function createStatusSvg(status) {
    const svg = createSvgElement(15, 15, 2.25);
    if (status === "Disponível") {
      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("cx", "12");
      circle.setAttribute("cy", "12");
      circle.setAttribute("r", "9");
      const check = document.createElementNS(SVG_NS, "path");
      check.setAttribute("d", "m9 12 2 2 4-4");
      svg.appendChild(circle);
      svg.appendChild(check);
    } else if (status === "Pendente de Autorização") {
      const hourglass = document.createElementNS(SVG_NS, "path");
      hourglass.setAttribute(
        "d",
        "M5 2h14M5 22h14M7 2v4l5 6-5 6v4M17 2v4l-5 6 5 6v4"
      );
      svg.appendChild(hourglass);
    } else {
      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", "4");
      rect.setAttribute("y", "11");
      rect.setAttribute("width", "16");
      rect.setAttribute("height", "10");
      rect.setAttribute("rx", "2");
      const shackle = document.createElementNS(SVG_NS, "path");
      shackle.setAttribute("d", "M8 11V7a4 4 0 0 1 8 0v4");
      svg.appendChild(rect);
      svg.appendChild(shackle);
    }
    return svg;
  }

  function renderLabTabs() {
    dom.tablist.innerHTML = "";
    labsData.forEach(function (lab) {
      const isSelected = lab.id === activeLabId;
      const tab = document.createElement("button");
      tab.type = "button";
      tab.id = "tab-" + lab.id;
      tab.className = "lab-tab";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(isSelected));
      tab.setAttribute("aria-controls", "painel-agenda");
      tab.setAttribute("tabindex", isSelected ? "0" : "-1");
      tab.dataset.labId = lab.id;

      const iconWrap = document.createElement("span");
      iconWrap.className = "lab-tab__icon";
      iconWrap.setAttribute("aria-hidden", "true");
      iconWrap.appendChild(createComputerSvg());

      const label = document.createElement("span");
      label.className = "lab-tab__label";
      label.textContent = lab.name;

      tab.appendChild(iconWrap);
      tab.appendChild(label);

      tab.addEventListener("click", function () {
        selectLab(lab.id, false);
      });
      tab.addEventListener("keydown", handleTabKeydown);
      dom.tablist.appendChild(tab);
    });
  }

  function handleTabKeydown(event) {
    const tabs = Array.from(dom.tablist.querySelectorAll('[role="tab"]'));
    const currentIndex = tabs.indexOf(event.currentTarget);
    if (currentIndex === -1) return;

    let nextIndex = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = tabs[nextIndex];
      selectLab(targetTab.dataset.labId, true);
    }
  }

  function selectLab(labId, moveFocus) {
    if (activeLabId === labId) return;
    activeLabId = labId;
    hideConflictAlert();
    renderLabTabs();
    const summary = renderSchedule();
    if (moveFocus) {
      const activeTab = document.getElementById("tab-" + activeLabId);
      if (activeTab) activeTab.focus();
    }
    announce(formatLabSummaryAnnouncement(summary));
  }

  function normalizePersonName(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  function isOwnReservation(entry) {
    if (!currentUser || !currentUser.nome || !entry || !entry.professor) {
      return false;
    }
    return normalizePersonName(entry.professor) === normalizePersonName(currentUser.nome);
  }

  function buildAuthHeaders(includeContentType) {
    const headers = {};
    if (includeContentType) {
      headers["Content-Type"] = "application/json";
    }
    if (currentUser && currentUser.perfil) {
      headers["x-user-perfil"] = currentUser.perfil;
    } else {
      headers["x-user-perfil"] = activeProfile;
    }
    if (currentUser && currentUser.nome) {
      headers["x-user-nome"] = encodeURIComponent(currentUser.nome);
    }
    return headers;
  }

  function getStatusMeta(status) {
    if (status === "Disponível") {
      return {
        label: "Disponível",
        cardClass: "slot-card--available",
        badgeClass: "status-badge--available"
      };
    }
    if (status === "Pendente de Autorização") {
      return {
        label: "Pendente de Autorização",
        cardClass: "slot-card--pending",
        badgeClass: "status-badge--pending"
      };
    }
    return {
      label: "Reservado",
      cardClass: "slot-card--reserved",
      badgeClass: "status-badge--reserved"
    };
  }

  function createSlotCard(timeDef, entry, lab) {
    const isAvailable = entry.status === "Disponível";
    const statusMeta = getStatusMeta(entry.status);

    const li = document.createElement("li");
    li.className = "slot-card " + statusMeta.cardClass;
    li.dataset.slotId = timeDef.id;
    li.setAttribute("tabindex", "-1");

    const top = document.createElement("div");
    top.className = "slot-card__top";

    const timeGroup = document.createElement("div");
    timeGroup.className = "slot-time-group";

    const timeText = document.createElement("span");
    timeText.className = "slot-time";
    timeText.textContent = timeDef.time;

    const periodText = document.createElement("span");
    periodText.className = "slot-period";
    periodText.textContent = timeDef.period;

    timeGroup.appendChild(timeText);
    timeGroup.appendChild(periodText);

    const badge = document.createElement("span");
    badge.className = "status-badge " + statusMeta.badgeClass;
    badge.appendChild(createStatusSvg(statusMeta.label));

    const statusLabel = document.createElement("span");
    statusLabel.textContent = statusMeta.label;
    badge.appendChild(statusLabel);

    top.appendChild(timeGroup);
    top.appendChild(badge);

    if (isAvailable) {
      const freeNote = document.createElement("p");
      freeNote.className = "slot-free-note";
      freeNote.textContent = "Horário livre para agendamento.";
      li.appendChild(top);
      li.appendChild(freeNote);
    } else {
      const details = document.createElement("dl");
      details.className = "slot-details";

      const subjectItem = document.createElement("div");
      subjectItem.className = "slot-detail-item";
      const subjectDt = document.createElement("dt");
      subjectDt.className = "slot-detail-label";
      subjectDt.textContent = "Matéria / Disciplina";
      const subjectDd = document.createElement("dd");
      subjectDd.className = "slot-detail-value";
      subjectDd.textContent = entry.subject || "Não informada";
      subjectItem.appendChild(subjectDt);
      subjectItem.appendChild(subjectDd);

      const profItem = document.createElement("div");
      profItem.className = "slot-detail-item";
      const profDt = document.createElement("dt");
      profDt.className = "slot-detail-label";
      profDt.textContent = "Professor Responsável";
      const profDd = document.createElement("dd");
      profDd.className = "slot-detail-value";
      profDd.textContent = entry.professor || "Não atribuído";
      profItem.appendChild(profDt);
      profItem.appendChild(profDd);

      details.appendChild(subjectItem);
      details.appendChild(profItem);

      if (entry.activity) {
        const actItem = document.createElement("div");
        actItem.className = "slot-detail-item";
        const actDt = document.createElement("dt");
        actDt.className = "slot-detail-label";
        actDt.textContent = "Atividade da Aula";
        const actDd = document.createElement("dd");
        actDd.className = "slot-detail-value";
        actDd.textContent = entry.activity;
        actItem.appendChild(actDt);
        actItem.appendChild(actDd);
        details.appendChild(actItem);
      }

      li.appendChild(top);
      li.appendChild(details);
    }

    let hasActionButtons = false;
    const actions = document.createElement("div");
    actions.className = "slot-card__actions";

    if (isAvailable) {
      const reserveBtn = document.createElement("button");
      reserveBtn.type = "button";
      reserveBtn.className = "btn-reserve";
      reserveBtn.setAttribute(
        "aria-label",
        "Reservar horário " + timeDef.time + " (" + timeDef.period + ") no " + lab.name
      );
      reserveBtn.appendChild(createCalendarPlusSvg());
      const btnLabel = document.createElement("span");
      btnLabel.textContent = "Reservar Horário";
      reserveBtn.appendChild(btnLabel);
      reserveBtn.addEventListener("click", function () {
        openReserveModal(lab, timeDef, reserveBtn);
      });
      actions.appendChild(reserveBtn);
      hasActionButtons = true;
    } else if (
      entry.status === "Pendente de Autorização" &&
      activeProfile === "coordenador"
    ) {
      const coordGroup = document.createElement("div");
      coordGroup.className = "coordinator-actions";

      const authorizeBtn = document.createElement("button");
      authorizeBtn.type = "button";
      authorizeBtn.className = "btn-authorize";
      authorizeBtn.appendChild(createStatusSvg("Disponível"));
      const authLabel = document.createElement("span");
      authLabel.textContent = "Autorizar";
      authorizeBtn.appendChild(authLabel);
      authorizeBtn.addEventListener("click", function () {
        handleAuthorizeSlot(lab, timeDef, entry);
      });

      const rejectBtn = document.createElement("button");
      rejectBtn.type = "button";
      rejectBtn.className = "btn-reject";
      rejectBtn.appendChild(createCalendarCancelSvg());
      const rejectLabel = document.createElement("span");
      rejectLabel.textContent = "Recusar";
      rejectBtn.appendChild(rejectLabel);
      rejectBtn.addEventListener("click", function () {
        handleRejectSlot(lab, timeDef, entry);
      });

      coordGroup.appendChild(authorizeBtn);
      coordGroup.appendChild(rejectBtn);
      actions.appendChild(coordGroup);
      hasActionButtons = true;
    } else if (activeProfile === "coordenador" || isOwnReservation(entry)) {
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn-cancel-reserve";
      cancelBtn.appendChild(createCalendarCancelSvg());
      const btnLabel = document.createElement("span");
      btnLabel.textContent = "Cancelar Reserva";
      cancelBtn.appendChild(btnLabel);
      cancelBtn.addEventListener("click", function () {
        openCancelModal(lab, timeDef, entry, cancelBtn);
      });
      actions.appendChild(cancelBtn);
      hasActionButtons = true;
    }

    if (hasActionButtons) {
      li.appendChild(actions);
    }
    return li;
  }

  function renderSchedule() {
    const activeLab =
      labsData.find(function (lab) {
        return lab.id === activeLabId;
      }) || labsData[0];

    dom.schedulePanel.setAttribute("aria-labelledby", "tab-" + activeLab.id);
    dom.scheduleTitle.textContent = activeLab.name + " — Grade Horária Diária";
    if (dom.btnDeleteLab) {
      dom.btnDeleteLab.setAttribute("aria-label", "Excluir " + activeLab.name);
      dom.btnDeleteLab.disabled = !activeLab.dbId || labsData.length === 0;
    }

    if (dom.scheduleDate) {
      dom.scheduleDate.textContent = parseIsoDateLocal(selectedDate).toLocaleDateString(
        "pt-BR",
        { weekday: "long", day: "numeric", month: "long", year: "numeric" }
      );
    }

    let availableCount = 0;
    let pendingCount = 0;
    let reservedCount = 0;

    dom.scheduleShifts.innerHTML = "";

    const visibleShifts = SHIFTS.filter(function (shift) {
      return shift.id === activeShiftFilter;
    });
    const shiftsToRender = visibleShifts.length > 0 ? visibleShifts : [SHIFTS[0]];

    shiftsToRender.forEach(function (shift) {
      const shiftSection = document.createElement("section");
      const headingId = "turno-" + shift.id;
      shiftSection.className = "shift-group";
      shiftSection.setAttribute("aria-labelledby", headingId);

      const shiftHeader = document.createElement("div");
      shiftHeader.className = "shift-group__header";

      const shiftIcon = document.createElement("span");
      shiftIcon.className = "shift-group__icon";
      shiftIcon.setAttribute("aria-hidden", "true");
      shiftIcon.appendChild(createShiftSvg(shift.id));

      const shiftTitle = document.createElement("h3");
      shiftTitle.id = headingId;
      shiftTitle.className = "shift-group__title";
      shiftTitle.textContent = getShiftTitleText(shift);

      shiftHeader.appendChild(shiftIcon);
      shiftHeader.appendChild(shiftTitle);

      const grid = document.createElement("ul");
      grid.className = "cards-grid";

      let visibleInShift = 0;

      shift.slots.forEach(function (timeDef) {
        const entry =
          activeLab.slots.find(function (item) {
            return item.slotId === timeDef.id;
          }) || {
            slotId: timeDef.id,
            status: "Disponível",
            subject: "",
            activity: "",
            professor: ""
          };

        if (entry.status === "Disponível") availableCount += 1;
        else if (entry.status === "Pendente de Autorização") pendingCount += 1;
        else reservedCount += 1;

        if (activeStatusFilter === "todos" || entry.status === activeStatusFilter) {
          grid.appendChild(createSlotCard(timeDef, entry, activeLab));
          visibleInShift += 1;
        }
      });

      shiftSection.appendChild(shiftHeader);
      if (visibleInShift > 0) {
        shiftSection.appendChild(grid);
      } else {
        const emptyMsg = document.createElement("p");
        emptyMsg.className = "empty-filter-state";
        emptyMsg.textContent =
          currentLang === "en"
            ? "No slots in this shift match the selected filter."
            : "Nenhum horário neste turno corresponde ao filtro selecionado.";
        shiftSection.appendChild(emptyMsg);
      }
      dom.scheduleShifts.appendChild(shiftSection);
    });

    const totalCount = availableCount + pendingCount + reservedCount;
    if (dom.countTodos) dom.countTodos.textContent = String(totalCount);
    if (dom.countAvail) dom.countAvail.textContent = String(availableCount);
    if (dom.countPend) dom.countPend.textContent = String(pendingCount);
    if (dom.countRes) dom.countRes.textContent = String(reservedCount);

    return {
      labName: activeLab.name,
      availableCount: availableCount,
      pendingCount: pendingCount,
      reservedCount: reservedCount
    };
  }

  function createAlertSvg() {
    const svg = createSvgElement(15, 15, 2.25);
    const circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("cx", "12");
    circle.setAttribute("cy", "12");
    circle.setAttribute("r", "9");
    const line = document.createElementNS(SVG_NS, "path");
    line.setAttribute("d", "M12 8v4M12 16h.01");
    svg.appendChild(circle);
    svg.appendChild(line);
    return svg;
  }

  function setFieldError(inputEl, errorEl, message) {
    errorEl.innerHTML = "";
    if (message) {
      inputEl.setAttribute("aria-invalid", "true");
      errorEl.appendChild(createAlertSvg());
      const msgSpan = document.createElement("span");
      msgSpan.textContent = message;
      errorEl.appendChild(msgSpan);
      errorEl.classList.add("is-visible");
    } else {
      inputEl.setAttribute("aria-invalid", "false");
      errorEl.classList.remove("is-visible");
    }
  }

  function clearModalValidation() {
    setFieldError(dom.inputProfessor, dom.errorProfessor, "");
    setFieldError(dom.inputSubject, dom.errorSubject, "");
  }

  function openReserveModal(lab, timeDef, triggerBtn) {
    pendingReservation = {
      labId: lab.id,
      labName: lab.name,
      slotId: timeDef.id,
      slotTime: timeDef.time,
      slotPeriod: timeDef.period
    };
    lastFocusedTrigger = triggerBtn;

    dom.modalLabName.textContent = lab.name;
    dom.modalSlotTime.textContent = timeDef.time + " (" + timeDef.period + ")";
    dom.reserveForm.reset();
    if (currentUser && currentUser.nome && activeProfile === "professor") {
      dom.inputProfessor.value = currentUser.nome;
    }
    clearModalValidation();

    if (dom.multiSlotGroup && dom.multiSlotList) {
      dom.multiSlotList.innerHTML = "";
      const shift = SHIFTS.find(function (s) {
        return s.slots.some(function (sl) {
          return sl.id === timeDef.id;
        });
      });
      const extraSlots = shift
        ? shift.slots.filter(function (sl) {
            if (sl.id === timeDef.id) return false;
            const found = lab.slots.find(function (item) {
              return item.slotId === sl.id;
            });
            return found && found.status === "Disponível";
          })
        : [];

      if (extraSlots.length > 0) {
        extraSlots.forEach(function (sl) {
          const label = document.createElement("label");
          label.className = "multi-slot-option";
          const cb = document.createElement("input");
          cb.type = "checkbox";
          cb.value = sl.id;
          cb.className = "multi-slot-checkbox";
          const text = document.createElement("span");
          text.textContent = sl.time + " (" + sl.period + ")";
          label.appendChild(cb);
          label.appendChild(text);
          dom.multiSlotList.appendChild(label);
        });
        dom.multiSlotGroup.hidden = false;
      } else {
        dom.multiSlotGroup.hidden = true;
      }
    }

    if (typeof dom.reserveDialog.showModal === "function") {
      dom.reserveDialog.showModal();
    } else {
      dom.reserveDialog.setAttribute("open", "open");
    }
    dom.inputProfessor.focus();
  }

  function closeReserveModal(restoreTriggerFocus) {
    if (dom.reserveDialog.open) {
      if (typeof dom.reserveDialog.close === "function") dom.reserveDialog.close();
      else dom.reserveDialog.removeAttribute("open");
    }
    clearModalValidation();
    if (restoreTriggerFocus && lastFocusedTrigger && document.body.contains(lastFocusedTrigger)) {
      lastFocusedTrigger.focus();
    }
    pendingReservation = null;
    if (restoreTriggerFocus) lastFocusedTrigger = null;
  }

  async function tryRegisterReservation(labId, slotId, professorValue, subjectValue, activityValue) {
    const targetLab = labsData.find(function (lab) {
      return lab.id === labId;
    });
    if (!targetLab) return { ok: false, reason: "not_found" };

    try {
      const response = await fetch(API_BASE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          laboratorio_id: targetLab.dbId,
          data_reserva: selectedDate,
          horario_slot: slotId,
          professor: professorValue,
          disciplina: subjectValue,
          atividade: activityValue || ""
        })
      });

      const payload = await response.json().catch(function () {
        return {};
      });

      if (response.status === 409) {
        return { ok: false, reason: "conflict", labName: targetLab.name, message: payload.error || "" };
      }
      if (!response.ok) {
        return { ok: false, reason: "error", message: payload.error || "Não foi possível registrar a reserva." };
      }
      return { ok: true, labName: targetLab.name, reserva: payload };
    } catch (_err) {
      return {
        ok: false,
        reason: "network",
        message: "Erro de conexão com o servidor. Aguarde alguns segundos e tente novamente."
      };
    }
  }

  async function handleReserveSubmit(event) {
    event.preventDefault();
    if (!pendingReservation || isRequestInFlight) return;

    const professorValue = dom.inputProfessor.value.trim();
    const subjectValue = dom.inputSubject.value.trim();
    const activityValue = dom.inputActivity ? dom.inputActivity.value.trim() : "";

    let firstInvalid = null;
    if (!professorValue) {
      setFieldError(dom.inputProfessor, dom.errorProfessor, "Informe o nome do professor responsável.");
      firstInvalid = dom.inputProfessor;
    } else {
      setFieldError(dom.inputProfessor, dom.errorProfessor, "");
    }

    if (!subjectValue) {
      setFieldError(dom.inputSubject, dom.errorSubject, "Informe a matéria ou disciplina da aula.");
      if (!firstInvalid) firstInvalid = dom.inputSubject;
    } else {
      setFieldError(dom.inputSubject, dom.errorSubject, "");
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const reservedLabId = pendingReservation.labId;
    const reservedLabName = pendingReservation.labName;
    const reservedSlotId = pendingReservation.slotId;
    const reservedSlotTime = pendingReservation.slotTime;

    const extraSlotIds = dom.multiSlotList
      ? Array.from(dom.multiSlotList.querySelectorAll(".multi-slot-checkbox:checked")).map(function (cb) {
          return cb.value;
        })
      : [];
    const allSlotIds = [reservedSlotId].concat(extraSlotIds);

    isRequestInFlight = true;
    try {
      let okCount = 0;
      let lastError = null;

      for (let i = 0; i < allSlotIds.length; i += 1) {
        const res = await tryRegisterReservation(
          reservedLabId,
          allSlotIds[i],
          professorValue,
          subjectValue,
          activityValue
        );
        if (res.ok) okCount += 1;
        else lastError = res;
      }

      closeReserveModal(false);
      lastFocusedTrigger = null;
      await loadScheduleFromApi();
      renderSchedule();
      focusUpdatedSlotCard(reservedSlotId);

      if (lastError && okCount === 0) {
        if (lastError.reason === "conflict") {
          showConflictAlert(
            "Horário bloqueado pelo servidor (HTTP 409): " + reservedLabName + " (" + reservedSlotTime + ").",
            true
          );
        } else {
          showAlertBanner(lastError.message || "Não foi possível registrar a reserva.", "", true);
        }
        return;
      }

      hideConflictAlert();
      showToast(
        okCount === 1
          ? "Solicitação registrada: " +
              reservedLabName +
              " (" +
              reservedSlotTime +
              ") — " +
              subjectValue +
              ", " +
              professorValue +
              ". Estado: Pendente de Autorização."
          : okCount +
              " solicitações registradas no " +
              reservedLabName +
              " — " +
              subjectValue +
              ", " +
              professorValue +
              ". Estado: Pendente de Autorização."
      );
    } finally {
      isRequestInFlight = false;
    }
  }

  function openCancelModal(lab, timeDef, entry, triggerBtn) {
    pendingCancellation = {
      reservaId: entry.reservaId,
      labId: lab.id,
      labName: lab.name,
      slotId: timeDef.id,
      slotTime: timeDef.time,
      slotPeriod: timeDef.period
    };
    lastFocusedCancelTrigger = triggerBtn;

    dom.cancelLabName.textContent = lab.name;
    dom.cancelSlotTime.textContent = timeDef.time + " (" + timeDef.period + ")";
    dom.cancelSubject.textContent = entry.subject || "Não informada";
    dom.cancelProfessor.textContent = entry.professor || "Não informado";

    if (typeof dom.cancelDialog.showModal === "function") dom.cancelDialog.showModal();
    else dom.cancelDialog.setAttribute("open", "open");
    dom.btnKeepReservation.focus();
  }

  function closeCancelModal(restoreTriggerFocus) {
    if (dom.cancelDialog.open) {
      if (typeof dom.cancelDialog.close === "function") dom.cancelDialog.close();
      else dom.cancelDialog.removeAttribute("open");
    }
    if (restoreTriggerFocus && lastFocusedCancelTrigger && document.body.contains(lastFocusedCancelTrigger)) {
      lastFocusedCancelTrigger.focus();
    }
    pendingCancellation = null;
    if (restoreTriggerFocus) lastFocusedCancelTrigger = null;
  }

  function focusUpdatedSlotCard(slotId) {
    const updatedCard = dom.scheduleShifts.querySelector('[data-slot-id="' + slotId + '"]');
    if (updatedCard) updatedCard.focus();
  }

  async function deleteReservationById(reservaId) {
    const response = await fetch(API_BASE_URL + "/" + encodeURIComponent(reservaId), {
      method: "DELETE",
      headers: buildAuthHeaders(true),
      body: JSON.stringify({
        perfil: currentUser && currentUser.perfil ? currentUser.perfil : activeProfile,
        nome: currentUser && currentUser.nome ? currentUser.nome : ""
      })
    });
    if (!response.ok) {
      const payload = await response.json().catch(function () {
        return {};
      });
      throw new Error(payload.error || "Erro ao excluir reserva no servidor.");
    }
  }

  async function handleConfirmCancellation() {
    if (!pendingCancellation || isRequestInFlight) return;
    const cancelledReservaId = pendingCancellation.reservaId;
    const cancelledLabName = pendingCancellation.labName;
    const cancelledSlotId = pendingCancellation.slotId;
    const cancelledSlotTime = pendingCancellation.slotTime;

    if (!cancelledReservaId) {
      closeCancelModal(true);
      return;
    }

    isRequestInFlight = true;
    try {
      await deleteReservationById(cancelledReservaId);
      hideConflictAlert();
      closeCancelModal(false);
      lastFocusedCancelTrigger = null;
      await loadScheduleFromApi();
      renderSchedule();
      focusUpdatedSlotCard(cancelledSlotId);
      showToast(
        "Reserva cancelada: " + cancelledLabName + " (" + cancelledSlotTime + ") agora está disponível.",
        "neutral"
      );
    } catch (err) {
      closeCancelModal(true);
      showAlertBanner("Não foi possível cancelar a reserva.", err.message || "", true);
    } finally {
      isRequestInFlight = false;
    }
  }

  async function handleAuthorizeSlot(lab, timeDef, entry) {
    if (!entry || !entry.reservaId || isRequestInFlight) return;
    isRequestInFlight = true;
    try {
      const response = await fetch(
        API_BASE_URL + "/" + encodeURIComponent(entry.reservaId) + "/aprovar",
        { method: "PATCH" }
      );
      if (!response.ok) {
        const payload = await response.json().catch(function () {
          return {};
        });
        throw new Error(payload.error || "Erro ao aprovar solicitação.");
      }
      hideConflictAlert();
      await loadScheduleFromApi();
      renderSchedule();
      focusUpdatedSlotCard(timeDef.id);
      showToast(
        "Solicitação autorizada: " +
          lab.name +
          " (" +
          timeDef.time +
          ") — " +
          entry.subject +
          ", " +
          entry.professor +
          ". Estado: Reservado."
      );
    } catch (err) {
      showAlertBanner("Não foi possível autorizar a solicitação.", err.message || "", true);
    } finally {
      isRequestInFlight = false;
    }
  }

  async function handleRejectSlot(lab, timeDef, entry) {
    if (!entry || !entry.reservaId || isRequestInFlight) return;
    isRequestInFlight = true;
    try {
      await deleteReservationById(entry.reservaId);
      hideConflictAlert();
      await loadScheduleFromApi();
      renderSchedule();
      focusUpdatedSlotCard(timeDef.id);
      showToast(
        "Solicitação recusada: " + lab.name + " (" + timeDef.time + ") retornou para Disponível.",
        "neutral"
      );
    } catch (err) {
      showAlertBanner("Não foi possível recusar a solicitação.", err.message || "", true);
    } finally {
      isRequestInFlight = false;
    }
  }

  function getShiftTitleText(shift) {
    if (currentLang === "en") {
      if (shift.id === "manha") return "Morning Shift (07:00 to 12:20)";
      if (shift.id === "tarde") return "Afternoon Shift (13:00 to 17:20)";
      return "Evening Shift (18:00 to 22:00)";
    }
    return shift.title;
  }

  function selectShift(shiftId, moveFocus) {
    if (!shiftId || activeShiftFilter === shiftId) return;
    activeShiftFilter = shiftId;
    dom.shiftTabButtons.forEach(function (btn) {
      const isSelected = btn.dataset.shiftTab === activeShiftFilter;
      btn.setAttribute("aria-selected", String(isSelected));
      btn.setAttribute("tabindex", isSelected ? "0" : "-1");
      if (isSelected && moveFocus) {
        btn.focus();
      }
    });

    const summary = renderSchedule();
    const activeShift = SHIFTS.find(function (s) {
      return s.id === activeShiftFilter;
    });
    const shiftName = activeShift ? getShiftTitleText(activeShift) : activeShiftFilter;
    announce(
      (currentLang === "en" ? "Showing " : "Exibindo ") +
        shiftName +
        ". " +
        formatLabSummaryAnnouncement(summary)
    );
  }

  function getUserInitials(name) {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return "IF";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function readAllProfilePrefs() {
    try {
      const raw = readStorage(STORAGE_KEYS.profilePrefs);
      return raw ? JSON.parse(raw) : {};
    } catch (_err) {
      return {};
    }
  }

  function getUserPrefsKey(user) {
    if (!user) return "";
    return String(user.email || user.id || user.nome || "default").toLowerCase();
  }

  function loadUserProfilePrefs(user) {
    const key = getUserPrefsKey(user);
    if (!key) return {};
    const all = readAllProfilePrefs();
    return all[key] || {};
  }

  function saveUserProfilePrefs(user, patch) {
    const key = getUserPrefsKey(user);
    if (!key) return;
    const all = readAllProfilePrefs();
    const current = all[key] || {};
    all[key] = Object.assign({}, current, patch);
    writeStorage(STORAGE_KEYS.profilePrefs, JSON.stringify(all));
  }

  function renderAvatarElement(container, name, avatarDataUrl) {
    if (!container) return;
    container.innerHTML = "";
    if (avatarDataUrl) {
      const img = document.createElement("img");
      img.src = avatarDataUrl;
      img.alt = "";
      container.appendChild(img);
    } else {
      container.textContent = getUserInitials(name);
    }
  }

  function syncUserProfileUI() {
    if (!currentUser) return;
    const prefs = loadUserProfilePrefs(currentUser);
    const displayName = prefs.nome || currentUser.nome || "Usuário";
    const avatarUrl = prefs.avatar || "";
    const isCoord = currentUser.perfil === "coordenador";
    const roleLabel =
      currentLang === "en"
        ? isCoord
          ? "Coordinator"
          : "Professor"
        : isCoord
          ? "Coordenador"
          : "Professor";

    currentUser.nome = displayName;

    if (dom.userBadge) {
      dom.userBadge.textContent = displayName;
    }
    if (dom.profileDisplayName) {
      dom.profileDisplayName.textContent = displayName;
    }
    if (dom.profileDisplayEmail) {
      dom.profileDisplayEmail.textContent = currentUser.email || "—";
    }
    if (dom.profileDisplayRole) {
      dom.profileDisplayRole.textContent = roleLabel;
    }
    if (dom.inputProfileName) {
      dom.inputProfileName.value = displayName;
    }
    if (dom.btnRemovePhoto) {
      dom.btnRemovePhoto.hidden = !avatarUrl;
    }

    renderAvatarElement(dom.headerAvatar, displayName, avatarUrl);
    renderAvatarElement(dom.popoverAvatar, displayName, avatarUrl);
  }

  function isProfilePopoverOpen() {
    return Boolean(dom.profilePopover && !dom.profilePopover.hidden);
  }

  function openProfilePopover() {
    if (!dom.profilePopover || !dom.btnProfileMenu) return;
    syncUserProfileUI();
    dom.profilePopover.hidden = false;
    dom.btnProfileMenu.setAttribute("aria-expanded", "true");
    if (dom.inputProfileName) {
      dom.inputProfileName.focus();
    }
  }

  function closeProfilePopover(restoreFocus) {
    if (!dom.profilePopover || !dom.btnProfileMenu) return;
    if (dom.profilePopover.hidden) return;
    dom.profilePopover.hidden = true;
    dom.btnProfileMenu.setAttribute("aria-expanded", "false");
    if (restoreFocus) {
      dom.btnProfileMenu.focus();
    }
  }

  function resizeAvatarFile(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("Falha ao ler arquivo."));
      };
      reader.onload = function () {
        const img = new Image();
        img.onerror = function () {
          reject(new Error("Arquivo de imagem inválido."));
        };
        img.onload = function () {
          const maxSize = 160;
          const canvas = document.createElement("canvas");
          canvas.width = maxSize;
          canvas.height = maxSize;
          const ctx = canvas.getContext("2d");
          const size = Math.min(img.width, img.height);
          const sx = (img.width - size) / 2;
          const sy = (img.height - size) / 2;
          ctx.drawImage(img, sx, sy, size, size, 0, 0, maxSize, maxSize);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function applyLanguage(lang, shouldAnnounce, shouldRender) {
    currentLang = lang === "en" ? "en" : "pt-BR";
    dom.html.lang = currentLang;
    writeStorage(STORAGE_KEYS.language, currentLang);

    if (dom.btnLangPt) dom.btnLangPt.setAttribute("aria-pressed", String(currentLang === "pt-BR"));
    if (dom.btnLangEn) dom.btnLangEn.setAttribute("aria-pressed", String(currentLang === "en"));

    const isEn = currentLang === "en";
    const subtitle = document.querySelector(".site-header .site-subtitle");
    if (subtitle) {
      subtitle.textContent = isEn
        ? "Daily lab schedule lookup and booking (07:00 to 22:00)"
        : "Consulta e agendamento diário dos laboratórios (07:00 às 22:00)";
    }
    const selHeading = document.getElementById("titulo-seletor");
    if (selHeading) {
      selHeading.textContent = isEn
        ? "Select a laboratory to view its schedule"
        : "Selecione o laboratório para consultar a agenda";
    }
    if (dom.labelThemeBtn) {
      dom.labelThemeBtn.textContent = isEn ? "High Contrast" : "Alto Contraste";
    }
    if (dom.labelChangePhoto) {
      dom.labelChangePhoto.textContent = isEn ? "Change photo" : "Alterar foto";
    }
    if (dom.btnRemovePhoto) {
      dom.btnRemovePhoto.textContent = isEn ? "Remove photo" : "Remover foto";
    }
    if (dom.labelProfileName) {
      dom.labelProfileName.textContent = isEn ? "Display name" : "Alterar nome";
    }
    if (dom.btnSaveProfileName) {
      dom.btnSaveProfileName.textContent = isEn ? "Save" : "Salvar";
    }
    if (dom.labelBtnLogout) {
      dom.labelBtnLogout.textContent = isEn ? "Sign out" : "Sair";
    }
    if (dom.btnPrevDay) {
      dom.btnPrevDay.textContent = isEn ? "< Previous day" : "< Dia anterior";
    }
    if (dom.btnToday) {
      dom.btnToday.textContent = isEn ? "Today" : "Hoje";
    }
    if (dom.btnNextDay) {
      dom.btnNextDay.textContent = isEn ? "Next day >" : "Próximo dia >";
    }
    const dateLabel = document.querySelector(".week-date-picker__label");
    if (dateLabel) {
      dateLabel.textContent = isEn ? "Other date:" : "Outra data:";
    }

    const shiftLabels = {
      manha: isEn ? "Morning" : "Manhã",
      tarde: isEn ? "Afternoon" : "Tarde",
      noite: isEn ? "Evening" : "Noite"
    };
    dom.shiftTabButtons.forEach(function (btn) {
      const lbl = btn.querySelector(".shift-tab__label");
      if (lbl && shiftLabels[btn.dataset.shiftTab]) {
        lbl.textContent = shiftLabels[btn.dataset.shiftTab];
      }
    });

    const filterLabels = {
      todos: isEn ? "All" : "Todos",
      "Disponível": isEn ? "Available" : "Disponíveis",
      "Pendente de Autorização": isEn ? "Pending" : "Pendentes",
      "Reservado": isEn ? "Reserved" : "Reservados"
    };
    dom.statusFilterButtons.forEach(function (btn) {
      const countSpan = btn.querySelector(".filter-count");
      const labelText = filterLabels[btn.dataset.statusFilter];
      if (labelText && countSpan) {
        btn.innerHTML = "";
        btn.appendChild(document.createTextNode(labelText + " "));
        btn.appendChild(countSpan);
      }
    });

    syncUserProfileUI();
    if (shouldRender && labsData.length > 0) {
      renderSchedule();
    }
    if (shouldAnnounce) {
      announce(isEn ? "Language changed to English." : "Idioma alterado para Português.");
    }
  }

  function applyProfile(profile, shouldRender) {
    activeProfile = profile === "coordenador" ? "coordenador" : "professor";
    const isCoordinator = activeProfile === "coordenador";
    if (dom.labAdminActions) {
      dom.labAdminActions.hidden = !isCoordinator;
    }
    if (dom.btnNewLab) {
      dom.btnNewLab.hidden = !isCoordinator;
    }
    if (dom.btnDeleteLab) {
      dom.btnDeleteLab.hidden = !isCoordinator;
    }
    writeStorage(STORAGE_KEYS.profile, activeProfile);

    if (shouldRender && labsData.length > 0) renderSchedule();
  }

  function showAppForUser(user) {
    const prefs = loadUserProfilePrefs(user);
    currentUser = Object.assign({}, user || {}, {
      nome: prefs.nome || (user && user.nome) || "Usuário"
    });
    document.body.classList.remove("not-logged");
    closeProfilePopover(false);
    applyProfile(currentUser.perfil, true);
    syncUserProfileUI();
  }

  function showLoginScreen() {
    closeProfilePopover(false);
    currentUser = null;
    document.body.classList.add("not-logged");
    if (dom.errorAuth) dom.errorAuth.textContent = "";
    if (dom.authForm) dom.authForm.reset();
    if (dom.inputAuthEmail) dom.inputAuthEmail.focus();
  }

  function applyFontScale(scale, shouldAnnounce) {
    currentFontScale = Math.min(FONT_LIMITS.max, Math.max(FONT_LIMITS.min, scale));
    dom.html.style.fontSize = currentFontScale + "%";
    dom.fontScaleIndicator.textContent = currentFontScale + "%";
    writeStorage(STORAGE_KEYS.fontScale, String(currentFontScale));
    if (shouldAnnounce) announce("Tamanho da fonte ajustado para " + currentFontScale + "%.");
  }

  function handleFontIncrease() {
    if (currentFontScale >= FONT_LIMITS.max) {
      announce("Tamanho máximo da fonte já atingido (" + FONT_LIMITS.max + "%).");
      return;
    }
    applyFontScale(currentFontScale + FONT_LIMITS.step, true);
  }

  function handleFontDecrease() {
    if (currentFontScale <= FONT_LIMITS.min) {
      announce("Tamanho mínimo da fonte já atingido (" + FONT_LIMITS.min + "%).");
      return;
    }
    applyFontScale(currentFontScale - FONT_LIMITS.step, true);
  }

  function applyHighContrast(enabled, shouldAnnounce) {
    isHighContrast = Boolean(enabled);
    dom.html.classList.toggle("high-contrast", isHighContrast);
    dom.btnHighContrast.setAttribute("aria-pressed", String(isHighContrast));
    writeStorage(STORAGE_KEYS.highContrast, String(isHighContrast));
    if (shouldAnnounce) {
      announce(
        isHighContrast ? "Modo de alto contraste ativado." : "Modo de alto contraste desativado."
      );
    }
  }

  async function init() {
    const savedFont = parseInt(readStorage(STORAGE_KEYS.fontScale), 10);
    if (!Number.isNaN(savedFont)) applyFontScale(savedFont, false);
    else applyFontScale(FONT_LIMITS.defaultScale, false);

    applyHighContrast(readStorage(STORAGE_KEYS.highContrast) === "true", false);
    applyLanguage(readStorage(STORAGE_KEYS.language) || "pt-BR", false, false);

    dom.btnFontIncrease.addEventListener("click", handleFontIncrease);
    dom.btnFontDecrease.addEventListener("click", handleFontDecrease);
    dom.btnHighContrast.addEventListener("click", function () {
      applyHighContrast(!isHighContrast, true);
    });

    if (dom.btnLangPt) {
      dom.btnLangPt.addEventListener("click", function () {
        if (currentLang !== "pt-BR") applyLanguage("pt-BR", true, true);
      });
    }
    if (dom.btnLangEn) {
      dom.btnLangEn.addEventListener("click", function () {
        if (currentLang !== "en") applyLanguage("en", true, true);
      });
    }

    if (dom.btnProfileMenu && dom.profilePopover) {
      dom.btnProfileMenu.addEventListener("click", function (event) {
        event.stopPropagation();
        if (isProfilePopoverOpen()) {
          closeProfilePopover(false);
        } else {
          openProfilePopover();
        }
      });

      document.addEventListener("click", function (event) {
        if (
          isProfilePopoverOpen() &&
          !dom.profilePopover.contains(event.target) &&
          !dom.btnProfileMenu.contains(event.target)
        ) {
          closeProfilePopover(false);
        }
      });

      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && isProfilePopoverOpen()) {
          event.preventDefault();
          closeProfilePopover(true);
        }
      });
    }

    if (dom.formProfileName) {
      dom.formProfileName.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!currentUser || !dom.inputProfileName) return;
        const newName = dom.inputProfileName.value.trim();
        if (!newName) {
          dom.inputProfileName.focus();
          return;
        }
        saveUserProfilePrefs(currentUser, { nome: newName });
        currentUser.nome = newName;
        writeStorage(STORAGE_KEYS.user, JSON.stringify(currentUser));
        syncUserProfileUI();
        renderSchedule();
        showToast(
          currentLang === "en"
            ? "Profile name updated to " + newName + "."
            : "Nome atualizado para " + newName + "."
        );
      });
    }

    if (dom.inputProfilePhoto) {
      dom.inputProfilePhoto.addEventListener("change", async function () {
        if (!currentUser || !dom.inputProfilePhoto.files || !dom.inputProfilePhoto.files[0]) return;
        const file = dom.inputProfilePhoto.files[0];
        try {
          const dataUrl = await resizeAvatarFile(file);
          saveUserProfilePrefs(currentUser, { avatar: dataUrl });
          syncUserProfileUI();
          showToast(
            currentLang === "en"
              ? "Profile photo updated."
              : "Foto de perfil atualizada."
          );
        } catch (_err) {
          showToast(
            currentLang === "en"
              ? "Could not load the selected image."
              : "Não foi possível carregar a imagem selecionada.",
            "neutral"
          );
        } finally {
          dom.inputProfilePhoto.value = "";
        }
      });
    }

    if (dom.btnRemovePhoto) {
      dom.btnRemovePhoto.addEventListener("click", function () {
        if (!currentUser) return;
        saveUserProfilePrefs(currentUser, { avatar: "" });
        syncUserProfileUI();
        showToast(
          currentLang === "en"
            ? "Profile photo removed."
            : "Foto de perfil removida.",
          "neutral"
        );
      });
    }

    if (dom.btnPrintSchedule) {
      dom.btnPrintSchedule.addEventListener("click", function () {
        window.print();
      });
    }

    if (dom.btnSair) {
      dom.btnSair.addEventListener("click", function () {
        writeStorage(STORAGE_KEYS.user, "");
        showLoginScreen();
      });
    }

    dom.btnCloseConflictAlert.addEventListener("click", function () {
      hideConflictAlert();
      dom.schedulePanel.focus();
    });

    dom.reserveForm.addEventListener("submit", handleReserveSubmit);
    dom.btnCancelModal.addEventListener("click", function () {
      closeReserveModal(true);
    });
    dom.btnCloseModal.addEventListener("click", function () {
      closeReserveModal(true);
    });
    dom.reserveDialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      closeReserveModal(true);
    });
    dom.reserveDialog.addEventListener("click", function (event) {
      if (event.target === dom.reserveDialog) closeReserveModal(true);
    });
    dom.inputProfessor.addEventListener("input", function () {
      if (dom.inputProfessor.value.trim()) setFieldError(dom.inputProfessor, dom.errorProfessor, "");
    });
    dom.inputSubject.addEventListener("input", function () {
      if (dom.inputSubject.value.trim()) setFieldError(dom.inputSubject, dom.errorSubject, "");
    });

    dom.btnConfirmCancellation.addEventListener("click", handleConfirmCancellation);
    dom.btnKeepReservation.addEventListener("click", function () {
      closeCancelModal(true);
    });
    dom.btnCloseCancelModal.addEventListener("click", function () {
      closeCancelModal(true);
    });
    dom.cancelDialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      closeCancelModal(true);
    });
    dom.cancelDialog.addEventListener("click", function (event) {
      if (event.target === dom.cancelDialog) closeCancelModal(true);
    });

    // Modal de Novo Laboratório (Coordenador)
    function closeNewLabModal() {
      if (dom.newLabDialog && dom.newLabDialog.open) dom.newLabDialog.close();
      if (dom.newLabForm) dom.newLabForm.reset();
      if (dom.errorLabName) setFieldError(dom.inputLabName, dom.errorLabName, "");
    }

    if (dom.btnNewLab && dom.newLabDialog) {
      dom.btnNewLab.addEventListener("click", function () {
        dom.newLabDialog.showModal();
        dom.inputLabName.focus();
      });
      dom.btnCloseNewLab.addEventListener("click", closeNewLabModal);
      dom.btnCancelNewLab.addEventListener("click", closeNewLabModal);
      dom.newLabDialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        closeNewLabModal();
      });
      dom.newLabDialog.addEventListener("click", function (event) {
        if (event.target === dom.newLabDialog) closeNewLabModal();
      });

      dom.newLabForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const nome = dom.inputLabName.value.trim();
        if (!nome) {
          setFieldError(dom.inputLabName, dom.errorLabName, "Informe o nome do laboratório.");
          dom.inputLabName.focus();
          return;
        }
        setFieldError(dom.inputLabName, dom.errorLabName, "");

        try {
          const response = await fetch(LABS_API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nome: nome })
          });
          const payload = await response.json().catch(function () {
            return {};
          });
          if (!response.ok) {
            setFieldError(dom.inputLabName, dom.errorLabName, payload.error || "Erro ao salvar laboratório.");
            return;
          }
          closeNewLabModal();
          await loadScheduleFromApi();
          if (payload.codigo) activeLabId = payload.codigo;
          renderLabTabs();
          renderSchedule();
          showToast('Laboratório "' + nome + '" adicionado com sucesso!');
        } catch (_err) {
          setFieldError(dom.inputLabName, dom.errorLabName, "Erro de conexão com a API.");
        }
      });
    }

    // Modal de Exclusão de Laboratório (Coordenador)
    let pendingDeleteLab = null;

    function closeDeleteLabModal(restoreFocus) {
      if (dom.deleteLabDialog && dom.deleteLabDialog.open) {
        dom.deleteLabDialog.close();
      }
      pendingDeleteLab = null;
      if (restoreFocus && dom.btnDeleteLab && !dom.btnDeleteLab.hidden) {
        dom.btnDeleteLab.focus();
      }
    }

    if (dom.btnDeleteLab && dom.deleteLabDialog) {
      dom.btnDeleteLab.addEventListener("click", function () {
        if (activeProfile !== "coordenador") return;
        const activeLab = labsData.find(function (lab) {
          return lab.id === activeLabId;
        });
        if (!activeLab || !activeLab.dbId) return;

        pendingDeleteLab = activeLab;
        if (dom.deleteLabName) {
          dom.deleteLabName.textContent = activeLab.name;
        }
        dom.deleteLabDialog.showModal();
        if (dom.btnKeepLab) dom.btnKeepLab.focus();
      });

      dom.btnCloseDeleteLab.addEventListener("click", function () {
        closeDeleteLabModal(true);
      });
      dom.btnKeepLab.addEventListener("click", function () {
        closeDeleteLabModal(true);
      });
      dom.deleteLabDialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        closeDeleteLabModal(true);
      });
      dom.deleteLabDialog.addEventListener("click", function (event) {
        if (event.target === dom.deleteLabDialog) closeDeleteLabModal(true);
      });

      dom.btnConfirmDeleteLab.addEventListener("click", async function () {
        if (!pendingDeleteLab || isRequestInFlight || activeProfile !== "coordenador") return;
        const labToDelete = pendingDeleteLab;
        isRequestInFlight = true;
        try {
          const response = await fetch(
            LABS_API_URL + "/" + encodeURIComponent(labToDelete.dbId),
            {
              method: "DELETE",
              headers: buildAuthHeaders(true),
              body: JSON.stringify({
                perfil: currentUser && currentUser.perfil ? currentUser.perfil : activeProfile
              })
            }
          );
          const payload = await response.json().catch(function () {
            return {};
          });
          if (!response.ok) {
            closeDeleteLabModal(true);
            showAlertBanner(
              "Não foi possível excluir o laboratório.",
              payload.error || "",
              true
            );
            return;
          }

          closeDeleteLabModal(false);
          hideConflictAlert();
          await loadScheduleFromApi();
          if (labsData.length > 0 && !labsData.some(function (l) { return l.id === activeLabId; })) {
            activeLabId = labsData[0].id;
          }
          renderLabTabs();
          renderSchedule();
          showToast('Laboratório "' + labToDelete.name + '" excluído com sucesso.', "neutral");
        } catch (_err) {
          closeDeleteLabModal(true);
          showAlertBanner(
            "Não foi possível excluir o laboratório.",
            "Erro de conexão com a API.",
            true
          );
        } finally {
          isRequestInFlight = false;
        }
      });
    }

    // Autenticação: Tela de Login e Cadastro
    let authMode = "login";

    function setAuthMode(mode) {
      authMode = mode === "register" ? "register" : "login";
      const isRegister = authMode === "register";
      if (dom.tabAuthLogin) dom.tabAuthLogin.setAttribute("aria-selected", String(!isRegister));
      if (dom.tabAuthRegister) dom.tabAuthRegister.setAttribute("aria-selected", String(isRegister));
      if (dom.authFieldNome) dom.authFieldNome.hidden = !isRegister;
      if (dom.btnSubmitAuth) dom.btnSubmitAuth.textContent = isRegister ? "Cadastrar" : "Entrar";
      if (dom.errorAuth) dom.errorAuth.textContent = "";
    }

    if (dom.tabAuthLogin) dom.tabAuthLogin.addEventListener("click", function () { setAuthMode("login"); });
    if (dom.tabAuthRegister) dom.tabAuthRegister.addEventListener("click", function () { setAuthMode("register"); });

    if (dom.authForm) {
      dom.authForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const email = dom.inputAuthEmail.value.trim();
        const senha = dom.inputAuthSenha.value;
        const nome = dom.inputAuthNome ? dom.inputAuthNome.value.trim() : "";

        if (!email || !senha || (authMode === "register" && !nome)) {
          dom.errorAuth.textContent = "Preencha todos os campos obrigatórios.";
          return;
        }

        const endpoint = authMode === "register" ? "/cadastro" : "/login";
        const body = authMode === "register"
          ? { nome: nome, email: email, senha: senha }
          : { email: email, senha: senha };

        try {
          const response = await fetch(AUTH_API_URL + endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
          });
          const payload = await response.json().catch(function () { return {}; });

          if (!response.ok) {
            dom.errorAuth.textContent = payload.error || "Não foi possível autenticar.";
            return;
          }

          writeStorage(STORAGE_KEYS.user, JSON.stringify(payload));
          showAppForUser(payload);
          showToast(
            (authMode === "register" ? "Conta criada! " : "Bem-vindo(a), ") +
            payload.nome +
            " (" + (payload.perfil === "coordenador" ? "Coordenador" : "Professor") + ")."
          );
        } catch (_err) {
          dom.errorAuth.textContent = "Erro de conexão com o servidor.";
        }
      });
    }

    dom.shiftTabButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectShift(btn.dataset.shiftTab, false);
      });
      btn.addEventListener("keydown", function (event) {
        const tabs = Array.from(dom.shiftTabButtons);
        const currentIdx = tabs.indexOf(event.currentTarget);
        if (currentIdx === -1) return;
        let nextIdx = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          nextIdx = (currentIdx + 1) % tabs.length;
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
        } else if (event.key === "Home") {
          nextIdx = 0;
        } else if (event.key === "End") {
          nextIdx = tabs.length - 1;
        }
        if (nextIdx !== null) {
          event.preventDefault();
          selectShift(tabs[nextIdx].dataset.shiftTab, true);
        }
      });
    });

    dom.statusFilterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const selected = btn.dataset.statusFilter;
        if (activeStatusFilter === selected) return;
        activeStatusFilter = selected;
        dom.statusFilterButtons.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.dataset.statusFilter === activeStatusFilter));
        });
        renderSchedule();
        announce("Filtro aplicado: " + btn.textContent.trim() + ".");
      });
    });

    if (dom.inputDateAgenda) {
      dom.inputDateAgenda.addEventListener("change", function () {
        if (dom.inputDateAgenda.value) selectDate(dom.inputDateAgenda.value);
      });
    }
    if (dom.btnPrevDay) {
      dom.btnPrevDay.addEventListener("click", function () {
        stepDate(-1);
      });
    }
    if (dom.btnNextDay) {
      dom.btnNextDay.addEventListener("click", function () {
        stepDate(1);
      });
    }
    if (dom.btnToday) {
      dom.btnToday.addEventListener("click", function () {
        selectDate(getTodayDateString());
      });
    }

    renderWeekStrip();
    await loadScheduleFromApi();
    renderLabTabs();
    renderSchedule();

    // Verifica se já existe usuário salvo
    let loggedUser = null;
    try {
      const savedUserRaw = readStorage(STORAGE_KEYS.user);
      if (savedUserRaw) loggedUser = JSON.parse(savedUserRaw);
    } catch (_err) {}

    if (loggedUser && loggedUser.perfil) {
      showAppForUser(loggedUser);
    } else {
      showLoginScreen();
    }
  }

  init();
})();