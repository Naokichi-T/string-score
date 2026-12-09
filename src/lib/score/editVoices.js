// ==========================================================
// editVoices.js
// 編集の関数（edit.js・tuplets.js・beams.js・stems.js・clipboard.js・playback.js の一部）を、
// 声部2にも使えるようにかぶせたもの（ステップ29）
//
// 編集ページ（routes/edit/+page.svelte）は、これらの関数を、もとのファイルではなくこのファイルから読み込む
//   ・選んでいる場所（selection）や範囲（range）に voice: 2 が付いていれば、声部2を編集する
//   ・voice がなければ、もとの関数をそのまま呼ぶ（今までと同じ動き）
// くわしい仕組みは voices.js を参照
//
// このファイルは、各ファイルの関数の名前の一覧から作ってある。関数を足したときは、
// 「選択・範囲を受け取る関数」なら、ここにも足す（足さないと声部2では今までどおり声部1が直される）
// ==========================================================

import { voiceAware, bothVoices, guardNoVoice2 } from "./voices.js";
import * as E from "./edit.js";
import * as T from "./tuplets.js";
import * as B from "./beams.js";
import * as S from "./stems.js";
import * as C from "./clipboard.js";
import { reflowTime as reflowTimeOriginal } from "./reflow.js";
import { isPizzAt as isPizzAtOriginal } from "./playback.js";

