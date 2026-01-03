/*********************************
 * DEFAULT SERVICES (PERMANENT BASE)
 *********************************/
const defaultServices = {
    channel1: {
        type: "tv",
        streams: [
            "https://aegis-cloudfront-1.tubi.video/a0ad4b53-ab3a-48dd-be12-bc7f533c372c/240p-cc/index.m3u8",
            "https://vs-hls-push-ww-live.akamaized.net/x=4/i=urn:bbc:pips:service:bbc_news_channel_hd/t=3840/v=pv14/b=5070016/main.m3u8"
        ],
        epg: []
    },

    channel2: {
        type: "tv",
        streams: [
            "https://fl31.moveonjoy.com/DISNEY/tracks-v1a1/mono.ts.m3u8"
        ],
        epg: []
    },

    channel3: {
        type: "tv",
        streams: [
            "https://3abn.bozztv.com/3abn2/Kids_live/smil:Kids_live.smil/chunklist_w374068879_b928000_slen.m3u8?nimblesessionid=488408744"
        ],
        epg: []
    },

    // auto-generate empty channels up to 20
    ...Object.fromEntries(
        Array.from({ length: 17 }, (_, i) => [
            `channel${i + 4}`,
            { type: "tv", streams: [], epg: [] }
        ])
    ),

    radio1: { type: "radio", streams: [], epg: [] },
    radio2: { type: "radio", streams: [], epg: [] }
};

/*********************************
 * LOAD / SAVE SERVICES
 *********************************/
function loadServices() {
    const saved = localStorage.getItem("services");
    return saved ? JSON.parse(saved) : structuredClone(defaultServices);
}

function saveServices() {
    localStorage.setItem("services", JSON.stringify(services));
}

let services = loadServices();

/*********************************
 * PLAYER STATE
 *********************************/
let currentServiceKey = "channel1";
let hlsInstance = null;
let currentStreamIndex = 0;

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
            btn.textContent =
                service.type === "radio"
                    ? `📻 ${key.toUpperCase()}`
                    : `📺 ${key.toUpperCase()}`;

            btn.onclick = () => playService(key);

            service.type === "radio"
                ? radioChannelContainer.appendChild(btn)
                : tvChannelContainer.appendChild(btn);
        });
}

/*********************************
 * INTERNET SPEED ESTIMATION
 *********************************/
function estimateSpeedMbps() {
    const nav = navigator.connection;
    if (!nav) return 2; // safe fallback
    return nav.downlink || 2;
}

/*********************************
 * PLAY SERVICE
 *********************************/
function playService(key) {
    const service = services[key];
    if (!service) return;

    currentServiceKey = key;
    currentStreamIndex = 0;

    document.querySelectorAll("button[data-key]").forEach(b => b.classList.remove("active"));
    document.querySelector(`button[data-key="${key}"]`)?.classList.add("active");

    if (hlsInstance) {
        hlsInstance.destroy();
        hlsInstance = null;
    }

    if (!service.streams || !service.streams.length) {
        tvPlayer.pause();
        radioPlayer.pause();
        epgList.innerHTML = "<li>No stream configured</li>";
        return;
    }

    service.type === "tv"
        ? playTV(service)
        : playRadio(service.streams[0]);

    renderEPG(service.epg || []);
}

/*********************************
 * PLAY TV WITH ABR + FALLBACK
 *********************************/
function playTV(service) {
    radioPlayer.pause();
    radioPlayer.style.display = "none";
    tvPlayer.style.display = "block";

    const speed = estimateSpeedMbps();

    // start lowest quality first
    currentStreamIndex = speed < 2 ? 0 : Math.min(1, service.streams.length - 1);

    const startStream = () => {
        if (currentStreamIndex >= service.streams.length) return;

        const url = service.streams[currentStreamIndex];

        if (hlsInstance) hlsInstance.destroy();

        hlsInstance = new Hls({
            lowLatencyMode: true,
            startLevel: 0, // force lowest quality first
            maxBufferLength: 20,
            maxMaxBufferLength: 60,
            capLevelToPlayerSize: true,
            enableWorker: true
        });

        hlsInstance.loadSource(url);
        hlsInstance.attachMedia(tvPlayer);

        hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => tvPlayer.play());

        hlsInstance.on(Hls.Events.ERROR, (_, data) => {
            if (data.fatal) {
                currentStreamIndex++;
                startStream(); // fallback to next mirror
            }
        });
    };

    startStream();
}

/*********************************
 * PLAY RADIO
 *********************************/
function playRadio(url) {
    if (hlsInstance) hlsInstance.destroy();

    tvPlayer.pause();
    tvPlayer.style.display = "none";

    radioPlayer.style.display = "block";
    radioPlayer.src = url;
    radioPlayer.play();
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

    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();

    epg.forEach(p => {
        const li = document.createElement("li");
        const [sh, sm] = p.start.split(":").map(Number);
        const [eh, em] = p.end.split(":").map(Number);

        const start = sh * 60 + sm;
        const end = eh * 60 + em;

        if (nowMin >= start && nowMin < end) li.classList.add("current");

        li.innerHTML = `<span>${p.start} - ${p.end}</span><strong>${p.title}</strong>`;
        epgList.appendChild(li);
    });
}

/*********************************
 * LIVE ADMIN SYNC
 *********************************/
window.addEventListener("storage", () => {
    services = loadServices();
    buildChannelButtons();
    playService(currentServiceKey);
});

/*********************************
 * INIT
 *********************************/
buildChannelButtons();
playService(currentServiceKey);

setInterval(() => {
    renderEPG(services[currentServiceKey]?.epg || []);
}, 60000);
