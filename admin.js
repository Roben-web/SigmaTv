// =============================
// DOM ELEMENTS
// =============================
const serviceSelect = document.getElementById("serviceSelect");
const streamInput = document.getElementById("streamInput");
const streamLabel = document.getElementById("streamLabel");
const epgEditor = document.getElementById("epgEditor");

const startInput = document.getElementById("start");
const endInput = document.getElementById("end");
const titleInput = document.getElementById("title");

// =============================
// LOAD SERVICES INTO SELECT
// =============================
function loadServices() {
    const previousSelection = serviceSelect.value;
    serviceSelect.innerHTML = "";

    Object.keys(services)
        .sort() // keeps channels in order
        .forEach(key => {
            const service = services[key];
            const option = document.createElement("option");
            option.value = key;
            option.textContent = service.type === "radio"
                ? `📻 ${key.toUpperCase()}`
                : `📺 ${key.toUpperCase()}`;
            serviceSelect.appendChild(option);
        });

    // Restore previous selection if possible
    if (previousSelection && services[previousSelection]) {
        serviceSelect.value = previousSelection;
    }

    // Auto-select first channel if none selected
    if (!serviceSelect.value && serviceSelect.options.length) {
        serviceSelect.selectedIndex = 0;
    }

    loadService();
}

// =============================
// LOAD SELECTED SERVICE
// =============================
function loadService() {
    const key = serviceSelect.value;
    const service = services[key];
    if (!service) return;

    // Ensure EPG exists
    service.epg = service.epg || [];

    // Stream URL
    streamInput.value = service.stream || "";

    // TV / Radio label
    streamLabel.textContent = service.type === "radio"
        ? "Radio Stream URL"
        : "TV Stream URL";

    renderAdminEPG(service.epg);
    startInput.focus();
}

serviceSelect.addEventListener("change", loadService);

// =============================
// SAVE STREAM
// =============================
function saveStream() {
    const url = streamInput.value.trim();
    if (!url) return alert("Stream URL cannot be empty");

    services[serviceSelect.value].stream = url;
    saveServices();

    alert("✅ Stream saved successfully");
}

// =============================
// RENDER ADMIN EPG
// =============================
function renderAdminEPG(epg = []) {
    epgEditor.innerHTML = "";

    if (!epg.length) {
        epgEditor.innerHTML = `
            <div style="opacity:0.6; padding:10px;">
                No schedule available
            </div>`;
        return;
    }

    epg.forEach((program, index) => {
        const row = document.createElement("div");
        row.className = "epg-row";
        row.innerHTML = `
            <span>${program.start} – ${program.end}</span>
            <strong>${program.title}</strong>
            <button data-index="${index}">❌</button>
        `;
        epgEditor.appendChild(row);

        // DELETE button event
        row.querySelector("button").addEventListener("click", () => deleteProgram(index));
    });

    // Auto-scroll to latest program
    epgEditor.scrollTop = epgEditor.scrollHeight;
}

// =============================
// ADD PROGRAM
// =============================
function addProgram() {
    const start = startInput.value.trim();
    const end = endInput.value.trim();
    const title = titleInput.value.trim();

    if (!start || !end || !title) return alert("Please fill all fields");

    const service = services[serviceSelect.value];
    service.epg = service.epg || [];

    // Check for time conflict
    const conflict = service.epg.find(p => p.start === start && p.end === end);
    if (conflict) return alert("Program already exists at this time");

    service.epg.push({ start, end, title });
    saveServices();
    loadService();

    startInput.value = "";
    endInput.value = "";
    titleInput.value = "";
    startInput.focus();
}

// =============================
// DELETE PROGRAM
// =============================
function deleteProgram(index) {
    if (!confirm("Delete this program?")) return;

    const service = services[serviceSelect.value];
    if (!service?.epg) return;

    service.epg.splice(index, 1);
    saveServices();
    loadService();
}

// =============================
// KEYBOARD UX (ENTER TO ADD)
// =============================
[startInput, endInput, titleInput].forEach(input => {
    input.addEventListener("keydown", e => {
        if (e.key === "Enter") addProgram();
    });
});

// =============================
// INIT
// =============================
loadServices();
