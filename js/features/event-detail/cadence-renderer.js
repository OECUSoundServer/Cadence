/** @file cadence-renderer.js @brief 既存のWebお品書きカードを描画する。 */
import { escapeHtml } from "../../core/text.js";
import { numericPrice, calcSetDiscount, safeLink } from "./model.js";
import { initSlider } from "./controls.js";

  function categoryLabel(c) {
    const map = {
      cd: "CD",
      card: "ポストカード",
      sticker: "ステッカー",
      keyring: "キーホルダー",
      booth: "BOOTH",
      bandcamp: "Bandcamp",
      free: "無料",
      other: "Other",
      set: "セット",
    };
    return map[c] ?? c.toUpperCase();
  }

  function linkPreset(labelRaw) {
    const label = String(labelRaw || "").toLowerCase();

    if (label === "booth") {
      return { className: "button-red", text: "booth", style: "color:#fff;" };
    }
    if (label === "unity" || label === "unityroom") {
      return { className: "button-green2", text: "Unity", style: "color:#fff;" };
    }
    if (label === "bandcamp") {
      return { className: "button-blue", text: "Bandcamp", style: "color:#fff;" };
    }

    return { className: "button-dark", text: labelRaw, style: "color:#fff;" };
  }

  function buildLinkButtons(item) {
    const links = Array.isArray(item.links) ? item.links : [];
    if (!links.length) return "";

    return links
      .filter((x) => x && x.url)
      .map((x) => {
        const preset = linkPreset(x.label);
        const text = escapeHtml(preset.text ?? x.label ?? "link");
        const url = escapeHtml(safeLink(x.url));

        return `
          <a href="${url}"
             class="button button-3d button-mini button-rounded ${preset.className}"
             style="${preset.style}">
             ${text}
          </a>
        `;
      })
      .join("");
  }

  function buildSetLinks(item, allItems) {
    const ids = Array.isArray(item.setItems) ? item.setItems : [];
    if (!ids.length) return "";

    return ids
      .map((id) => {
        const ref = allItems[id];
        if (!ref) return `<span>${escapeHtml(id)}</span>`;

        const name = escapeHtml(ref.name ?? id);
        const url = escapeHtml(safeLink(ref.detail ?? "#"));
        return `<a href="${url}">${name}</a>`;
      })
      .join(" / ");
  }

  // セット画像を左右ボタンで切り替えるHTMLを作る
  function buildSetImageSlider(item, allItems, sliderId) {
    const ids = Array.isArray(item.setItems) ? item.setItems : [];
    if (!ids.length) return "";

    const slides = ids
      .filter(id => allItems[id]?.thumb)
      .map((id, index) => {

        const ref = allItems[id];
        if (!ref || !ref.thumb) return "";

        const thumb = escapeHtml(safeLink(ref.thumb));
        const detail = escapeHtml(safeLink(ref.detail ?? "#"));
        const name = escapeHtml(ref.name ?? id);

        return `
          <a href="${detail}" class="set-slide ${index === 0 ? "is-active" : ""}">
            <div class="set-slide-square">
              <img src="${thumb}" alt="${name}">
            </div>
          </a>
        `;
      })
      .filter(Boolean)
      .join("");

    if (!slides) return "";

    return `
      <div class="set-slider" id="${sliderId}">
        <button type="button" class="set-slider-btn prev" aria-label="前の作品">‹</button>

        <div class="set-slider-viewport">
          ${slides}
        </div>

        <button type="button" class="set-slider-btn next" aria-label="次の作品">›</button>
      </div>
    `;
  }

  export function buildItem(item, eventDateISO, allItems, itemIndex) {
    const cats = new Set(item.categories || []);
    if (item.isNew) cats.add("new");

    const priceNow = numericPrice(item.price);
    const priceOld = numericPrice(item.priceOld);

    const showOldPrice = priceOld !== null && priceNow !== null && priceOld !== priceNow;

    const discountInfo = calcSetDiscount(item, allItems);
    const releaseText = item.releaseText ?? "";
    const setLinksHtml = buildSetLinks(item, allItems);
    const sliderId = `set-slider-${itemIndex}-${String(item.id ?? "item").replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const setSliderHtml = buildSetImageSlider(item, allItems, sliderId);

    const li = document.createElement("li");
    li.className = "target";
    li.dataset.category = Array.from(cats).join(" ");
    li.dataset.price = priceNow === null ? "" : String(priceNow);
    li.dataset.date = eventDateISO;

    const imageHtml = setSliderHtml || (
      item.squareImage
        ? `
          <div class="square-image">
            <a href="${escapeHtml(safeLink(item.detail))}">
              <img src="${escapeHtml(safeLink(item.thumb))}" alt="">
            </a>
          </div>
        `
        : `
          <a href="${escapeHtml(safeLink(item.detail))}">
            <img src="${escapeHtml(safeLink(item.thumb))}" alt="">
          </a>
        `
    );

    const buttonsHtml = buildLinkButtons(item);

    li.innerHTML = `
      <figure>
        <div class="portfolio-overlay">
          ${imageHtml}
          <div class="hover-mask">
            <p>
              <div class="circle">
                <h2><a href="${escapeHtml(safeLink(item.thumb ?? "#"))}"><i class="fa fa-plus"></i></a></h2>
              </div>
              <div class="circle">
                <h2><a href="${escapeHtml(safeLink(item.detail ?? "#"))}"><i class="fa fa-bars"></i></a></h2>
              </div>
            </p>
          </div>
        </div>

        ${buttonsHtml}

        <h2 class="target-title">
          <a href="${escapeHtml(safeLink(item.detail ?? "#"))}">${escapeHtml(item.name ?? "")}</a>
        </h2>

        <ol class="target-categories">
          ${item.isNew ? `<li><strong class="label label-danger">New</strong></li>` : ""}
          ${Array.from(cats)
            .filter((c) => c !== "new")
            .map((c) => `<li><strong class="label label-danger">${escapeHtml(categoryLabel(c))}</strong></li>`)
            .join("")}
          <time datetime="${escapeHtml(eventDateISO)}"></time>
        </ol>

        <figcaption style="font-size:1.5rem;">${priceNow ?? ""}円</figcaption>
        ${showOldPrice ? `<figcaption><s>${priceOld}円</s></figcaption>` : ""}
        ${item.caption ? `<figcaption>${escapeHtml(item.caption)}</figcaption>` : ""}
        ${releaseText ? `<figcaption>${escapeHtml(releaseText)}</figcaption>` : ""}
        ${item.memo ? `<figcaption style="color:#e74c3c;font-weight:bold;">${escapeHtml(item.memo)}</figcaption>` : ""}
        ${setLinksHtml ? `
          <figcaption>
            <span style="font-weight:bold;">${escapeHtml(item.setLabel ?? "セット内容")}：</span>
            ${setLinksHtml}
          </figcaption>
        ` : ""}
        ${discountInfo ? `
          <figcaption style="color:#27ae60;font-weight:bold;">
            ${discountInfo.discount}円お得（${discountInfo.rate}%OFF）
          </figcaption>
        ` : ""}
      </figure>
    `;

    const sliderRoot = li.querySelector(".set-slider");
    initSlider(sliderRoot);

    return li;
  }

