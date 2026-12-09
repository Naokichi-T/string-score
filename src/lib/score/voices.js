// ==========================================================
// voices.js
// 声部2（同じ五線に重ねる2つ目の声部）を、今までの「1パート＝音の並び1本」の処理で扱えるようにする部品（ステップ29）
//
// 【考え方】
//   声部2の音の並びは、小節の notes2 に持つ（声部1は今までどおり notes）
//   今までの編集の関数は、どれも「パート・小節・音の番号」で notes を直す作りになっている。
//   そこで、声部2を編集するときは、次の手順で今までの関数をそのまま使う
//     1. 選んでいるパートの notes と notes2 を入れ替えた楽譜を作る（swapVoice）
//     2. 今までの関数で編集する（声部2が notes に入っているので、ふつうのパートと同じ）
//     3. もう一度入れ替えて、もとの形に戻す（restoreVoice）
//   voiceAware は、この3つの手順を関数にかぶせるだけの部品
//
//   再生は、声部2を「同じ楽器の、見えない追加パート」にして、今までの計算にそのまま流す（expandVoices）
//
// 【選択中の場所（selection）・範囲（range）の voice】
//   voice: 2 のときだけ声部2。書いていない・1 のときは声部1
// ==========================================================

import { hasVoice2, scoreHasVoice2, partHasVoice2, emptyVoice2Notes } from "./model.js";

// ----------------------------------------------------------
// 関数：swapVoice
// 指定したパートの、すべての小節の notes と notes2 を入れ替えた楽譜を作る（もとの楽譜は変えない）
//   声部2がない小節は、その小節の長さの休符で埋めた notes2 があることにして入れ替える
//   score     … 楽譜データ
//   partIndex … パートの番号
// 戻り値：入れ替えた楽譜データ
// ----------------------------------------------------------
export function swapVoice(score, partIndex) {
  return {
    ...score,
    parts: score.parts.map((part, p) => {
      if (p !== partIndex) return part;
      return {
        ...part,
        measures: part.measures.map((measure, i) => ({
          ...measure,
          notes: measure.notes2 ?? emptyVoice2Notes(score, i),
          notes2: measure.notes,
        })),
      };
    }),
  };
}

// ----------------------------------------------------------
// 関数：restoreVoice
// swapVoice で入れ替えて編集した楽譜を、もとの形（notes が声部1、notes2 が声部2）に戻す
//   original  … 入れ替える前の楽譜（声部2がもともとあった小節を調べるのに使う）
//   edited    … 入れ替えた楽譜を編集したあとの楽譜
//   partIndex … パートの番号
// ・もともと声部2がなかった小節で、中身が休符の埋め草のままなら、声部2は作らない
// ・編集で足された小節（もとの楽譜にない小節）は、notes がそのまま声部1の休符になる（声部2はなし）
// 戻り値：もとの形に戻した楽譜データ
// ----------------------------------------------------------
export function restoreVoice(original, edited, partIndex) {
  return {
    ...edited,
    parts: edited.parts.map((part, p) => {
      if (p !== partIndex) return part;
      return {
        ...part,
        measures: part.measures.map((measure, i) => {
          // 編集で足された小節（swapVoice を通っていないので notes2 がない）：そのまま
          if (measure.notes2 === undefined) return measure;
          const restored = { ...measure, notes: measure.notes2, notes2: measure.notes };
          // もともと声部2がなくて、休符の埋め草のままなら、声部2は作らない
          const originalMeasure = original.parts[partIndex].measures[i];
          if (originalMeasure && !hasVoice2(originalMeasure)) {
            const filler = JSON.stringify(emptyVoice2Notes(original, i));
            if (JSON.stringify(restored.notes2) === filler) delete restored.notes2;
          }
          return restored;
        }),
      };
    }),
  };
}

// ----------------------------------------------------------
// 関数：isVoice2Target
// selection か range が、声部2を指しているか
// ----------------------------------------------------------
export function isVoice2Target(target) {
  return !!target && typeof target === "object" && target.voice === 2 && Number.isInteger(target.part);
}

// ----------------------------------------------------------
// 関数：tagVoice2
// 関数の戻り値の中の「選択中の場所」に、voice: 2 を付け直す
// （入れ替えた楽譜で編集した関数は、voice のない場所を返すため）
// ----------------------------------------------------------
function tagVoice2(place) {
  if (place && typeof place === "object" && Number.isInteger(place.part) && Number.isInteger(place.measure) && Number.isInteger(place.note)) {
    return { ...place, voice: 2 };
  }
  return place;
}

