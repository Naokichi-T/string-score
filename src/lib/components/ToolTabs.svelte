<script>
  // ==========================================================
  // ToolTabs.svelte
  // 道具のタブ（音符・記号・小節・パート・楽譜の設定）
  // タブを押すと、その下に並ぶボタンが切り替わる
  // （ステップ4-2：「音符」タブに長さ・付点・休符のボタンを追加）
  // （ステップ4-3：臨時記号・高さ・タイ・削除のボタンを追加）
  // （ステップ4-4：上書き・挿入の切り替えを追加）
  // （ステップ4-5：「記号」タブの中身を SymbolTools として追加）
  // （ステップ4-7a：範囲を選んでいるときも ▲ ▼・削除を押せるようにする。説明にキーの名前を追加）
  // （ステップ4-7b：休符のボタンを押せるかどうかを、鍵盤と同じ判定にする）
  // （ステップ5-1：「楽譜の設定」タブの中身を ScoreSettings として追加）
  // （ステップ5-2：「小節」タブの中身を MeasureTools として追加）
  // （ステップ5-6：「パート」タブを追加。中身は PartTools）
  // （ステップ5-7：「音符」タブにコピー・切り取り・貼り付けのボタンを追加）
  // （ステップ10-2：「音符」タブに［3連符］のボタンを追加）
  // （ステップ11-2：「奏法」タブを追加。中身は TechniqueTools）
  // （ステップ12-3：「再生」タブを追加。中身は PlaybackTools）
  // （ステップ14-1：「音符」タブに［重音］のボタンを追加）
  // （ステップ17-1：「楽譜の設定」タブに移調の欄を追加。ontranspose を ScoreSettings へ渡す）
  // （ステップ18-1：タブの名前の列の右端に［▲］を置いて、タブの中身をたたんで五線譜を広く見られるようにした）
  // （ステップ22：「音符」タブの2行目、連桁のボタンのとなりに［符尾↑］［符尾↓］を追加）
  // （ステップ24-1：前打音を選んでいるときも、♯♭♮・▲▼・削除を押せるようにする。付点は押せない）
  // （X枚に収める b：「楽譜の設定」タブに「PDF を何枚に収めるか」の欄を追加。pdfPages・onpdfpages を ScoreSettings へ渡す）
  // ボタンの記号は、五線譜と同じ楽譜用フォント（Bravura）で描く
  // ==========================================================
  import { untrack } from "svelte";
  import { INPUT_DURATIONS } from "#lib/score/model.js"; // 長さのボタンに並べる長さ（32分音符は入らない）（ステップ15-5）
  import SymbolTools from "./SymbolTools.svelte";
  import TechniqueTools from "./TechniqueTools.svelte";
  import ScoreSettings from "./ScoreSettings.svelte";
  import MeasureTools from "./MeasureTools.svelte";
  import BarlineTools from "./BarlineTools.svelte"; // ステップ11-7a
  import PartTools from "./PartTools.svelte";
  import PlaybackTools from "./PlaybackTools.svelte";

  // 親から受け取るもの
  //   duration     … 今の長さ（'quarter' など）
  //   dotted       … 付点が付いているか（true / false）
  //   canUse       … その長さ（＋付点）が使えるかを調べる関数 canUse(duration, dots) → true / false
  //   onduration   … 長さのボタンが押されたときに呼ぶ関数（長さの名前を渡す）
  //   ondot        … 付点のボタンが押されたときに呼ぶ関数
  //   onrest       … 休符のボタンが押されたときに呼ぶ関数
  //   canRest      … 休符のボタンを押せるか（今の長さの休符を、選んでいる場所に入れられるか）
  //   onmeasurerest … ［全休符］が押されたときに呼ぶ関数（ステップ13-3b）
  //   canMeasureRest … ［全休符］を押せるか（音か休符を選んでいるか）（ステップ13-3b）
  //   measureRestActive … 選んでいる小節がもう全休符か（ボタンを青くする）（ステップ13-3b）
  //   noteSelected … 音符（休符ではない）を選んでいるか（false なら臨時記号などのボタンを押せない）
  //   rangeEditable … 選んだ範囲の中に音符があるか（true なら ▲ ▼・削除のボタンを押せる）
  //   onaccidental … 臨時記号のボタンが押されたときに呼ぶ関数（1：♯、-1：♭、0：♮ を渡す）
  //   onstep       … ▲ ▼ が押されたときに呼ぶ関数（1：半音上、-1：半音下 を渡す）
  //   ontie        … タイのボタンが押されたときに呼ぶ関数
  //   ondelete     … 削除のボタンが押されたときに呼ぶ関数
  //   mode         … 入力のしかた（'overwrite'：上書き、'insert'：挿入）
  //   onmode       … 切り替えのボタンが押されたときに呼ぶ関数（'overwrite' か 'insert' を渡す）
  //   selectedNote … 選んでいる音符のデータ（音符を選んでいないときは null。「記号」タブで使う）
  //   onsymbol     … 「記号」タブのボタンが押されたときに呼ぶ関数（記号の種類と名前を渡す）
  //   spanState    … 選んだ範囲に付いているスラー・松葉（「記号」タブで使う）
  //   canSpanRange … 範囲にスラー・松葉を付けられるか（「記号」タブで使う）
  //   canWedgeNote … 選んでいる1つの音符の下だけに松葉を付けられるか（「記号」タブで使う）（ステップ16-1）
  //   onspanner    … スラー・松葉のボタンが押されたときに呼ぶ関数（「記号」タブで使う）
  //   canGlissando … 選んでいる音にグリッサンドを付けられるか（「記号」タブで使う）（ステップ11-5a）
  //   score        … 楽譜データ（「楽譜の設定」タブで、今の値を出すのに使う）
  //   onsettings   … 「楽譜の設定」タブで値が確定したときに呼ぶ関数（項目の名前と値を渡す）
  //   ontranspose  … 「楽譜の設定」タブの［移調する］が押されたときに呼ぶ関数（行き先の調と向きを渡す）（ステップ17-1）
  //   pdfPages     … PDF を何枚に収めるか（指定なしは null）（「楽譜の設定」タブで使う）（X枚に収める b）
  //   onpdfpages   … 「PDF を何枚に収めるか」を選んだときに呼ぶ関数（枚数か null を渡す）（X枚に収める b）
  //   canDeleteMeasure … 小節を消せるか（「小節」タブで使う）
  //   onmeasure    … 「小節」タブのボタンが押されたときに呼ぶ関数（"before"・"after"・"delete" を渡す）
  //   currentTime  … 選んでいる小節の拍子 { beats, beatType }（「小節」タブで使う）
  //   ontime       … 拍子のボタンが押されたときに呼ぶ関数（新しい拍子を渡す。「小節」タブで使う）
  //   （小節の長さの自動判断：pickup・onpickup・shortEnd・onshortend は消した。
  //     アウフタクト・最後の小節の長さも、「小節」タブの「長さ」の欄（currentLength・onlength）で変える）
  //   currentKey   … 選んでいる小節の調（「小節」タブで使う）
  //   currentTempo … 選んでいる小節のテンポ（何も選んでいないときは null。「小節」タブで使う）（ステップ11-6a）
  //   ontempo      … テンポの［変える］が押されたときに呼ぶ関数（数字の文字と速度記号を渡す。「小節」タブで使う）（ステップ11-6a）
  //   onremovetempo … テンポの［元に戻す］が押されたときに呼ぶ関数（「小節」タブで使う）（ステップ11-6a）
  //   currentGradual … 選んでいる小節の rit.・accel.・a tempo（「小節」タブで使う）（ステップ11-6b）
  //   ongradual    … ［rit.］［accel.］が押されたときに呼ぶ関数（「小節」タブで使う）（ステップ11-6b）
  //   onatempo     … ［a tempo］が押されたときに呼ぶ関数（「小節」タブで使う）（ステップ11-6b）
  //   currentLength … 選んでいる小節の長さ { time, kind, count, first }（何も選んでいないときは null。「小節」タブで使う）（途中の短い小節）
  //   onlength     … 「長さ」の欄で選んだときに呼ぶ関数（拍の数 count を渡す。0 なら拍子どおり。「小節」タブで使う）（途中の短い小節）
  //                  （小節の長さの自動判断：kind は渡さなくなった。数えるかどうかはアプリが決める）
  //   onkey        … 調を選んだときに呼ぶ関数（新しい調の数字を渡す。「小節」タブで使う）
  //   currentClef  … 選んでいるパート・小節の音部記号（何も選んでいないときは null。「小節」タブで使う）
  //   onclef       … 音部記号のボタンが押されたときに呼ぶ関数（「小節」タブで使う）
  //   selectedPart … 選んでいるパートの番号（何も選んでいないときは null。「パート」タブで使う）
  //   onaddpart    … パートの追加のボタンが押されたときに呼ぶ関数（「パート」タブで使う）
  //   onmovepart   … パートの ↑ ↓ が押されたときに呼ぶ関数（「パート」タブで使う）
  //   ondeletepart … パートの削除が押されたときに呼ぶ関数（「パート」タブで使う）
  //   canCopy      … コピー・切り取りができるか（音か範囲を選んでいるか）
  //   canPaste     … 貼り付けができるか（コピーした音があって、場所を選んでいるか）
  //   onclipboard  … コピー・切り取り・貼り付けのボタンが押されたときに呼ぶ関数（"copy"・"cut"・"paste" を渡す）
  //   isNew        … 新しく作った楽譜か（true なら「楽譜の設定」タブで始めて、タイトルの入力欄にカーソルを入れる）（ステップ7-3）
  //   canTuplet    … 連符のボタンを押せるか（音か休符を選んでいるか）（ステップ10-2）
  //   ontuplet     … 連符のボタンが押されたときに呼ぶ関数（連符の数字を渡す）（ステップ10-2）
  //   inTuplet     … 選んでいる音が連符の中か（true なら［連符を解除］のボタンを出す）（ステップ10-3）
  //   onremovetuplet … ［連符を解除］が押されたときに呼ぶ関数（ステップ10-3）
  //   mixer        … パートごとの音量の設定（「再生」タブで使う）（ステップ12-3）
  //   onmixer      … 音量の設定が変わったときに呼ぶ関数（「再生」タブで使う）（ステップ12-3）
  //   metronome    … メトロノームの設定（「再生」タブで使う）（ステップ12-4a）
  //   onmetronome  … メトロノームの設定が変わったときに呼ぶ関数（「再生」タブで使う）（ステップ12-4a）
  //   chordStyle   … 重音の鳴らし方 "together"（全部同時）か "stringy"（弦楽器風）（「再生」タブで使う）（重音の鳴らし方を選べるようにした手直し）
  //   onchordstyle … 重音の鳴らし方が変わったときに呼ぶ関数（「再生」タブで使う）
  //   hiddenParts  … 隠すパートの名札（id）の配列（「パート」タブで使う）（ステップ12-6a）
  //   ontoggleview … 表示のチェックが押されたときに呼ぶ関数（「パート」タブで使う）（ステップ12-6a）
  //   beatLines    … 拍の線が入っているか（「パート」タブで使う）（ステップ12-7）
  //   ontogglebeats … ［拍の線］が押されたときに呼ぶ関数（「パート」タブで使う）（ステップ12-7）
  //   repeatOn     … 区間リピートが入っているか（「再生」タブで使う）（ステップ12-5b）
  //   repeatText   … くり返す範囲の文字（例："3〜5小節目"）（「再生」タブで使う）（ステップ12-5b）
  //   onrepeat     … ［区間リピート］が押されたときに呼ぶ関数（「再生」タブで使う）（ステップ12-5b）
  //   rangeMode    … ［範囲］が入っているか（「音符」タブで使う）（ステップ12-8b）
  //   onrangemode  … ［範囲］が押されたときに呼ぶ関数（「音符」タブで使う）（ステップ12-8b）
  //   voice        … いま選んでいる声部（1 か 2）。「音符」タブの［声部1］［声部2］の青い印に使う（ステップ29）
  //   canVoice     … 声部のボタンを押せるか（音符を選んでいるか）（ステップ29）
  //   voice2Here   … 選んでいる小節（範囲なら範囲の小節）に声部2があるか。［声部2を削除］を押せるかに使う（ステップ29）
  //   onvoice      … ［声部1］［声部2］が押されたときに呼ぶ関数（引数は 1 か 2）（ステップ29）
  //   ondeletevoice2 … ［声部2を削除］が押されたときに呼ぶ関数（ステップ29）
  //   currentBarline … 選んでいる所の小節線（何も選んでいないときは null。「小節線」タブで使う）（ステップ11-7a）
  //   onbarline    … 終わりの線のボタンが押されたときに呼ぶ関数（「小節線」タブで使う）（ステップ11-7a）
  //   onrepeatmark … くり返しのボタンが押されたときに呼ぶ関数（"start" か "end" を渡す。「小節線」タブで使う）（ステップ11-7a）
  //   onending     … 1番・2番かっこのボタンが押されたときに呼ぶ関数（1 か 2 を渡す。「小節線」タブで使う）（ステップ11-7b）
  //   onjumpmark   … 𝄋・𝄌・To Coda・Fine のボタンが押されたときに呼ぶ関数（「小節線」タブで使う）（ステップ11-7c）
  //   onjump       … D.C.・D.S. のプルダウンで選んだときに呼ぶ関数（「小節線」タブで使う）（ステップ11-7c）
  //   chordMode    … ［重音］が入っているか（「音符」タブで使う）（ステップ14-1）
  //   onchordmode  … ［重音］が押されたときに呼ぶ関数（「音符」タブで使う）（ステップ14-1）
  //   chordSelected … 選んでいる音符が重音か（ステップ14-1）
  //                   （ステップ14-2：重音でも ♯♭♮ を押せるようにした。説明の文だけ変える）
  //   selectedHead … 重音の中で選んでいる玉の番号（「記号」タブの［ひし形］で使う）（ステップ14-5a）
  //   graceSelected … 前打音を選んでいるか（ステップ24-1）
  //                   true のときは ♯♭♮・▲▼・削除が前打音に効く。「記号」タブは前打音のボタンだけ、「奏法」タブは押せない
  //   canBeam      … ［連桁にする］を押せるか（範囲に、となり合った短い音符があるか）（ステップ19-1）
  //   canUnbeam    … ［連桁を解除］を押せるか（選んでいる音に、連桁でつながっている音符があるか）（ステップ19-1）
  //   onbeam       … ［連桁にする］［連桁を解除］が押されたときに呼ぶ関数（"join" か "break" を渡す）（ステップ19-1）
  //   stemDir      … 選んでいる音（範囲）の、決めた符尾の向き（"up"・"down"・null。そのボタンを青くする）（ステップ22）
  //   canStem      … ［符尾↑］［符尾↓］を押せるか（選んでいる音（範囲）に、符尾のある音符があるか）（ステップ22）
  //   onstem       … ［符尾↑］［符尾↓］が押されたときに呼ぶ関数（"up" か "down" を渡す）（ステップ22）
  //   collapsed    … true ならタブの中身（ボタンの部分）をたたむ。名前の列は残す（ステップ18-1）
  //   ontoggle     … ［▲］［▼］が押されたとき・たたんでいる間にタブの名前が押されたときに呼ぶ関数（ステップ18-1）
  let {
    stemDir = null,
    canStem = false,
    onstem = () => {},
    canBeam = false,
    canUnbeam = false,
    onbeam = () => {},
    collapsed = false,
    ontoggle = () => {},
    selectedHead = 0,
    graceSelected = false,
    chordMode = false,
    onchordmode = () => {},
    chordSelected = false,
    onjumpmark = () => {},
    onjump = () => {},
    onending = () => {},
    currentBarline = null,
    onbarline = () => {},
    onrepeatmark = () => {},
    rangeMode = false,
    onrangemode = () => {},
    voice = 1,
    canVoice = false,
    voice2Here = false,
    onvoice = () => {},
    ondeletevoice2 = () => {},
    hiddenParts = [],
    ontoggleview = () => {},
    beatLines = false,
    ontogglebeats = () => {},
    repeatOn = false,
    repeatText = "",
    onrepeat = () => {},
    mixer = {},
    onmixer = () => {},
    metronome = { on: false, volume: 70, countIn: false, countInBars: 1 },
    onmetronome = () => {},
    chordStyle = "together",
    onchordstyle = () => {},
    canTuplet = false,
    ontuplet = () => {},
    inTuplet = false,
    onremovetuplet = () => {},
    isNew = false,
    score,
    onsettings = () => {},
    ontranspose = () => {},
    pdfPages = null,
    onpdfpages = () => {},
    canDeleteMeasure = false,
    onmeasure = () => {},
    currentTime = { beats: 4, beatType: 4 },
    ontime = () => {},
    currentKey = 0,
    currentTempo = null,
    ontempo = () => {},
    onremovetempo = () => {},
    currentGradual = null,
    ongradual = () => {},
    onatempo = () => {},
    currentLength = null,
    onlength = () => {},
    onkey = () => {},
    currentClef = null,
    onclef = () => {},
    selectedPart = null,
    onaddpart = () => {},
    onmovepart = () => {},
    ondeletepart = () => {},
    canCopy = false,
    canPaste = false,
    onclipboard = () => {},
    selectedNote = null,
    onsymbol = () => {},
    spanState = { slur: false, wedge: null, holds: [] }, // holds：範囲に付いている保持線の指（保持線）
    canSpanRange = false,
    canWedgeNote = false,
    onspanner = () => {},
    canGlissando = false,
    mode = "overwrite",
    onmode = () => {},
    duration,
    dotted,
    canUse = () => true,
    onduration = () => {},
    ondot = () => {},
    onrest = () => {},
    canRest = true,
    onmeasurerest = () => {},
    canMeasureRest = false,
    measureRestActive = false,
    noteSelected = false,
    rangeEditable = false,
    onaccidental = () => {},
    onstep = () => {},
    ontie = () => {},
    ondelete = () => {},
  } = $props();

  // タブの一覧（id はプログラムの中で使う名前、label は画面に出す名前）
  const TABS = [
    { id: "note", label: "音符" },
    { id: "symbol", label: "記号" },
    { id: "technique", label: "奏法" }, // ステップ11-2
    { id: "measure", label: "小節" },
    { id: "barline", label: "小節線" }, // ステップ11-7a
    { id: "part", label: "パート" },
    { id: "playback", label: "再生" }, // ステップ12-3
    { id: "settings", label: "楽譜の設定" },
  ];

  // 長さのボタンに出す記号と名前
  //   icon … 楽譜用フォント（Bravura）の文字。Bravura では音楽記号に決まった番号が付いている
  //   name … マウスを乗せたときに出す名前
  //   flat … 符尾のない平たい記号なら true（下にずらさなくてよいので、位置の調整を変える）
  //   key  … ショートカットのキー（マウスを乗せたときの説明に出す）
  const DURATION_LABELS = {
    whole: { icon: "\uE1D2", name: "全音符", flat: true, key: "7" },
    half: { icon: "\uE1D3", name: "2分音符", key: "6" },
    quarter: { icon: "\uE1D5", name: "4分音符", key: "5" },
    eighth: { icon: "\uE1D7", name: "8分音符", key: "4" },
    "16th": { icon: "\uE1D9", name: "16分音符", key: "3" },
  };

  // 付点・休符のボタンに出す記号（楽譜用フォントの文字）
  const DOT_ICON = "\uE1D5\uE1E7"; // 4分音符＋付点
  const REST_ICON = "\uE4E5"; // 4分休符
  const MEASURE_REST_ICON = "\uE4E3"; // 全休符（ステップ13-3b）

  // 臨時記号のボタン（alter：音の高さをどれだけ変えるか、icon：楽譜用フォントの文字）
  const ACCIDENTALS = [
    { alter: 1, icon: "\uE262", name: "シャープ（♯）" },
    { alter: -1, icon: "\uE260", name: "フラット（♭）" },
    { alter: 0, icon: "\uE261", name: "ナチュラル（♮）" },
  ];

  // 今選んでいるタブ（新しく作った楽譜なら「楽譜の設定」、それ以外は「音符」で始める）
  // untrack：isNew の「最初の値だけ」を使う、という意味（あとで isNew が変わっても、タブは変えない）
  let activeTab = $state(untrack(() => isNew) ? "settings" : "note");

  // 「楽譜の設定」タブを出したときに、タイトルの入力欄にカーソルを入れるか
  // （最初の1回だけ。タブを押したら false にして、あとで「楽譜の設定」に戻ってきても入れない）
  let focusTitle = $state(untrack(() => isNew));

  // ----------------------------------------------------------
  // 関数：handleTabClick
  // タブの名前が押されたとき：そのタブに切り替える（ステップ18-1）
  // たたんでいる間に押されたら、中身も出す（どのタブを押しても、すぐ開けるように）
  //   id … 押されたタブの id（"note" など）
  // ----------------------------------------------------------
  function handleTabClick(id) {
    activeTab = id;
    focusTitle = false;
    // たたんでいたら、親に知らせて出してもらう
    if (collapsed) {
      ontoggle();
    }
  }
