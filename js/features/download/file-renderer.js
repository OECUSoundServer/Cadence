/** @file file-renderer.js @brief 単一ファイル・複数形式の選択とDLリンク。 */
import { getFormatLabel } from "./model.js";
import { safeLink } from "../../core/url.js";

function element(tag,className,text) {
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=text;
    return node;
}

/** @brief URLがない場合はリンクを無効にする。新規タブの従来動作を維持。 */
export function createDownloadButton(file) {
    const button=element("a","download-main-button");
    const url=safeLink(file.url,"");
    if(url) {
        button.href=url;
        button.target="_blank";
        button.rel="noopener noreferrer";
    } else {
        button.href="#";
        button.setAttribute("aria-disabled","true");
        button.classList.add("is-disabled");
        button.addEventListener("click",event=>event.preventDefault());
    }
    const label=element("span","",file.buttonText||`${getFormatLabel(file)}をダウンロード`);
    const icon=element("i","fas fa-download");
    icon.setAttribute("aria-hidden","true");
    button.appendChild(label);
    button.appendChild(icon);
    return button;
}

function renderSingleFile(root,file) {
    const container=element("div","download-single");
    const info=element("div","download-single-info");
    info.appendChild(element("strong","download-format-name",getFormatLabel(file)));
    if(file.size)info.appendChild(element("span","download-file-size",file.size));
    container.appendChild(info);
    container.appendChild(createDownloadButton(file));
    root.appendChild(container);
}

function renderFileSelector(root,files) {
    const form=element("div","download-selector");
    const label=element("label","download-selector-label","ファイル形式");
    label.htmlFor="download-format";
    const select=element("select","download-format-select");
    select.id="download-format";
    files.forEach((file,index)=>{
        const option=element("option","",getFormatLabel(file)+(file.size?` — ${file.size}`:""));
        option.value=String(index);
        select.appendChild(option);
    });
    const area=element("div","download-button-area");
    const update=()=>{
        const file=files[Number(select.value)];
        area.replaceChildren(...(file?[createDownloadButton(file)]:[]));
    };
    select.addEventListener("change",update);
    form.appendChild(label);
    form.appendChild(select);
    form.appendChild(area);
    root.appendChild(form);
    update();
}

/** @brief 形式数に合ったUIを選ぶ。 */
export function renderFiles(files) {
    const root=document.getElementById("download-file-area");
    if(!root)return;
    root.replaceChildren();
    if(files.length===1)renderSingleFile(root,files[0]);
    else if(files.length>1)renderFileSelector(root,files);
}
