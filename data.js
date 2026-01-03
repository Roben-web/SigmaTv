/*********************************
 * SHARED DATA (FROM ADMIN)
 *********************************/
const defaultServices = {
    // TV Channels
    channel1: { type: "tv", stream: "", epg: [] },
    channel2: { type: "tv", stream: "", epg: [] },
    channel3: { type: "tv", stream: "", epg: [] },
    channel4: { type: "tv", stream: "", epg: [] },
    channel5: { type: "tv", stream: "", epg: [] },
    channel6: { type: "tv", stream: "", epg: [] },
    channel7: { type: "tv", stream: "", epg: [] },
    channel8: { type: "tv", stream: "", epg: [] },
    channel9: { type: "tv", stream: "", epg: [] },
    channel10:{ type: "tv", stream: "", epg: [] },
    channel11:{ type: "tv", stream: "", epg: [] },
    channel12:{ type: "tv", stream: "", epg: [] },
    channel13:{ type: "tv", stream: "", epg: [] },
    channel14:{ type: "tv", stream: "", epg: [] },
    channel15:{ type: "tv", stream: "", epg: [] },
    channel16:{ type: "tv", stream: "", epg: [] },
    channel17:{ type: "tv", stream: "", epg: [] },
    channel18:{ type: "tv", stream: "", epg: [] },
    channel19:{ type: "tv", stream: "", epg: [] },
    channel20:{ type: "tv", stream: "", epg: [] },

    // Radio Channels
    radio1: { type: "radio", stream: "", epg: [] },
    radio2: { type: "radio", stream: "", epg: [] }
};

let services = JSON.parse(localStorage.getItem("services")) || defaultServices;

function saveServices() {
    localStorage.setItem("services", JSON.stringify(services));
}

/*********************************
 * PLAYER STATE
 *********************************/
let currentServiceKey = "channel1";
let hlsInstance = null;

const tvPlayer = document.getElementById("tvPlayer");
const radioPlayer = document.getElementById("radioPlayer");
const epgList = document.getElementById("epgList");

const tvChannelContainer = document.querySelector(".channels.scrollable");
const radioChannelContainer = document.querySelector(".channels:not(.scrollable)");

/*********************************
 * BUILD CHANNEL BUTTONS
 *********************************/
function buildChannelButtons() {
    tvChannelContainer.innerHTML = "<h4>TV Channels</h4>";
    radioChannelContainer.innerHTML = "<h4>Radio</h4>";

    Object.keys(services)
        .sort()
        .forEach(key => {
            const service = services[key];
            const btn = document.createElement("button");

            btn.dataset.key = key;
            btn.dataset.type = service.type;
            btn.textContent = service.type === "radio"
                ? `📻 ${key.toUpperCase()}`
                : `📺 ${key.toUpperCase()}`;

            btn.addEventListener("click", () => playService(key));

            if (service.type === "radio") {
                radioChannelContainer.appendChild(btn);
            } else {
                tvChannelContainer.appendChild(btn);
            }
        });
}

/*********************************
 * PLAY STREAM
 *********************************/
function playService(key) {
    const service = services[key];
    if (!service) return;

    currentServiceKey = key;

    // Remove active from all buttons
    document.querySelectorAll("button[data-key]").forEach(b => b.classList.remove("active"));
    document.querySelector(`button[data-key="${key}"]`)?.classList.add("active");

    // Destroy previous HLS if exists
    if (hlsInstance) {
        hlsInstance.destroy();
        hlsInstance = null;
    }

    // Handle no stream configured
    if (!service.stream) {
        tvPlayer.pause();
        tvPlayer.style.display = "none";
        radioPlayer.pause();
        radioPlayer.style.display = "none";
        epgList.innerHTML = "<li>No stream configured</li>";
        return;
    }

    if (service.type === "tv") {
        radioPlayer.pause();
        radioPlayer.style.display = "none";

        tvPlayer.style.display = "block";
        tvPlayer.src = "";

        if (Hls.isSupported()) {
            hlsInstance = new Hls({ lowLatencyMode: true });
            hlsInstance.loadSource(service.stream);
            hlsInstance.attachMedia(tvPlayer);
            hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => tvPlayer.play());
        } else if (tvPlayer.canPlayType("application/vnd.apple.mpegurl")) {
            tvPlayer.src = service.stream;
            tvPlayer.play();
        }
    } else {
        tvPlayer.pause();
        tvPlayer.style.display = "none";

        radioPlayer.style.display = "block";
        radioPlayer.src = service.stream;
        radioPlayer.play();
    }

    renderEPG(service.epg || []);
}

/*********************************
 * RENDER EPG
 *********************************/
function renderEPG(epg = []) {
    epgList.innerHTML = "";

    if (!epg.length) {
        epgList.innerHTML = "<li>No schedule available</li>";
        return;
    }

    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();

    epg.forEach(p => {
        const li = document.createElement("li");

        const [sh, sm] = p.start.split(":").map(Number);
        const [eh, em] = p.end.split(":").map(Number);

        const start = sh * 60 + sm;
        const end = eh * 60 + em;

        if (nowMin >= start && nowMin < end) {
            li.classList.add("current");
        }

        li.innerHTML = `
            <span class="time">${p.start} - ${p.end}</span>
            <span class="title">${p.title}</span>
        `;
        epgList.appendChild(li);
    });
}

/*********************************
 * LIVE ADMIN → VIEWER SYNC
 *********************************/
window.addEventListener("storage", () => {
    services = JSON.parse(localStorage.getItem("services")) || services;
    buildChannelButtons();
    playService(currentServiceKey);
});

/*********************************
 * INITIALIZE
 *********************************/
buildChannelButtons();
playService(currentServiceKey);

// Update EPG every minute
setInterval(() => {
    renderEPG(services[currentServiceKey]?.epg || []);
}, 60000);
