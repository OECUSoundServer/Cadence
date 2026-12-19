/** @file controls.js @brief お品書きのセット画像切替・並べ替え操作。 */
  export function initSlider(root) {
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "true";

    const slides = Array.from(root.querySelectorAll(".set-slide"));
    if (slides.length <= 1) {
      const prevBtn = root.querySelector(".prev");
      const nextBtn = root.querySelector(".next");
      if (prevBtn) prevBtn.style.display = "none";
      if (nextBtn) nextBtn.style.display = "none";
      return;
    }

    let current = slides.findIndex((el) => el.classList.contains("is-active"));
    if (current < 0) current = 0;

    function render() {
      slides.forEach((slide, index) => {
        slide.classList.toggle("is-active", index === current);
      });
    }

    const prevBtn = root.querySelector(".prev");
    const nextBtn = root.querySelector(".next");

    prevBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      current = (current - 1 + slides.length) % slides.length;
      render();
    });

    nextBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      current = (current + 1) % slides.length;
      render();
    });

    render();
  }


/** @brief 現在のカードをソートする。ノードを再生成しないためスライダー状態を維持。 */
export function sortCards(targetList, key, ascending) {
    const items=Array.from(targetList.querySelectorAll(".target"));
    const value=item=>{
        const raw=item.dataset[key];
        if(!raw)return null;
        const number=key==="price"?Number(raw):Date.parse(raw);
        return Number.isFinite(number)?number:null;
    };
    items.sort((a,b)=>{
        const x=value(a),y=value(b);
        if(x===null||y===null)return x===y?0:x===null?1:-1;
        return (x-y)*(ascending?1:-1);
    });
    for(const item of items)targetList.appendChild(item);
}

/** @brief 従来の4段階切替を維持し、データ取得後に登録する。 */
export function initSort(button,targetList) {
    if(!button||!targetList||button.dataset.ready)return;
    button.dataset.ready="true";
    let count=0;
    button.addEventListener("click",()=>{
        const options=[["date",true,"日付：昇順"],["date",false,"日付：降順"],
            ["price",true,"頒布価格：昇順"],["price",false,"頒布価格：降順"]];
        const [key,ascending,label]=options[count%options.length];
        sortCards(targetList,key,ascending);
        button.title=label;
        button.setAttribute("aria-label","並び替え（現在："+label+"）");
        count++;
    });
}
