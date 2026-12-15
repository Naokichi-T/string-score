// ==========================================================
// followScroll.js
// 再生中の自動スクロールで、「どれだけスクロールするか」を決める計算（ScoreView.svelte が使う）
// （再生している段の次の段も見えるようにした手直し）
//
// 画面（DOM）に触らず、数字だけで決めるので、数値でテストできる。
// 位置はどれも「画面の上端からの高さ（ピクセル）」で渡す
// ==========================================================

// ----------------------------------------------------------
// 関数：playingScrollAmount
// 再生している段と、その次の段が見えるように、何ピクセルスクロールするかを決める
//   lineTop     … 再生している段の上端
//   lineBottom  … 再生している段の下端
//   nextBottom  … 次の段の下端（次の段がない＝最後の段のときは null）
//   viewTop     … 見えている枠の上端
//   viewBottom  … 見えている枠の下端
//   margin      … 段を上に寄せたとき、上に残す余白
// 戻り値：スクロールする量（下へ動かすなら正、上へなら負）。動かさないときは null
//
// 決まり
//   ① 今の段も次の段も全部見えている → 動かさない（null）
//   ② 今の段が見えていない（上か下に出ている） → 今の段の上端を、枠の上に寄せる（今までどおり）
//   ③ 今の段は見えているが、次の段がはみ出している
//        ・今の段＋次の段が枠に入る → 今の段の上端を枠の上に寄せる（次の段まで見える）
//        ・入りきらない（枠が小さい） → 動かさない（今までどおり）
// ----------------------------------------------------------
export function playingScrollAmount(lineTop, lineBottom, nextBottom, viewTop, viewBottom, margin) {
  const currentVisible = lineTop >= viewTop && lineBottom <= viewBottom;
  // 次の段がなければ、今の段の下端までが見えればよい
  const targetBottom = nextBottom ?? lineBottom;

  // ① 今の段も次の段も見えている
  if (currentVisible && targetBottom <= viewBottom) return null;

  // 今の段の上端を、枠の上に寄せるときの量
  const toTop = lineTop - viewTop - margin;

  // ② 今の段が見えていない
  if (!currentVisible) return toTop;

  // ③ 今の段は見えている。今の段の上端から次の段の下端までが、枠（余白を引いた高さ）に入るときだけ動かす
  const fitsBoth = targetBottom - lineTop <= viewBottom - viewTop - margin;
  return fitsBoth ? toTop : null;
}