// ----------------------------------------------------------
// 関数：voiceAware
// 「楽譜データ・選択中の場所（か範囲）」を受け取る編集の関数に、声部2への対応をかぶせる
//   fn … もとの関数（第1引数が楽譜、第2引数が selection か range）
// 戻り値：同じ使い方の新しい関数
//   ・第2引数が声部1（voice なし）なら、もとの関数をそのまま呼ぶ
//   ・声部2なら、入れ替えて呼んで、戻り値の楽譜をもとの形に戻す
//   ・戻り値が楽譜（parts がある）・{ score, selection, ... }・選択中の場所のどれかなら、声部2の形に直す
//   ・何も変わらなかったとき（入れ替えた楽譜をそのまま返したとき）は、もとの楽譜をそのまま返す
//     （画面の「変わっていなければ履歴に残さない」の判定を保つため）
// ----------------------------------------------------------
export function voiceAware(fn) {
  return function (score, ...args) {
    // 第2引数以降（選択中の場所・範囲）のどれかが声部2を指していれば、声部2の編集
    const target = args.find((arg) => isVoice2Target(arg));
    if (!target) return fn(score, ...args);
    const partIndex = target.part;
    const swapped = swapVoice(score, partIndex);
    // 声部の印（voice）を取りのぞいた場所に直して渡す（入れ替えたあとは、声部2も notes にあるため）
    const innerArgs = args.map((arg) => {
      if (!isVoice2Target(arg)) return arg;
      const inner = { ...arg };
      delete inner.voice;
      return inner;
    });
    const result = fn(swapped, ...innerArgs);
    return convertResult(score, swapped, result, partIndex);
  };
}

// ----------------------------------------------------------
// 関数：convertResult（voiceAware の中で使う）
// 入れ替えた楽譜で編集した関数の戻り値を、声部2の形に直す
// ----------------------------------------------------------
function convertResult(original, swapped, result, partIndex) {
  if (result === null || result === undefined || typeof result !== "object") return result;
  if (result === swapped) return original; // 何も変わらなかった
  if (Array.isArray(result.parts)) return restoreVoice(original, result, partIndex); // 楽譜そのもの
  const converted = { ...result };
  if (converted.score && Array.isArray(converted.score.parts)) {
    converted.score = converted.score === swapped ? original : restoreVoice(original, converted.score, partIndex);
  }
  if (converted.selection) converted.selection = tagVoice2(converted.selection);
  if (converted.start && converted.end && Number.isInteger(converted.part)) {
    converted.voice = 2; // 範囲
  } else if (!converted.score && !converted.selection) {
    return tagVoice2(converted); // 選択中の場所そのもの
  }
  return converted;
}

// ----------------------------------------------------------
// 関数：wrapModule
// 関数を並べたモジュール（import * as で取った中身）の、名前を指定した関数に voiceAware をかぶせて返す
//   moduleObject … import * as edit from "./edit.js" で取ったもの
//   names        … 声部2に対応させる関数の名前の配列
// 戻り値：{ 関数名: 関数, ... }（names に入っていない関数は、そのまま入れる）
// ----------------------------------------------------------
export function wrapModule(moduleObject, names) {
  const wrapped = {};
  Object.keys(moduleObject).forEach((key) => {
    wrapped[key] = names.includes(key) ? voiceAware(moduleObject[key]) : moduleObject[key];
  });
  return wrapped;
}

// ----------------------------------------------------------
// 関数：expandVoices
// 再生の計算のために、声部2を「同じ楽器の、見えない追加パート」として並べた楽譜を作る
//   声部2のあるパートの、すぐ後ろに追加する（音量・ミュート・ソロは同じパートの名札（id）で決まる）
//   声部2のない小節は、その小節の長さの休符で埋める
//   声部2が1つもなければ、楽譜をそのまま返す
// 戻り値：{ score: 追加パートを並べた楽譜, map: 並べたパートごとの { part: もとのパート番号, voice: 1 か 2 } }
// ----------------------------------------------------------
export function expandVoices(score) {
  if (!scoreHasVoice2(score)) {
    return { score: score, map: score.parts.map((_, p) => ({ part: p, voice: 1 })) };
  }
  const parts = [];
  const map = [];
  score.parts.forEach((part, p) => {
    parts.push(part);
    map.push({ part: p, voice: 1 });
    if (partHasVoice2(part)) {
      parts.push({
        ...part,
        measures: part.measures.map((measure, i) => ({ ...measure, notes: measure.notes2 ?? emptyVoice2Notes(score, i) })),
      });
      map.push({ part: p, voice: 2 });
    }
  });
  return { score: { ...score, parts: parts }, map: map };
}

