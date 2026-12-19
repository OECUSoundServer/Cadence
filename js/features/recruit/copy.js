/** @file copy.js @brief 募集コードのコピー操作。 */
export function bindCodeCopy() {
    document.addEventListener("click", async event => {
        const button = event.target.closest?.(".copy-btn");
        if (!button) return;
        const codeElement = button.closest(".event-code-row")?.querySelector(".eventCode");
        if (!codeElement) return;
        const code = codeElement.textContent.trim();
        try {
            await navigator.clipboard.writeText(code);
            button.textContent = "コピー済み";
            button.disabled = true;
            setTimeout(() => {
                button.textContent = "コピー";
                button.disabled = false;
            },1200);
        } catch {
            alert("コピーに失敗しました。手動でコピーしてください: "+code);
        }
    });
}