</script>

<div class="tool-tabs">
  <!-- タブのボタンの並び -->
  <div class="tab-list">
    {#each TABS as tab (tab.id)}
      <button class="tab" class:active={activeTab === tab.id} onclick={() => handleTabClick(tab.id)}>
        {tab.label}
      </button>
    {/each}

    <!-- タブの中身をたたむ・出すボタン（名前の列の右端）（ステップ18-1） -->
    <!-- 開いているときは［▲］（上へたたむ）、たたんでいるときは［▼］（下へ出す） -->
    <button class="collapse-toggle" onclick={() => ontoggle()} title={collapsed ? "タブの中身を出す" : "タブの中身をたたんで、五線譜を広く見る"}>
      {collapsed ? "▼" : "▲"}
    </button>
  </div>

  <!-- 選んでいるタブの中身 -->
  <!-- たたんでいるときは、消さずに見えなくするだけ（class:collapsed） -->
  <!-- （消してしまうと、入力の途中の文字などが、出し直したときに消えてしまうため）（ステップ18-1） -->
  <div class="tab-content" class:collapsed>
    {#if activeTab === "note"}
      <!-- 1行目：入力（上書き・挿入、長さ、付点、休符、連符、臨時記号、▲▼）（どの画面の幅でも、ここで行を分ける。狭すぎるときだけ、行の中で折り返す）（後で直す候補の手直し） -->
      <div class="tool-row">
        <!-- 入力のしかたの切り替え（上書き・挿入） -->
        <div class="mode-switch">
          <button class:on={mode === "overwrite"} onclick={() => onmode("overwrite")} title="選んでいる所を新しい音に置き換える（I キーで切り替え）"> 上書き </button>
          <button class:on={mode === "insert"} onclick={() => onmode("insert")} title="選んでいる音の前に入れて、後ろの音をずらす（I キーで切り替え）"> 挿入 </button>
        </div>

        <!-- 長さのボタン（今の長さは色が付く。入らない長さは押せない） -->
        <div class="group">
          {#each INPUT_DURATIONS as d (d)}
            <button
              class="tool"
              class:on={duration === d}
              disabled={!canUse(d, dotted ? 1 : 0) && !canUse(d, 0)}
              onclick={() => onduration(d)}
              title="{DURATION_LABELS[d].name}（{DURATION_LABELS[d].key}）"
              aria-label={DURATION_LABELS[d].name}
            >
              <span class="icon" class:flat={DURATION_LABELS[d].flat}>{DURATION_LABELS[d].icon}</span>
            </button>
          {/each}
        </div>

        <!-- 付点 -->
        <div class="group">
          <button class="tool" class:on={dotted} disabled={graceSelected} onclick={() => ondot()} title="付点（.）" aria-label="付点">
            <span class="icon">{DOT_ICON}</span>
          </button>
        </div>

        <!-- 休符 -->
        <div class="group">
          <button class="tool" disabled={!canRest} onclick={() => onrest()} title="休符にする（0）" aria-label="休符にする">
            <span class="icon flat">{REST_ICON}</span>
          </button>
          <!-- 全休符（小節まるごとの休符）（ステップ13-3b） -->
          <button
            class="tool"
            class:on={measureRestActive}
            disabled={!canMeasureRest}
            onclick={() => onmeasurerest()}
            title="全休符：選んでいる小節を、小節まるごとの休符にする（中の音符は消える）。全休符の小節で押すと、拍ごとの休符に戻す。範囲を選んでいるときは、範囲にかかる小節すべて"
            aria-label="全休符"
          >
            <span class="icon measure-rest">{MEASURE_REST_ICON}</span>
          </button>
        </div>

        <!-- 連符（音か休符を選んでいるときだけ押せる）（ステップ10-2） -->
        <!-- 連符の中の音を選んでいるときは、かわりに［連符を解除］を出す（ステップ10-3） -->
        <div class="group">
          {#if inTuplet}
            <button class="tool text clip" onclick={() => onremovetuplet()} title="選んでいる音が入っている連符を、ふつうの音符に戻す（入りきらない音は消える）"> 連符を解除 </button>
          {:else}
            <button class="tool text clip" disabled={!canTuplet} onclick={() => ontuplet(3)} title="選んでいる音の長さで3連符を作る（例：8分音符を選んで押すと、8分音符2つ分に3つ入る）">
              3連符
            </button>
            <!-- ほかの連符（2〜12連符）は、プルダウンから選ぶ（ステップ10-3） -->
            <!-- 選んだらすぐ連符を作り、表示は「その他」に戻す -->
            <select
              class="tool-select"
              disabled={!canTuplet}
              value=""
              onchange={(event) => {
                const actual = Number(event.currentTarget.value);
                event.currentTarget.value = ""; // 「その他」に戻す（同じ数字をもう一度選べるように）
                if (actual) ontuplet(actual);
              }}
              title="ほかの連符を作る（選んでいる音の長さで作る）"
            >
              <option value="">その他</option>
              {#each [2, 4, 5, 6, 7, 8, 9, 10, 11, 12] as n (n)}
                <option value={n}>{n}連符</option>
              {/each}
            </select>
          {/if}
        </div>

        <!-- 臨時記号（音符を選んでいるときだけ押せる。重音のときは、選んでいる玉だけに付く（ステップ14-2）） -->
        <div class="group">
          {#each ACCIDENTALS as acc (acc.alter)}
            <button
              class="tool"
              disabled={!noteSelected && !graceSelected}
              onclick={() => onaccidental(acc.alter)}
              title={chordSelected ? `${acc.name}（重音の中の、選んでいる音だけ。⌥（Alt）＋↑↓ で選ぶ音を変える）` : acc.name}
              aria-label={acc.name}
            >
              <span class="icon accidental">{acc.icon}</span>
            </button>
          {/each}
        </div>

        <!-- 半音上げる・下げる -->
        <div class="group">
          <button class="tool text" disabled={!noteSelected && !graceSelected && !rangeEditable} onclick={() => onstep(1)} title="半音上げる（↑。⌘ / Ctrl＋↑ で1オクターブ）"> ▲ </button>
          <button class="tool text" disabled={!noteSelected && !graceSelected && !rangeEditable} onclick={() => onstep(-1)} title="半音下げる（↓。⌘ / Ctrl＋↓ で1オクターブ）"> ▼ </button>
        </div>
      </div>

      <!-- 2行目：編集（タイ・削除、重音、範囲、コピー・切り取り・貼り付け） -->
      <div class="tool-row">
        <!-- タイ・削除 -->
        <div class="group">
          <button class="tool text wide" disabled={!noteSelected} onclick={() => ontie()} title="次の音とタイでつなぐ（T）"> タイ </button>
          <button
            class="tool text wide"
            disabled={!noteSelected && !graceSelected && !rangeEditable}
            onclick={() => ondelete()}
            title="音符を休符にする（Delete）。範囲を選んでいるときは、範囲の中をぜんぶ休符にする。前打音を選んでいるときは、前打音を消す"
          >
            削除
          </button>
        </div>

        <!-- 連桁（8分音符などをつなぐ横棒）を手でつなぐ・切る（Flat と同じ）（ステップ19-1） -->
        <div class="group">
          <button class="tool text clip" disabled={!canBeam} onclick={() => onbeam("join")} title="選んだ範囲の音符を、1本の連桁でつなぐ（小節ごと。休符・4分音符より長い音符・連符の所では切れる）">
            連桁にする
          </button>
          <button class="tool text clip" disabled={!canUnbeam} onclick={() => onbeam("break")} title="選んでいる音符（範囲）の連桁を外して、旗の付いた1つずつの音符にする"> 連桁を解除 </button>
        </div>

        <!-- 符尾（音符の棒）の向き（ステップ22） -->
        <!-- 今の向きのボタンが青くなる。青いボタンをもう一度押すと、自動の向きに戻る -->
        <!-- 連桁でつながった音符・連符は、まとまり全部が同じ向きになる -->
        <div class="group">
          <button
            class="tool text clip"
            class:on={stemDir === "up"}
            disabled={!canStem}
            onclick={() => onstem("up")}
            title="符尾を上向きにする（連桁でつながった音符・連符は、まとまり全部）。青いときにもう一度押すと、自動の向きに戻る"
          >
            符尾↑
          </button>
          <button
            class="tool text clip"
            class:on={stemDir === "down"}
            disabled={!canStem}
            onclick={() => onstem("down")}
            title="符尾を下向きにする（連桁でつながった音符・連符は、まとまり全部）。青いときにもう一度押すと、自動の向きに戻る"
          >
            符尾↓
          </button>
        </div>

        <!-- 重音（押すたびに入・切。入のとき、鍵盤・音名キーで選んでいる音に音を足す。同じ高さをもう一度押すと外れる）（ステップ14-1） -->
        <div class="group">
          <button
            class="tool text clip"
            class:on={chordMode}
            onclick={() => onchordmode()}
            title="入にすると、鍵盤（音名キー）で、選んでいる音に音を足して重音にする（次の音へは進まない）。同じ高さをもう一度押すと外れる。4音まで"
          >
            重音
          </button>
        </div>

        <!-- 声部（同じ五線に重ねる2つ目の声部）：［声部1］［声部2］で、入力する声部を切り替える（ステップ29）
             声部2がない小節で［声部2］を押すと、その小節に声部2（休符）を作る。声部1の符尾は上向き、声部2の符尾は下向き -->
        <div class="group">
          <button class="tool text clip" class:on={voice === 1 && canVoice} disabled={!canVoice} onclick={() => onvoice(1)} title="声部1を選ぶ（符尾が上向きの声部。今まで入力していた声部）">
            声部1
          </button>
          <button class="tool text clip" class:on={voice === 2} disabled={!canVoice} onclick={() => onvoice(2)} title="声部2を選ぶ（符尾が下向きの声部）。この小節に声部2がなければ、休符の声部2を作る">
            声部2
          </button>
          <button class="tool text clip" disabled={!voice2Here} onclick={() => ondeletevoice2()} title="選んでいる小節（範囲なら範囲の小節）の声部2を消す"> 声部2を削除 </button>
        </div>

        <!-- 範囲（押すたびに入・切。入のとき、次にタップした音までを範囲にする。Shift＋クリックと同じ）（ステップ12-8b） -->
        <div class="group">
          <button class="tool text clip" class:on={rangeMode} onclick={() => onrangemode()} title="入にすると、選んでいる音から、次にタップ（クリック）した音までを範囲にする（Shift＋クリックと同じ）">
            範囲
          </button>
        </div>

        <!-- コピー・切り取り・貼り付け -->
        <div class="group">
          <button class="tool text clip" disabled={!canCopy} onclick={() => onclipboard("copy")} title="選んでいる音（範囲）をコピーする（⌘ / Ctrl＋C）"> コピー </button>
          <button class="tool text clip" disabled={!canCopy} onclick={() => onclipboard("cut")} title="コピーしてから、音符を休符にする（⌘ / Ctrl＋X）"> 切り取り </button>
          <button class="tool text clip" disabled={!canPaste} onclick={() => onclipboard("paste")} title="選んでいる音の頭から、コピーした音を上書きで貼り付ける（⌘ / Ctrl＋V）"> 貼り付け </button>
        </div>
      </div>
    {:else if activeTab === "symbol"}
      <!-- head：［ひし形］のボタンを青くするための、選んでいる玉の番号（ステップ14-5a） -->
      <!-- graceSelected：前打音を選んでいるときは、前打音のボタンだけ押せる（ステップ24-1） -->
      <SymbolTools note={selectedNote} {onsymbol} {spanState} {canSpanRange} {canWedgeNote} {onspanner} {canGlissando} head={selectedHead} {graceSelected} />
    {:else if activeTab === "technique"}
      <!-- 選んでいるパートの楽器を渡す（楽器にない弦の指定のボタンを押せないようにするため）（ステップ11-2） -->
      <!-- 前打音を選んでいるときは、奏法のボタンを押せないようにする（note を渡さない）（ステップ24-1） -->
      <TechniqueTools note={graceSelected ? null : selectedNote} instrument={selectedPart !== null ? score.parts[selectedPart].instrument : null} {onsymbol} />
    {:else if activeTab === "measure"}
      <MeasureTools
        canDelete={canDeleteMeasure}
        {onmeasure}
        {currentTime}
        {ontime}
        {currentKey}
        {onkey}
        {currentClef}
        {onclef}
        {currentTempo}
        {ontempo}
        {onremovetempo}
        {currentGradual}
        {ongradual}
        {onatempo}
        {currentLength}
        {onlength}
      />
    {:else if activeTab === "barline"}
      <BarlineTools current={currentBarline} {onbarline} {onrepeatmark} {onending} {onjumpmark} {onjump} />
    {:else if activeTab === "part"}
      <PartTools parts={score.parts} {selectedPart} {onaddpart} {onmovepart} {ondeletepart} {hiddenParts} {ontoggleview} {beatLines} {ontogglebeats} />
    {:else if activeTab === "playback"}
      <PlaybackTools parts={score.parts} {mixer} {onmixer} {metronome} {onmetronome} {chordStyle} {onchordstyle} {repeatOn} {repeatText} {onrepeat} />
    {:else if activeTab === "settings"}
      <!-- （ステップ20：アウフタクト・最後の小節の長さも渡していた。小節の長さの自動判断：「小節」タブにまとめたので、渡さなくなった） -->
      <!-- （X枚に収める b：PDF を何枚に収めるか（pdfPages・onpdfpages）も渡す） -->
      <ScoreSettings {score} {onsettings} {focusTitle} {ontranspose} {pdfPages} {onpdfpages} />
    {/if}
  </div>
</div>

<style>
  .tool-tabs {
    border-bottom: 1px solid #ddd;
    background: #fff;
  }
  .tab-list {
    display: flex; /* タブを横に並べる */
    gap: 2px;
    padding: 6px 16px 0;
  }
  .tab {
    height: 40px; /* 指で押しやすい高さ（ステップ12-8d） */
    padding: 0 18px;
    white-space: nowrap; /* 「楽譜の設定」を途中で折り返さない */
    border: 1px solid #ddd;
    border-bottom: none;
    border-radius: 6px 6px 0 0; /* 上の角だけ丸くする */
    background: #f3f4f6;
    cursor: pointer;
  }
  .tab.active {
    background: #fff; /* 選んでいるタブは白くして、中身とつながって見えるようにする */
    font-weight: bold;
  }
  /* タブの中身をたたむ・出すボタン（ステップ18-1） */
  .collapse-toggle {
    margin-left: auto; /* 残りの幅を左側に取って、名前の列の右端に寄せる */
    align-self: center; /* タブの下にくっつけず、列の高さのまん中に置く */
    width: 44px; /* 指で押しやすい大きさ（ほかのボタンと同じ） */
    height: 34px;
    padding: 0;
    margin-bottom: 4px; /* 下の線から少し離す */
    font-size: 14px;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
    flex-shrink: 0; /* 画面が狭くても縮めない */
  }
  .tab-content {
    min-height: 44px; /* ボタンが並ぶ高さを先に確保しておく */
    display: flex;
    flex-wrap: wrap; /* 画面が狭くて1行に入りきらないときは、2行目に折り返す（ステップ12-8c） */
    align-items: center;
    gap: 8px 12px; /* 縦の間 8px・横の間 12px（ステップ12-8c：横の間を 16px から少しつめた） */
    padding: 6px 16px;
    border-top: 1px solid #ddd;
  }
  /* 「音符」タブの1つの行（後で直す候補の手直し：どこで行を分けるかを決めた）
     幅いっぱいを取って、1行目と2行目をいつも分ける。画面がとても狭いときだけ、行の中で折り返す */
  .tool-row {
    flex-basis: 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px; /* 縦の間 8px・横の間 12px（タブの中身と同じ） */
  }
  /* たたんでいるときは中身を見えなくする（場所も取らない）（ステップ18-1） */
  .tab-content.collapsed {
    display: none;
  }
  .group {
    display: flex;
    gap: 4px;
    flex-shrink: 0; /* 狭いときもボタンの組を縮めない（縮めずに、組ごと2行目に回す）（ステップ12-8c） */
  }
  .tool {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px; /* 記号だけのボタンなので、幅をそろえる */
    height: 40px;
    padding: 0;
    font-size: 14px;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
  }
  .tool.on {
    background: #2563eb; /* 選んでいるものは青 */
    color: #fff;
    border-color: #2563eb;
  }
  .tool:disabled {
    opacity: 0.35; /* 押せないものはうすく */
    cursor: not-allowed;
  }
  .icon {
    font-family: "Bravura"; /* 楽譜用フォント（VexFlow が読み込んだもの） */
    font-size: 24px;
    line-height: 1;
    /* Bravura の音符は、玉が文字の基準線の上にあって符尾が上に長く伸びる形なので、
		   そのままだとボタンの上にはみ出す。少し下にずらしてまん中に見せる */
    position: relative;
    top: 9px;
    /* 楽譜用フォントの文字は、見た目より上に大きく広がった「透明な箱」を持つので、
		   その箱がタブのボタンに重なって、タブを押したつもりがこのボタンを押したことになっていた。
		   マウスの操作をこの文字では受け取らず、下にあるものに通す */
    pointer-events: none;
  }
  .icon.flat {
    top: -1px; /* 全音符・休符は符尾がないので、ずらす量を小さくする */
  }
  .icon.measure-rest {
    font-size: 32px; /* 全休符は小さな形なので、ほかより大きく出す */
    top: -2px; /* 全休符は線からぶら下がる平たい形なので、まん中に見えるよう少し上げる（ステップ13-3b） */
  }
  .icon.accidental {
    top: 0; /* 臨時記号は文字の基準線の上下にまたがる形なので、ずらさない */
  }
  .tool.text {
    font-size: 15px; /* 文字のボタン（▲ ▼ タイ 削除） */
  }
  .tool.wide {
    width: 52px;
  }
  .tool.clip {
    width: auto; /* コピーなどは文字が長いので、文字に合わせた幅にする */
    padding: 0 10px;
    font-size: 14px;
    white-space: nowrap; /* 文字を途中で折り返さない（ステップ12-8c） */
  }
  .tool-select {
    height: 40px; /* ボタンと同じ高さ（その他の連符のプルダウン）（ステップ10-3） */
    padding: 0 4px;
    font-size: 14px;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
  }
  .tool-select:disabled {
    opacity: 0.35; /* 押せないときはうすく（ボタンと同じ） */
    cursor: not-allowed;
  }
  .mode-switch {
    display: flex; /* 2つのボタンをくっつけて並べる */
    border: 1px solid #ccc;
    border-radius: 4px;
    overflow: hidden; /* 角の丸みからボタンがはみ出さないようにする */
  }
  .mode-switch button {
    height: 40px;
    padding: 0 12px;
    font-size: 14px;
    white-space: nowrap; /* 「上書き」を途中で折り返さない（ステップ12-8c） */
    border: none;
    background: #fff;
    cursor: pointer;
  }
  .mode-switch button + button {
    border-left: 1px solid #ccc; /* 2つのボタンの間の線 */
  }
  .mode-switch button.on {
    background: #f59e0b; /* 今のモードはオレンジ（長さのボタンの青と区別する） */
    color: #fff;
    font-weight: bold;
  }
</style>
