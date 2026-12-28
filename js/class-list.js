/*
 * Class list shared by the Name Spinner and the Team Generator.
 * A class can identify its students by name or by student number. Each kind
 * keeps its own list, so switching between them never loses what was typed.
 *
 * Saved state: { mode: "names" | "numbers", names: [], numbers: [] }
 * Lists saved before this option existed only have { names: [] }.
 */
window.HelpingTeachersClassList = {
  create: function (options) {
    const { panel, pasteInput, importBtn, getEntries, onSwitch, onFill } = options;
    const isSpanish = (document.documentElement.lang || "").toLowerCase().startsWith("es");
    const MAX_RANGE = 200;

    const text = isSpanish
      ? {
          legend: "Identificar a los estudiantes por",
          names: "Nombres",
          numbers: "Números",
          from: "Del",
          to: "al",
          fill: "Llenar",
          rangeError: `Escribe un rango válido, de hasta ${MAX_RANGE} números.`,
          repeated: "Números repetidos:",
          numberField: "Número del estudiante",
          numberHeader: "Número del Estudiante",
          numberEmpty: "Agrega al menos un número.",
          numberPaste: "Pega los números aquí, uno por línea o separados por comas",
          numberImport: "Importar Números",
          numberPrivacy:
            "Nota de privacidad: usa los números que asignas en tu clase, no el número oficial de identificación de la escuela. Guarda fuera de este sitio la lista que dice a quién pertenece cada número."
        }
      : {
          legend: "Identify students by",
          names: "Names",
          numbers: "Numbers",
          from: "From",
          to: "to",
          fill: "Fill",
          rangeError: `Enter a valid range of up to ${MAX_RANGE} numbers.`,
          repeated: "Repeated numbers:",
          numberField: "Student number",
          numberHeader: "Student Number",
          numberEmpty: "Please enter at least one number.",
          numberPaste: "Paste numbers here, one per line or separated by commas",
          numberImport: "Import Numbers",
          numberPrivacy:
            "Privacy note: Use the numbers you assign in your class, not official school ID numbers. Keep the list of who each number belongs to outside this site."
        };

    const header = panel.querySelector(".name-list-table-header span");
    const privacyNote = panel.querySelector(".student-privacy-note");
    const pasteLabel = panel.querySelector(`label[for="${pasteInput.id}"]`);
    const namesText = {
      header: header.textContent,
      privacy: privacyNote.textContent,
      paste: pasteLabel.textContent,
      placeholder: pasteInput.placeholder,
      importLabel: importBtn.textContent
    };

    const lists = { names: [], numbers: [] };
    let mode = "names";

    const controls = document.createElement("div");
    controls.className = "class-list-mode";
    controls.innerHTML = `
      <fieldset class="class-list-mode-options">
        <legend>${text.legend}</legend>
        <label><input type="radio" name="classListMode" value="names" checked /><span>${text.names}</span></label>
        <label><input type="radio" name="classListMode" value="numbers" /><span>${text.numbers}</span></label>
      </fieldset>
      <form class="class-list-range" hidden novalidate>
        <label>${text.from} <input type="number" min="0" step="1" value="1" data-range-from /></label>
        <label>${text.to} <input type="number" min="0" step="1" value="25" data-range-to /></label>
        <button type="submit" class="btn btn-light">${text.fill}</button>
      </form>
      <p class="class-list-warning" role="status"></p>
    `;
    panel.querySelector(".name-list-table").before(controls);

    const radios = Array.from(controls.querySelectorAll('input[type="radio"]'));
    const range = controls.querySelector(".class-list-range");
    const fromInput = controls.querySelector("[data-range-from]");
    const toInput = controls.querySelector("[data-range-to]");
    const warning = controls.querySelector(".class-list-warning");

    function isNumbers() {
      return mode === "numbers";
    }

    function setMode(nextMode) {
      mode = nextMode;
      radios.forEach(radio => (radio.checked = radio.value === mode));
      range.hidden = !isNumbers();
      header.textContent = isNumbers() ? text.numberHeader : namesText.header;
      privacyNote.textContent = isNumbers() ? text.numberPrivacy : namesText.privacy;
      pasteLabel.textContent = isNumbers() ? text.numberPaste : namesText.paste;
      pasteInput.placeholder = isNumbers() ? "3\n7\n12\n18" : namesText.placeholder;
      importBtn.textContent = isNumbers() ? text.numberImport : namesText.importLabel;
      warning.textContent = "";
    }

    function checkRepeated() {
      const entries = isNumbers() ? getEntries() : [];
      const repeated = new Set(entries.filter((entry, index) => entries.indexOf(entry) !== index));
      warning.textContent = repeated.size ? `${text.repeated} ${Array.from(repeated).join(", ")}` : "";
    }

    radios.forEach(function (radio) {
      radio.addEventListener("change", function () {
        lists[mode] = getEntries();
        setMode(radio.value);
        onSwitch(lists[mode]);
        checkRepeated();
      });
    });

    range.addEventListener("submit", function (event) {
      event.preventDefault();
      const from = fromInput.valueAsNumber;
      const to = toInput.valueAsNumber;
      const valid = Number.isInteger(from) && Number.isInteger(to) && from >= 0 && to >= from && to - from < MAX_RANGE;
      if (!valid) {
        warning.textContent = text.rangeError;
        return;
      }
      onFill(Array.from({ length: to - from + 1 }, (_, index) => String(from + index)));
      checkRepeated();
    });

    return {
      checkRepeated,

      // Text for the row fields and messages; null means "use the names text".
      fieldLabel: () => (isNumbers() ? text.numberField : null),
      emptyMessage: () => (isNumbers() ? text.numberEmpty : null),
      inputMode: () => (isNumbers() ? "numeric" : "text"),

      // How a student is shown in results: 7 becomes #7.
      format: entry => (isNumbers() && /^\d+$/.test(entry) ? `#${entry}` : entry),

      // Pasted numbers may come from a spreadsheet row, a column or a sentence.
      parse: function (value) {
        const entries = value
          .split(isNumbers() ? /[\s,;]+/ : "\n")
          .map(entry => entry.trim())
          .filter(Boolean);
        return isNumbers() ? Array.from(new Set(entries)) : entries;
      },

      getState: function () {
        lists[mode] = getEntries();
        return { mode, names: lists.names.slice(), numbers: lists.numbers.slice() };
      },

      // Returns the entries to show, or null when there is no saved list.
      load: function (state) {
        if (!state || !Array.isArray(state.names)) return null;
        lists.names = state.names.map(String);
        lists.numbers = Array.isArray(state.numbers) ? state.numbers.map(String) : [];
        setMode(state.mode === "numbers" ? "numbers" : "names");
        return lists[mode];
      },

      setDisabled: function (disabled) {
        controls.querySelectorAll("input, button").forEach(control => (control.disabled = disabled));
      }
    };
  }
};
