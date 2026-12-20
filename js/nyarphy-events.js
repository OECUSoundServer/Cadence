
/** @file nyarphy-events.js @brief にゃーふぃーの法則のイベント一覧を描画する。 */
import { onDomReady } from "./core/dom.js";
import { newestFirst, resolveEventURL } from "./features/events/model.js";
import { loadEvents, SITE_ROOT } from "./features/events/repository.js";

export async function initEvents() {

    const container = document.getElementById("nyarphy-events-list");
    if (!container || container.dataset.ready) return;
    container.dataset.ready = "true";

    const source = container.dataset.eventsSource;
    const targetCircle = container.dataset.eventsCircle || "nyarphy";

    let events = [];

    function getLanguage() {
        return document.documentElement.lang === "en" ? "en" : "ja";
    }

    function translate(ja, en) {
        return getLanguage() === "en" ? en : ja;
    }

    function createEventCard(event) {
        const card = document.createElement("article");
        card.className = "nyarphy-event-card";

        const date = event.start;

        // 左側：日付
        const dateArea = document.createElement("div");
        dateArea.className = "nyarphy-event-date";

        if (date) {
            const month = document.createElement("span");
            month.className = "nyarphy-event-month";
            month.textContent = `${date.getMonth() + 1}月`;

            const day = document.createElement("strong");
            day.className = "nyarphy-event-day";
            day.textContent = date.getDate();

            const year = document.createElement("span");
            year.className = "nyarphy-event-year";
            year.textContent = date.getFullYear();

            dateArea.append(month, day, year);
        } else {
            dateArea.textContent = event.dateText;
        }

        // 中央：イベント情報
        const content = document.createElement("div");
        content.className = "nyarphy-event-content";

        const circle = document.createElement("span");
        circle.className = "nyarphy-event-circle";
        circle.textContent = "にゃーふぃーの法則";

        const title = document.createElement("h3");
        title.className = "nyarphy-event-title";
        title.textContent = event.eventName || "";

        content.append(circle, title);

        if (event.place) {
            const place = document.createElement("p");
            place.className = "nyarphy-event-place";
            place.textContent = `⚑ ${event.place}`;
            content.append(place);
        }

        if (event.booth) {
            const booth = document.createElement("p");
            booth.className = "nyarphy-event-booth";
            booth.textContent = `◆ ${event.booth}`;
            content.append(booth);
        }

        if (event.note) {
            const note = document.createElement("p");
            note.className = "nyarphy-event-note";
            note.textContent = event.note;
            content.append(note);
        }

        card.append(dateArea, content);

        // 右上：詳細リンク
        const url = resolveEventURL(event, SITE_ROOT);
        if (url) {
            const link = document.createElement("a");
            link.className = "nyarphy-event-arrow";
            link.href = url;
            link.setAttribute(
                "aria-label",
                `${event.eventName} の詳細を見る`
            );
            link.textContent = "↗";
            card.append(link);
        }

        return card;
    }


    function render() {
        container.replaceChildren();

        if (events.length === 0) {
            const message = document.createElement("p");
            message.className = "event-empty";
            message.textContent = translate(
                "イベント参加情報は準備中です。",
                "Event information is coming soon."
            );
            container.append(message);
            return;
        }

        events.forEach(event => {
            container.append(createEventCard(event));
        });
    }

    async function refreshEvents() {
        try {
            events = newestFirst((await loadEvents(source,{cache:"no-cache"})).filter(event=>event.circle===targetCircle));
            render();
        } catch(error) {
            console.error("Failed to load events:",error);
            container.replaceChildren();
            const message = document.createElement("p");
            message.className = "event-empty";
            message.textContent = translate("イベント情報を読み込めませんでした。","Unable to load event information.");
            container.append(message);
        }
    }

    // 言語切替機能から通知を受け、描画のみ更新する。
    document.addEventListener("nyarphy:languagechange",render);
    await refreshEvents();
}
onDomReady(initEvents);
