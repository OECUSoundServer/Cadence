/**
 * @file member.js
 * @brief メンバー情報の取得・並べ替え・カード表示を管理する。
 * @details 共通基盤からHTTP、DOM初期化、テキスト処理を利用する。
 */
import { fetchJson } from "./core/http.js";
import { onDomReady } from "./core/dom.js";
import { escapeHtml } from "./core/text.js";

/** @type {string} ページを基準としたメンバー情報JSONのパス。 */
const MEMBERS_JSON = "../data/members.json";

/** @type {Object<string, {icon: string, label: string}>} SNS名と表示アイコンの対応。 */
const SOCIAL_MAP = {
  twitter: { icon: "fab fa-x-twitter", label: "X" },
  pixiv: { icon: "fas fa-palette", label: "pixiv" },
  youtube: { icon: "fab fa-youtube", label: "YouTube" },
  soundcloud: { icon: "fab fa-soundcloud", label: "SoundCloud" },
  booth: { icon: "fas fa-store", label: "BOOTH" },
  website: { icon: "fas fa-link", label: "Website" },
  discord: { icon: "fab fa-discord", label: "Discord" },
  instagram: { icon: "fa-brands fa-instagram", label: "Instagram"},
  threads: { icon: "fa-brands fa-threads", label: "threads"},
  twitch: { icon: "fa-brands fa-twitch", label: "Twitch"},
};

/**
 * @brief SNSリンクのHTMLを生成する。
 * @param {Object<string, string>} [sns={}] SNSの種類とURL
 * @returns {string} 共有リンクのHTML
 */
function socialLinks(sns = {}) {
  const items = Object.entries(sns)
    .filter(([, url]) => !!url)
    .map(([k, url]) => {
      const m = SOCIAL_MAP[k] || { icon: "fas fa-link", label: k };
      return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">
                <i class="${m.icon}" aria-hidden="true"></i><span>${
        escapeHtml(m.label)
      }</span>
              </a>`;
    });
  return items.length
    ? `<div class="member-links">${items.join("")}</div>`
    : "";
}

/**
 * @brief メンバー1人分のカードを生成する。
 * @param {Object} m メンバー情報
 * @returns {string} カードHTML
 */
export function toMemberCard(m) {
  const roleClass =
    m.role_key === "lead"
      ? "role-lead"
      : m.role_key === "sub"
      ? "role-sub"
      : m.role_key === "fin"
      ? "role-fin"
      : m.role_key === "subguest"
      ? "role-subguest"
      : m.role_key === "guest"
      ? "role-guest"
      : "";

  const avatar = m.avatar
    ? `<img src="${escapeHtml(m.avatar)}" alt="${escapeHtml(m.name)}のアイコン">`
    : `<i class="fa-regular fa-user" aria-hidden="true"></i>`;

  const tags = (m.tags || [])
    .map((t) => `<span class="member-tag">#${escapeHtml(t)}</span>`)
    .join("");

  return `
  <article class="member-card ${roleClass}">
    <div class="member-top">
      <div class="member-avatar">${avatar}</div>
      <div class="member-head">
        <div class="member-headline">
          <span class="member-name">${escapeHtml(m.name)}</span>
          <span class="member-role"><i class="fa-solid fa-paw"></i>${escapeHtml(
            m.role
          )}</span>
        </div>
        ${m.kana ? `<div class="member-kana">(${escapeHtml(m.kana)})</div>` : ""}
      </div>
    </div>

    ${
      m.bio ? `<p class="member-bio">${m.bio}</p>` : ""
    }   <!-- サイト管理者が編集する既存のbio HTMLを保持 -->
    ${tags ? `<div class="member-tags">${tags}</div>` : ""}
    ${socialLinks(m.social)}
  </article>
`.trim();
}

/**
 * @brief メンバー情報を読み込み、カード一覧を描画する。
 * @returns {Promise<void>}
 */
export async function initMembers() {
  const root = document.getElementById("member-grid");
  const empty = document.querySelector("#members .no-members");
  if (!root) return;

  try {
    const data = await fetchJson(MEMBERS_JSON, { cache: "no-store" });
    if (!Array.isArray(data)) throw new TypeError("members.jsonの形式が不正です。");

    // 並び順：役職優先→表示順→名前
    const roleOrder = { lead: 0, sub: 1, fin: 2, member: 3, subguest: 5, guest: 4 };
    data.sort((a, b) => {
      const ra = roleOrder[a.role_key] ?? 99;
      const rb = roleOrder[b.role_key] ?? 99;
      if (ra !== rb) return ra - rb;
      const oa = a.order ?? 9999,
        ob = b.order ?? 9999;
      if (oa !== ob) return oa - ob;
      return (a.name || "").localeCompare(b.name || "");
    });

    root.innerHTML = data.map(toMemberCard).join("");
    if (empty) empty.style.display = data.length ? "none" : "block";
  } catch (e) {
    console.error(e);
    if (empty) empty.style.display = "block";
  }
}
onDomReady(initMembers);