export const cloneScore = E.cloneScore;
export const canFit = voiceAware(E.canFit);
export const replaceAt = voiceAware(E.replaceAt);
export const replaceWith = voiceAware(E.replaceWith);
export const setDuration = voiceAware(E.setDuration);
export const appendMeasure = bothVoices(E.appendMeasure); // 全パートの音の長さを変える関数（声部2も同じように変える）
export const nextPosition = voiceAware(E.nextPosition);
export const transposeNote = voiceAware(E.transposeNote);
export const setAccidental = voiceAware(E.setAccidental);
export const deleteNote = voiceAware(E.deleteNote);
export const toggleTie = voiceAware(E.toggleTie);
export const canInsert = voiceAware(E.canInsert);
export const canResize = voiceAware(E.canResize);
export const insertAt = voiceAware(E.insertAt);
export const resizeAt = voiceAware(E.resizeAt);
export const canGlissando = voiceAware(E.canGlissando);
export const toggleNoteSymbol = voiceAware(E.toggleNoteSymbol);
export const setGracePitch = voiceAware(E.setGracePitch);
export const toggleGraceChordPitch = voiceAware(E.toggleGraceChordPitch);
export const graceChordPitchForLetter = voiceAware(E.graceChordPitchForLetter);
export const toggleGraceFingering = voiceAware(E.toggleGraceFingering);
export const transposeGrace = voiceAware(E.transposeGrace);
export const setGraceAccidental = voiceAware(E.setGraceAccidental);
export const removeGrace = voiceAware(E.removeGrace);
export const gracePitchForLetter = voiceAware(E.gracePitchForLetter);
export const canSpan = voiceAware(E.canSpan);
export const getSpanState = voiceAware(E.getSpanState);
export const toggleSpanner = voiceAware(E.toggleSpanner);
export const toggleHold = voiceAware(E.toggleHold);
export const canWedgeInside = voiceAware(E.canWedgeInside);
export const toggleWedgeInside = voiceAware(E.toggleWedgeInside);
export const rangeHasNotes = voiceAware(E.rangeHasNotes);
export const deleteRange = voiceAware(E.deleteRange);
export const transposeRange = voiceAware(E.transposeRange);
export const pitchForLetter = voiceAware(E.pitchForLetter);
export const toggleChordPitch = voiceAware(E.toggleChordPitch);
export const transposeChordHead = voiceAware(E.transposeChordHead);
export const setChordHeadAccidental = voiceAware(E.setChordHeadAccidental);
export const removeChordHead = voiceAware(E.removeChordHead);
export const chordPitchForLetter = voiceAware(E.chordPitchForLetter);
export const setScoreInfo = E.setScoreInfo;
export const setTempoChange = E.setTempoChange;
export const removeTempoChange = E.removeTempoChange;
export const gradualRanges = E.gradualRanges;
export const toggleGradual = E.toggleGradual;
export const setGradualText = E.setGradualText;
export const removeGradual = E.removeGradual;
export const toggleATempo = E.toggleATempo;
export const setBarline = E.setBarline;
export const toggleRepeatStart = E.toggleRepeatStart;
export const toggleRepeatEnd = E.toggleRepeatEnd;
export const endingRanges = E.endingRanges;
export const toggleEnding = E.toggleEnding;
export const toggleJumpMark = E.toggleJumpMark;
export const setJump = E.setJump;
export const toggleMeasureRest = E.toggleMeasureRest;
export const insertMeasure = bothVoices(E.insertMeasure); // 全パートの音の長さを変える関数（声部2も同じように変える）
export const clefAt = E.clefAt;
export const cleanSpanners = E.cleanSpanners;
export const cleanAlternates = E.cleanAlternates;
export const deleteMeasures = bothVoices(E.deleteMeasures); // 全パートの音の長さを変える関数（声部2も同じように変える）
export const timeRangeEnd = E.timeRangeEnd;
export const changeTime = bothVoices(E.changeTime); // 全パートの音の長さを変える関数（声部2も同じように変える）
export const pickupChoices = E.pickupChoices;
export const measureLengthKind = E.measureLengthKind;
export const setMeasureLength = bothVoices(E.setMeasureLength); // 全パートの音の長さを変える関数（声部2も同じように変える）
export const autoLengthKind = E.autoLengthKind;
export const setMeasureLengthAuto = bothVoices(E.setMeasureLengthAuto); // 全パートの音の長さを変える関数（声部2も同じように変える）
export const changeKey = E.changeKey;
export const changeClef = E.changeClef;
export const addPart = E.addPart;
export const movePart = E.movePart;
export const deletePart = E.deletePart;
export const tupletError = voiceAware(T.tupletError);
export const makeTuplet = voiceAware(T.makeTuplet);
export const removeTuplet = voiceAware(T.removeTuplet);
export const tupletResizeError = voiceAware(T.tupletResizeError);
export const resizeInTuplet = voiceAware(T.resizeInTuplet);
export const isShort = B.isShort;
export const autoGroups = B.autoGroups;
export const tupletBeamLengths = B.tupletBeamLengths;
export const applyMarks = B.applyMarks;
export const segmentLengths = B.segmentLengths;
export const measureBeamGroups = B.measureBeamGroups;
export const hasMarks = B.hasMarks;
export const canBeamTogether = voiceAware(B.canBeamTogether);
export const canUnbeam = voiceAware(B.canUnbeam);
export const beamTogether = voiceAware(B.beamTogether);
export const unbeam = voiceAware(B.unbeam);
export const beamXmlValues = B.beamXmlValues;
export const marksFromFile = B.marksFromFile;
export const hasStem = S.hasStem;
export const measureStemDirections = S.measureStemDirections;
export const stemState = voiceAware(S.stemState);
export const canChangeStem = voiceAware(S.canChangeStem);
export const setStem = voiceAware(S.setStem);
export const stemsFromFile = S.stemsFromFile;
export const expandToTuplets = voiceAware(C.expandToTuplets);
export const copyNotes = voiceAware(C.copyNotes);
export const splitTicks = C.splitTicks;
export const plainNote = C.plainNote;
export const pasteNotes = voiceAware(C.pasteNotes);
export const isPizzAt = voiceAware(isPizzAtOriginal); // 鍵盤で鳴らすときのピチカートの判定（声部2は声部2の中で調べる）
export const reflowTime = guardNoVoice2(reflowTimeOriginal, "声部2がある小節は、入りきらない音を後ろへ流し直せません（先に声部2を削除してください）"); // 声部2は流し直せない
