document.addEventListener("DOMContentLoaded", function () {
  const rowsContainer = document.getElementById("nameRows");
  const addStudentBtn = document.getElementById("addStudentBtn");
  const pasteListToggleBtn = document.getElementById("pasteListToggleBtn");
  const pasteListPanel = document.getElementById("pasteListPanel");
  const pasteNamesInput = document.getElementById("pasteNames");
  const importNamesBtn = document.getElementById("importNamesBtn");
  const cancelPasteBtn = document.getElementById("cancelPasteBtn");

  const spinBtn = document.getElementById("spinBtn");
  const fullscreenBtn = document.getElementById("fullscreenNameSpinnerBtn");
  const clearBtn = document.getElementById("clearBtn");
  const result = document.getElementById("result");
  const studentCountBadge = document.getElementById("studentCountBadge");
  const recentPicksList = document.getElementById("recentPicksList");

  const card = document.querySelector(".name-spinner-card");

  if (
    !rowsContainer ||
    !addStudentBtn ||
    !pasteListToggleBtn ||
    !pasteListPanel ||
    !pasteNamesInput ||
    !importNamesBtn ||
    !cancelPasteBtn ||
    !spinBtn ||
    !fullscreenBtn ||
    !clearBtn ||
    !result ||
    !studentCountBadge ||
    !recentPicksList ||
    !card
  ) {
    return;
  }

  const isSpanish =
    document.documentElement.lang &&
    document.documentElement.lang.toLowerCase().startsWith("es");

  const text = isSpanish
    ? {
        studentName: "Nombre del estudiante",
        removeStudent: "Eliminar estudiante",
        students: "Estudiantes",
        student: "Estudiante",
        fairPick: "Selección justa",
        empty: "Agrega al menos un nombre.",
        ready: "Listo para girar...",
        choosing: "Eligiendo...",
        enterFullscreen: "Pantalla Completa",
        exitFullscreen: "Salir de Pantalla Completa",
        recentPicks: "Seleccionados Recientes"
      }
    : {
        studentName: "Student name",
        removeStudent: "Remove student",
        students: "Students",
        student: "Student",
        fairPick: "Fair Pick",
        empty: "Please enter at least one name.",
        ready: "Ready to spin...",
        choosing: "Choosing...",
        enterFullscreen: "Fullscreen Mode",
        exitFullscreen: "Exit Fullscreen",
        recentPicks: "Recent Picks"
      };

  let spinning = false;
  let recentPicks = [];
  const CLASS_LIST_STORAGE_KEY = "helpingTeachers.classList";
  const NAME_SPINNER_STORAGE_KEY = "helpingTeachers.nameSpinner";
  let saveTimer = null;
  let cloudLoaded = false;

  const classList = window.HelpingTeachersClassList.create({
    panel: card.querySelector(".name-spinner-builder-panel"),
    pasteInput: pasteNamesInput,
    importBtn: importNamesBtn,
    getEntries: getNames,
    onSwitch: replaceList,
    onFill: replaceList
  });

  function replaceList(entries) {
    showEntries(entries);
    resetResult();
    saveNameList();
  }

  function escapeAttribute(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }

  function getRows() {
    return Array.from(
      rowsContainer.querySelectorAll(".name-list-row")
    );
  }

  function createRow(value = "") {
    const row = document.createElement("div");
    const label = classList.fieldLabel() || text.studentName;
    row.className = "name-list-row";

    row.innerHTML = `
      <input
        type="text"
        class="student-name-input"
        inputmode="${classList.inputMode()}"
        aria-label="${label}"
        placeholder="${label}"
        value="${escapeAttribute(value)}"
      />

      <button
        type="button"
        class="student-remove-btn"
        aria-label="${text.removeStudent}"
      >
        ×
      </button>
    `;

    return row;
  }

  function renumberRows() {
    getRows().forEach(function (row, index) {
      const input = row.querySelector(".student-name-input");

      input.setAttribute(
        "aria-label",
        `${classList.fieldLabel() || text.studentName} ${index + 1}`
      );
    });
  }

  function isRowFilled(row) {
    const input = row.querySelector(".student-name-input");

    return input.value.trim() !== "";
  }

  function ensureEmptyRowAtEnd() {
    const rows = getRows();
    const lastRow = rows[rows.length - 1];

    if (!lastRow || isRowFilled(lastRow)) {
      rowsContainer.appendChild(createRow());
      renumberRows();
    }
  }

  function addRow(value = "") {
    rowsContainer.appendChild(createRow(value));
    renumberRows();
    updateStudentCount();
  }

  function getNames() {
    return getRows()
      .map(function (row) {
        const input = row.querySelector(".student-name-input");
        return input.value.trim();
      })
      .filter(function (name) {
        return name.length > 0;
      });
  }


  function saveNameList() {
    const state = classList.getState();
    localStorage.setItem(CLASS_LIST_STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem(NAME_SPINNER_STORAGE_KEY, JSON.stringify(state));
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      if (window.HelpingTeachersAuth && window.HelpingTeachersAuth.isSignedIn()) {
        window.HelpingTeachersAuth.saveToolSetting("class-list", "names", state);
      }
    }, 700);
  }

  function applyNameList(state) {
    const entries = classList.load(state);
    if (!entries) return false;
    showEntries(entries);
    classList.checkRepeated();
    return true;
  }

  function showEntries(entries) {
    rowsContainer.innerHTML = "";
    entries.forEach(entry => addRow(entry));
    ensureEmptyRowAtEnd();
    updateStudentCount();
  }

  function resetResult() {
    recentPicks = [];
    renderRecentPicks();
    result.classList.remove("winner");
    showMessage(text.ready);
  }

  function loadLocalNameList() {
    try {
      return JSON.parse(localStorage.getItem(CLASS_LIST_STORAGE_KEY)) || JSON.parse(localStorage.getItem(NAME_SPINNER_STORAGE_KEY));
    } catch (error) {
      return null;
    }
  }

  async function loadCloudNameList() {
    if (!window.HelpingTeachersAuth || !window.HelpingTeachersAuth.isSignedIn() || cloudLoaded) return;
    cloudLoaded = true;
    const { data, error } = await window.HelpingTeachersAuth.getToolSetting("class-list", "names");
    if (!error && data && applyNameList(data)) {
      localStorage.setItem(CLASS_LIST_STORAGE_KEY, JSON.stringify(data));
      localStorage.setItem(NAME_SPINNER_STORAGE_KEY, JSON.stringify(data));
    }
  }
  function updateStudentCount() {
    const count = getNames().length;

    studentCountBadge.textContent =
      count === 1
        ? `1 ${text.student}`
        : `${count} ${text.students}`;
  }

  function pickRandomName(names) {
    const randomIndex = Math.floor(Math.random() * names.length);
    return names[randomIndex];
  }

  function showMessage(message) {
    result.textContent = message;
  }

  function showWinner(name) {
    result.classList.remove("winner");

    void result.offsetWidth;

    result.classList.add("winner");

    showMessage("🎉 " + classList.format(name));

    addRecentPick(name);
  }

  function addRecentPick(name) {
    recentPicks = recentPicks.filter(function (item) {
      return item !== name;
    });

    recentPicks.unshift(name);

    if (recentPicks.length > 5) {
      recentPicks = recentPicks.slice(0, 5);
    }

    renderRecentPicks();
  }

  function renderRecentPicks() {
    recentPicksList.innerHTML = "";

    recentPicks.forEach(function (name) {
      const item = document.createElement("span");
      item.className = "recent-pick-item";
      item.textContent = classList.format(name);
      recentPicksList.appendChild(item);
    });
  }

  function setInputsDisabled(disabled) {
    getRows().forEach(function (row) {
      const input = row.querySelector(".student-name-input");
      const removeBtn = row.querySelector(".student-remove-btn");

      input.disabled = disabled;
      removeBtn.disabled = disabled;
    });

    addStudentBtn.disabled = disabled;
    pasteListToggleBtn.disabled = disabled;
    clearBtn.disabled = disabled;
    classList.setDisabled(disabled);
  }

  function spin() {
    if (spinning) {
      return;
    }

    const names = getNames();

    if (names.length === 0) {
      showMessage(classList.emptyMessage() || text.empty);

      const firstInput = rowsContainer.querySelector(
        ".student-name-input"
      );

      if (firstInput) {
        firstInput.focus();
      }

      return;
    }

    spinning = true;
    spinBtn.disabled = true;
    setInputsDisabled(true);

    result.classList.remove("winner");
    showMessage(text.choosing);

    let counter = 0;
    const maxSpins = 28;

    const spinInterval = setInterval(function () {
      showMessage(classList.format(pickRandomName(names)));
      counter++;

      if (counter >= maxSpins) {
        clearInterval(spinInterval);

        const selectedName = pickRandomName(names);

        showWinner(selectedName);

        spinning = false;
        spinBtn.disabled = false;
        setInputsDisabled(false);
      }
    }, 75);
  }

  function isFullscreenActive() {
    return document.fullscreenElement === card;
  }

  function updateFullscreenButton() {
    fullscreenBtn.textContent = isFullscreenActive()
      ? text.exitFullscreen
      : text.enterFullscreen;
  }

  function toggleFullscreen() {
    if (!document.fullscreenEnabled) {
      fullscreenBtn.hidden = true;
      return;
    }

    if (isFullscreenActive()) {
      document.exitFullscreen?.();
      return;
    }

    card.requestFullscreen?.();
  }
  function clearAll() {
    if (spinning) {
      return;
    }

    rowsContainer.innerHTML = "";
    recentPicks = [];

    addRow();
    addRow();
    addRow();

    ensureEmptyRowAtEnd();
    updateStudentCount();
    renderRecentPicks();

    result.classList.remove("winner");
    showMessage(text.ready);

    const firstInput = rowsContainer.querySelector(
      ".student-name-input"
    );

    if (firstInput) {
      firstInput.focus();
    }

    classList.checkRepeated();
    saveNameList();
  }

  function importNames() {
    const names = classList.parse(pasteNamesInput.value);

    if (!names.length) {
      pasteNamesInput.focus();
      return;
    }

    showEntries(names);
    classList.checkRepeated();

    pasteNamesInput.value = "";
    pasteListPanel.hidden = true;

    result.classList.remove("winner");
    showMessage(text.ready);
    saveNameList();
  }

  rowsContainer.addEventListener("input", function (event) {
    if (event.target.classList.contains("student-name-input")) {
      ensureEmptyRowAtEnd();
      updateStudentCount();
      classList.checkRepeated();
      saveNameList();
    }
  });

  rowsContainer.addEventListener("click", function (event) {
    if (!event.target.classList.contains("student-remove-btn")) {
      return;
    }

    const row = event.target.closest(".name-list-row");

    if (!row) {
      return;
    }

    row.remove();

    if (!getRows().length) {
      addRow();
    }

    ensureEmptyRowAtEnd();
    renumberRows();
    updateStudentCount();
    classList.checkRepeated();
    saveNameList();
  });

  addStudentBtn.addEventListener("click", function () {
    addRow();

    const rows = getRows();
    const lastRow = rows[rows.length - 1];
    const input = lastRow.querySelector(".student-name-input");

    input.focus();
  });

  pasteListToggleBtn.addEventListener("click", function () {
    pasteListPanel.hidden = !pasteListPanel.hidden;

    if (!pasteListPanel.hidden) {
      pasteNamesInput.focus();
    }
  });

  cancelPasteBtn.addEventListener("click", function () {
    pasteListPanel.hidden = true;
    pasteNamesInput.value = "";
  });

  importNamesBtn.addEventListener("click", importNames);

  spinBtn.addEventListener("click", spin);
  fullscreenBtn.addEventListener("click", toggleFullscreen);
  clearBtn.addEventListener("click", clearAll);

  document.addEventListener("fullscreenchange", updateFullscreenButton);

  document.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      if (
        document.activeElement &&
        ["INPUT", "TEXTAREA", "BUTTON"].includes(
          document.activeElement.tagName
        )
      ) {
        return;
      }

      spin();
    }
  });

  applyNameList(loadLocalNameList());
  if (window.HelpingTeachersAuth && typeof window.HelpingTeachersAuth.onReady === "function") {
    window.HelpingTeachersAuth.onReady(loadCloudNameList);
  }
  renumberRows();
  ensureEmptyRowAtEnd();
  updateStudentCount();
  updateFullscreenButton();

  if (!document.fullscreenEnabled) {
    fullscreenBtn.hidden = true;
  }

  showMessage(text.ready);
});