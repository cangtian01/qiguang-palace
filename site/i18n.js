const labels = {
    invite:['欢迎来我的主页 cangtian.ai 玩玩','歡迎來我的主頁 cangtian.ai 逛逛','Come explore my homepage at cangtian.ai','私のホームページ cangtian.ai にも遊びに来てください'],
    pageTitle:['绮光宫 · 服装图鉴','綺光宮 · 服裝圖鑑','Venus Atelier · Fashion Gallery','綺光宮 · 衣装図鑑'],
    foyerSearchLabel:['搜索角色、服装或稀有度','搜尋角色、服裝或稀有度','Character, look or rarity','キャラ・衣装・レア度'],
    pauseMotion:['暂停自转','暫停自轉','Pause rotation','自動回転を一時停止'],
    playMotion:['继续自转','繼續自轉','Resume rotation','自動回転を再開'],
    failedArt:['展图未能载入','展圖未能載入','Artwork could not be loaded','展示画像を読み込めませんでした'],
    navigation:['场馆导航','場館導覽','Venue navigation','館内ナビゲーション'],
    orbit:['金星轨道','金星軌道','Venus orbit','金星軌道'],
    palace:['绮光宫','綺光宮','The palace','綺光宮'],
    gallery:['服装展馆','服裝展館','Fashion gallery','衣装展示室'],
    language:['选择语言','選擇語言','Choose language','言語を選ぶ'],
    objectAlt:['金星云层与轨道刻度，可旋转','金星雲層與軌道刻度，可旋轉','Venusian clouds and an orbital dial, interactive model','金星の雲と軌道目盛、回転できる模型'],
    drag:['拖动旋转','拖動旋轉','Drag to rotate','ドラッグで回転'],
    still:['静态预览','靜態預覽','Still preview','静止画プレビュー'],
    resetView:['复位视角','復位視角','Reset view','視点をリセット'],
    keys:['聚焦展品后，使用方向键移动视角，Home 键复位。','聚焦展品後，使用方向鍵移動視角，Home 鍵復位。','Focus the exhibit, then use the arrow keys to turn. Press Home to reset.','展示物にフォーカスし、矢印キーで視点を移動、Home キーでリセットできます。'],
    hero:['金星绮光宫','金星綺光宮','Venus Atelier','金星綺光宮'],
    intro:['从原画到高定，与绮衡一起设计新款。','從原畫到高訂，與綺衡一起設計新款。','Reimagine a look from the collection with Qiheng.','原画から仕立てへ。綺衡と新しい一着を。'],
    browse:['浏览馆藏','瀏覽館藏','Collection','展示を見る'],
    favorites:['我的收藏','我的收藏','Favorites','お気に入り'],
    backHome:['返回绮光宫','返回綺光宮','Atelier','綺光宮に戻る'],
    curated:['服装图鉴','服裝圖鑑','Collection','衣装図鑑'],
    couture:['高定','高訂','Couture','クチュール'],
    faction:['全部阵营','全部陣營','All factions','すべての陣営'],
    variants:['同组款式','同組款式','Related styles','関連衣装'],
    viewsOnly:['此款仅有三视图','此款僅有三視圖','Three views only','この衣装は三面図のみです'],
    loading:['正在加载馆藏…','正在載入館藏…','Loading collection…','衣装を読み込んでいます…'],
    page:['选择页码','選擇頁碼','Choose a page','ページを選ぶ'],
    pagination:['图鉴翻页','圖鑑翻頁','Catalogue pages','ページ移動'],
    prevPage:['← 上一页','← 上一頁','← Prev','← 前へ'],
    nextPage:['下一页 →','下一頁 →','Next →','次へ →'],
    noDemo:['暂无配套组件的绮影款式。','暫無配套組件的綺影款式。','No redesigns with component sheets available.','パーツ図付きの綺影衣装がありません。'],
    brand:['绮光宫','綺光宮','Qiguang','綺光宮'],
    try:['绮衡试用','綺衡試用','Try Qiheng','綺衡を試す'],
    original:['原画橱窗','原畫櫥窗','Originals','原画展示'],
    shadow:['绮影换装','綺影換裝','Redesigns','綺影アレンジ'],
    views:['三视图','三視圖','Three views','三面図'],
    parts:['组件图','組件圖','Components','パーツ図'],
    sort:['排序','排序','Sort','並べ替え'],
    catalog:['图鉴顺序','圖鑑順序','Catalogue order','図鑑順'],
    highest:['我的评分优先','我的評分優先','My ratings first','評価順'],
    rating:['我的评分','我的評分','My rating','私の評価'],
    star:['星','星','stars','星'],
    all:['全部','全部','All','すべて'],
    reset:['重置筛选','重設篩選','Clear filters','絞り込みを解除'],
    noFav:['还没有收藏，点一下展品旁的爱心试试。','尚未收藏，點選展品旁的愛心試試。','Tap a heart to add a favourite.','ハートでお気に入りに追加できます。'],
    none:['没有找到相符的服装。','沒有找到相符的服裝。','No matching looks.','該当する衣装はありません。'],
    loadError:['馆藏载入失败，请检查图录文件。','館藏載入失敗，請檢查圖錄檔案。','Could not load the catalogue.','図鑑を読み込めません。'],
    add:['收藏','收藏','Save','お気に入り'],
    remove:['已收藏','已收藏','Saved','保存済み'],
    zoom:['放大查看','放大檢視','Enlarge','拡大する'],
    close:['关闭','關閉','Close','閉じる'],
    download:['下载图片','下載圖片','Download','ダウンロード'],
    prev:['← 上一套','← 上一套','← Previous','← 前へ'],
    next:['下一套 →','下一套 →','Next →','次へ →'],
    storage:['浏览器无法保存，改动仅在本页有效。','瀏覽器無法儲存，變更只在本頁有效。','Storage unavailable. Changes last until reload.','再読み込み後は保存されません。'],
    demo:['从馆藏中选择一套绮影换装，查看三视图和组件图。预览不会上传图片或调用 AI。','從館藏中選擇一套綺影換裝，檢視三視圖與組件圖。預覽不會上傳圖片或呼叫 AI。','Preview a redesign and its components from the collection. No uploads or AI requests.','サンプルの三面図とパーツ図を閲覧できます。画像の送信や AI 生成は行いません。'],
    choose:['选择示例','選擇範例','Choose a sample','サンプルを選ぶ'],
    upload:['选择有权使用的服装参考图，请先移除人物隐私信息和照片元数据。支持 PNG、JPEG 或 WebP，最大 6 MiB。','選擇有權使用的服裝參考圖，請先移除個人資訊與相片中繼資料。支援 PNG、JPEG 或 WebP，最大 6 MiB。','Choose a garment image you may use. Remove personal details and metadata first. PNG, JPEG or WebP up to 6 MiB.','使用権のある衣装画像から個人情報とメタデータを削除してください。PNG、JPEG、WebP、最大 6 MiB。'],
    consent:['我同意先将原图、再将生成的三视图发送给 OpenAI。两次生成可能计费，关闭窗口不一定能中止计费。','我同意將原圖和產生的三視圖依次傳送至 OpenAI。兩次生成可能計費，關閉視窗未必能中止計費。','I agree to send the original image and then the generated sheet to OpenAI. Both calls may incur charges even if I close this window.','元画像と生成された三面図を順に OpenAI に送信します。画面を閉じても 2 回分の料金が発生する場合があります。'],
    generate:['生成两张设计图','生成兩張設計圖','Generate both sheets','2 枚を生成'],
    waiting:['正在生成三视图和配套组件图，可能需要几分钟。','正在生成三視圖與組件圖，可能需要幾分鐘。','Generating both sheets. This may take several minutes.','生成には数分かかる場合があります。'],
    metadata:['参考图含照片元数据，请先移除后重新选择。','參考圖含照片中繼資料，請先移除再重新選擇。','Remove photo metadata before selecting the image again.','画像のメタデータを削除して選び直してください。'],
    partial:['三视图已保留，组件图未生成。请先下载三视图，重新生成可能再次计费。','三視圖已保留，組件圖未生成。請先下載三視圖，重新生成可能再次計費。','Your three views are ready, but the components failed. Download the result before retrying. New calls may incur charges.','三面図のみ完成しました。再生成は有料になる場合があるため、先に保存してください。'],
    busy:['已有任务在生成，请稍后再试。','已有任務正在生成，請稍後再試。','The studio is busy. Try later.','生成中です。しばらくお待ちください。'],
    error:['生成未完成。请检查本地服务和模型配置，重试前请先确认用量。','生成未完成。請檢查本機服務與模型設定，重試前請先確認用量。','Generation failed. Check your local setup and usage before retrying.','生成に失敗しました。再試行前に設定と利用状況をご確認ください。']
};

