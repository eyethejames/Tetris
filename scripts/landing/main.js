const appDialogButton = document.getElementById("app-dialog-button");
const appDialog = document.getElementById("app-dialog");
const closeAppDialogButton = document.getElementById("close-app-dialog");
const appDialogIframe = document.getElementById("app-dialog-iframe");
const landingLeaderboard = document.getElementById("landing-leaderboard");

const HALL_OF_FAME_KEY = "hourglass-tetris-hall-of-fame";

function getEmbeddedAppUrl() {
    return new URL("./app.html", window.location.href).toString();
}

function loadHallOfFame() {
    try {
        const parsed = JSON.parse(localStorage.getItem(HALL_OF_FAME_KEY) || "[]");
        if (!Array.isArray(parsed)) {
            return [];
        }

        return parsed
            .filter((entry) => typeof entry?.name === "string" && Number.isFinite(entry?.score))
            .map((entry) => ({
                name: entry.name.slice(0, 14),
                score: Math.max(0, Math.floor(entry.score)),
            }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 5);
    } catch {
        return [];
    }
}

function renderHallOfFame() {
    if (!landingLeaderboard) {
        return;
    }

    const hallOfFame = loadHallOfFame();
    landingLeaderboard.innerHTML = "";

    if (!hallOfFame.length) {
        const item = document.createElement("li");
        item.className = "leaderboard-empty";
        item.textContent = "No champions yet";
        landingLeaderboard.append(item);
        return;
    }

    hallOfFame.forEach((entry) => {
        const item = document.createElement("li");
        item.innerHTML = `<span>${entry.name}</span><strong>${entry.score}</strong>`;
        landingLeaderboard.append(item);
    });
}

function openAppDialog() {
    if (!appDialog) {
        return;
    }

    if (appDialogIframe && appDialogIframe.src === "about:blank") {
        appDialogIframe.src = getEmbeddedAppUrl();
    }

    appDialog.showModal();
}

function closeAppDialog() {
    if (!appDialog || !appDialog.open) {
        return;
    }

    appDialog.close();
}

appDialogButton?.addEventListener("click", openAppDialog);
closeAppDialogButton?.addEventListener("click", closeAppDialog);

appDialog?.addEventListener("click", (event) => {
    if (event.target === appDialog) {
        closeAppDialog();
    }
});

window.addEventListener("focus", renderHallOfFame);
renderHallOfFame();
