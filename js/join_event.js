/** @file join_event.js @brief ポータルの開催予定イベントを表示する。 */
import { onDomReady } from "./core/dom.js";
import { CIRCLE_NAMES as circleNames, resolveEventURL, upcomingEvents } from "./features/events/model.js";
import { loadEvents } from "./features/events/repository.js";

export async function initEvents() {
    const container=document.getElementById("event-list");
    if(!container||container.dataset.ready)return;
    container.dataset.ready="true";
    const source=container.dataset.eventSource;
    const rootURL=new URL(container.dataset.eventRoot||"./",document.baseURI);
    const limit=Number(container.dataset.eventLimit||5);
    try {
        const events=upcomingEvents(await loadEvents(source),new Date(),limit);

        container.replaceChildren();

        if (events.length === 0) {
            const empty = document.createElement("p");
            empty.className = "event-empty";
            empty.textContent =
                "現在、参加予定のイベントはありません。";

            container.appendChild(empty);
            return;
        }

        events.forEach(event => {

            const circleKey = Object.hasOwn(circleNames,event.circle) ? event.circle : "cadence";
            const href = resolveEventURL({...event,circle:circleKey}, rootURL);
            const card = document.createElement(href ? "a" : "div");
            card.className = `event-card event-card-${circleKey}`;
            if (href) card.href = href;

            // 日付
            const dateBox = document.createElement("div");
            dateBox.className = "event-date-box";

            const month = document.createElement("span");
            month.className = "event-month";
            month.textContent = String(
                event.start.getMonth() + 1
            ).padStart(2, "0") + "月";

            const day = document.createElement("strong");
            day.className = "event-day";
            day.textContent = event.start.getDate();

            const year = document.createElement("span");
            year.className = "event-year";
            year.textContent = event.start.getFullYear();

            dateBox.append(month, day, year);

            // イベント情報
            const content = document.createElement("div");
            content.className = "event-content";

            const circle = document.createElement("span");
            circle.className = `event-circle ${circleKey}`;
            circle.textContent = circleNames[circleKey];

            const title = document.createElement("h3");
            title.textContent = event.eventName || event.id;

            content.append(circle, title);

            if (event.place) {
                const place = document.createElement("p");
                place.className = "event-place";
                place.textContent = `⌖ ${event.place}`;
                content.appendChild(place);
            }

            if (event.booth) {
                const booth = document.createElement("p");
                booth.className = "event-booth";
                booth.textContent = `🎟 ${event.booth}`;
                content.appendChild(booth);
            }

            const arrow = document.createElement("span");
            arrow.className = "event-card-arrow";
            arrow.textContent = "↗";
            arrow.setAttribute("aria-hidden", "true");

            card.append(dateBox, content);
            if (href) card.append(arrow);
            container.appendChild(card);

        });

    } catch (error) {
        console.error("イベント情報の読み込みに失敗:", error);
        container.textContent =
            "イベント情報を読み込めませんでした。";
    }
}

onDomReady(initEvents);
