/** @file nyarphy-renderer.js @brief 既存のにゃーふぃーイベント詳細・日英表示を描画する。 */
import { resolveWorkURL } from "./model.js";
const $=id=>document.getElementById(id);

const lang = () =>
    document.documentElement.lang === "en" ? "en" : "ja";

const t = (ja, en) => lang() === "en" ? en : ja;

function addText(parent, tag, value, className = "") {
    const element = document.createElement(tag);
    element.textContent = value;
    if (className) element.className = className;
    parent.append(element);
    return element;
}

function showSection(id, visible) {
    $(id).hidden = !visible;
}

export function renderNyarphyDetail(data,root) {
    if (data.status !== "ok") return;
    const {event,detail,products}=data;

    $("event-detail-title").textContent =
        event.eventName || "";

    $("event-detail-description").textContent =
        detail?.description?.[lang()] || "";

    document.title =
        `${event.eventName} | Nyarphy's Law`;

    // 開催情報
    const info = $("event-detail-info");
    info.replaceChildren();

    const fields = [
        [t("開催日", "Date"), event.date || event.startDate],
        [t("開催時間", "Time"), detail?.time],
        [t("会場", "Venue"), event.place],
        [t("サークル配置", "Booth"), event.booth]
    ];

    fields.forEach(([label, value]) => {
        if (!value) return;

        const row = document.createElement("div");
        addText(row, "dt", label);
        addText(row, "dd", value);
        info.append(row);
    });

    const officialURL=resolveWorkURL(detail?.officialUrl,root);
    if (officialURL) {
        const row = document.createElement("div");
        addText(row, "dt", t("公式サイト", "Official Site"));

        const dd = document.createElement("dd");
        const link = document.createElement("a");
        link.href = officialURL;
        link.textContent = t("公式サイトを見る", "Visit Official Site");
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        dd.append(link);
        row.append(dd);
        info.append(row);
    }

    // お品書き画像
    const menu = $("event-detail-menu");
    menu.replaceChildren();

    const menuURL=resolveWorkURL(detail?.menuImage,root);
    showSection("event-menu-section", !!menuURL);

    if (menuURL) {
        const link = document.createElement("a");
        link.href = menuURL;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        const img = document.createElement("img");
        img.src = link.href;
        img.alt = `${event.eventName} お品書き`;
        img.loading = "lazy";

        link.append(img);
        menu.append(link);
    }

    // 頒布作品
    const productList = $("event-detail-products");
    productList.replaceChildren();

    showSection("event-products-section", products.length > 0);

    products.forEach(product => {
        const work=product.work;

        const url=resolveWorkURL(work.url,root);
        const card = document.createElement(url?"a":"div");
        card.className = "event-product-card";
        if(url)card.href=url;

        const img = document.createElement("img");
        const imageURL=resolveWorkURL(work.image,root);
        if(imageURL)img.src=imageURL;
        img.alt = work.title;
        img.loading = "lazy";

        const body = document.createElement("div");

        addText(
            body, "span",
            product.type === "new"
                ? t("新刊・新作", "New")
                : t("既刊・既存作品", "Existing"),
            "event-product-type"
        );

        addText(body, "h3", work.title);

        if (product.price != null && product.price !== "") {
            addText(body, "p", product.price);
        }

        card.append(img, body);
        productList.append(card);
    });

    // 注意事項
    const notices = Array.isArray(detail?.notices?.[lang()])?detail.notices[lang()]:[];
    const noticeList = $("event-detail-notices");
    noticeList.replaceChildren();

    showSection("event-notices-section", notices.length > 0);

    notices.forEach(note => {
        addText(noticeList, "li", note);
    });
}