const locales = ['zh-Hans','zh-Hant','en','ja'];
const names = ['简体中文','繁體中文','English','日本語'];
let language = 0;
export const t = key => labels[key][language];
const fields = ['zh','hant','en','ja'];
export const title = item => item[fields[language]] || item.zh;
export function initialLocale(saved) {
  const route = new URL(location.href).searchParams.get('lang');
  const choice = locales.indexOf(route);
  return choice === -1 ? saved : choice;
}

export function applyNames(items, table) {
  // Each published reference ID is the first search tag in this collection.
  for (const item of items) {
    for (const [field, row] of [
      [item.name, table.names[item.tags[0]]],
      [item.style, table.styles[item.style.zh]],
      [item.collection, table.factions[item.collection.en]]
    ]) {
      if (!Array.isArray(row)) continue;
      const [hant, ja, en] = row;
      Object.assign(field, {hant, ja});
      if (en) field.en = en;
    }
  }
}

export function translate(index, onChange) {
  language = Number.isInteger(index) && names[index] ? index : 0;
  document.documentElement.lang = locales[language];
  document.title = t('pageTitle');
  document.querySelectorAll('[data-i]').forEach(el => { el.textContent = t(el.dataset.i); });
  document.querySelectorAll('[data-label]').forEach(el => el.setAttribute('aria-label',t(el.dataset.label)));
  document.querySelector('#foyerQuery').placeholder = t('foyerSearchLabel');
  document.querySelector('#journeyLanguageLabel').textContent = names[language];
  const menu = document.querySelector('.journey-language');
  menu.querySelector('.langset').replaceChildren(...names.map((name, i) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.lang = locales[i];
    button.setAttribute('aria-pressed',i === language);
    button.onclick = () => {
      menu.open = false;
      menu.querySelector('summary').focus();
      const url = new URL(location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', locales[i]);
        history.replaceState(history.state, '', url);
      }
      onChange(i);
    };
    return button;
  }));
}