// ----------------------------------------------------------
// 関数：swapAllVoices（bothVoices の中で使う）
// すべてのパートの、すべての小節の notes と notes2 を入れ替えた楽譜を作る
//   声部2がもともとあった小節には v2: true の印を付ける（編集のあとで、声部2だった小節を見分けるため）
// ----------------------------------------------------------
function swapAllVoices(score) {
  return {
    ...score,
    parts: score.parts.map((part) => ({
      ...part,
      measures: part.measures.map((measure, i) => ({
        ...measure,
        notes: measure.notes2 ?? emptyVoice2Notes(score, i),
        notes2: measure.notes,
        v2: hasVoice2(measure),
      })),
    })),
  };
}

// ----------------------------------------------------------
// 関数：scoreOfResult（bothVoices の中で使う）
// 関数の戻り値から、楽譜データを取り出す（戻り値が楽譜そのものか、{ score, ... } のどちらか）
// ----------------------------------------------------------
function scoreOfResult(result) {
  if (result && Array.isArray(result.parts)) return result;
  return result?.score ?? null;
}

// ----------------------------------------------------------
// 関数：bothVoices
// 「小節の追加・削除・長さ・拍子」のように、全パートの音の長さを変える関数に、声部2への対応をかぶせる（ステップ29）
//   fn … もとの関数（第1引数が楽譜。戻り値は楽譜か { score, error, ... }）
// 戻り値：同じ使い方の新しい関数
//   声部2がある楽譜では、次の2回を行って、結果を合わせる
//     1回目：ふつうに呼ぶ（声部1と、小節の情報が変わる）
//     2回目：声部2を notes に入れ替えた楽譜に、同じ引数で呼ぶ（声部2の音の長さが、声部1と同じように変わる）
//   どちらかが error を返したら、楽譜は変えずにその error を返す
// ----------------------------------------------------------
export function bothVoices(fn) {
  return function (score, ...args) {
    if (!scoreHasVoice2(score)) return fn(score, ...args);
    const first = fn(score, ...args);
    const firstScore = scoreOfResult(first);
    if (!firstScore || firstScore === score) return first; // 変わらなかった・失敗した
    if (first && first.error) return first;

    const second = fn(swapAllVoices(score), ...args);
    const secondScore = scoreOfResult(second);
    if (second && second.error) return { ...second, score: score }; // 声部2のほうで失敗：何も変えない
    if (!secondScore) return first;

    // 声部2だった小節の notes（入れ替えたあとの中身）を、1回目の結果の notes2 に入れる
    const merged = {
      ...firstScore,
      parts: firstScore.parts.map((part, p) => ({
        ...part,
        measures: part.measures.map((measure, i) => {
          const next = { ...measure };
          delete next.notes2;
          const other = secondScore.parts[p]?.measures[i];
          if (other && other.v2) next.notes2 = other.notes;
          return next;
        }),
      })),
    };
    return first && Array.isArray(first.parts) ? merged : { ...first, score: merged };
  };
}

// ----------------------------------------------------------
// 関数：guardNoVoice2
// 声部2に対応していない（まだ対応できない）、小節をまたいで音を動かす関数に、断り書きをかぶせる（ステップ29）
//   fn      … もとの関数（reflowTime(score, from, to, time) の形。戻り値は { score, added, error }）
//   message … 断るときの文
// from 小節目から to 小節目までのどこかに声部2があれば、楽譜は変えずに { score, added: 0, error: message } を返す
// ----------------------------------------------------------
export function guardNoVoice2(fn, message) {
  return function (score, from, to, ...rest) {
    for (let i = from; i <= to; i++) {
      if (score.parts.some((part) => hasVoice2(part.measures[i]))) {
        return { score: score, added: 0, error: message };
      }
    }
    return fn(score, from, to, ...rest);
  };
}
