import { test } from "node:test";
import assert from "node:assert/strict";
import { localTitle, localKeyword, translatedTags, translateRemainder } from "../app/content-locales.mjs";
import { matchesVideoQuery } from "../app/search.ts";

test("original titles and artist identifiers stay unchanged", () => {
  const raw = "장원영 뮤직뱅크 출근길";
  assert.equal(localTitle(raw,"ko"),raw);
  assert.equal(localTitle(raw,"en"),"Wonyoung Music Bank Arrival");
  assert.equal(localTitle(raw,"ja"),"ウォニョン ミュージックバンク 出勤風景");
  const quoted = "레이저 '해야' https://example.org/#아이브 @IVE";
  assert.equal(localTitle(quoted,"en"),quoted);
  assert.equal(localKeyword("가을 · Pre-Debut","ja"),"ガウル · デビュー前");
  assert.equal(localKeyword("키키팡팡","en"),"KiiiKiii Pang Pang");
});

test("live titles preserve dates, emojis, and attribution", () => {
  const live = "261224 메리크리스마스❤️ || 가을 Berriz Live";
  assert.equal(localTitle(live,"en",true),"261224 Merry Christmas❤️ || Gaeul Berriz Live");
  assert.equal(localTitle("연습실 라이브".normalize("NFD"),"ja",true),"練習室ライブ");
  assert.equal(localTitle("오늘 저녁은 리즈랑 치킨먹자🍗","en",true),"Let’s have chicken with Liz tonight🍗");
});

test("deduplicate localized chips while keeping original tags", () => {
  const raw = Object.freeze(["#아이브","#IVE","#장원영","#뮤직뱅크","#미등록"]);
  assert.deepEqual(translatedTags(raw,"en").map(t=>t.text),["#IVE","#Wonyoung","#MusicBank","#미등록"]);
  assert.deepEqual(translatedTags(raw,"ja").map(t=>t.text),["#アイヴ","#ウォニョン","#ミュージックバンク","#미등록"]);
  assert.deepEqual(translatedTags(raw,"ko").map(t=>t.text),raw);
});

test("three languages, hashtag queries and short member forms agree", () => {
  const record = Object.freeze({title:"장원영 뮤직뱅크 출근길",member:"장원영",group:"IVE",video_id:"sample"});
  for (const query of ["#원영","Wonyoung","Jang Wonyoung","チャン・ウォニョン","ウォニョン","뮤직뱅크","Music Bank","ミュージックバンク","#Arrival","出勤風景"])
    assert.equal(matchesVideoQuery(record,query),true,query);
  assert.equal(matchesVideoQuery({title:"이솔",member:"이솔",group:"KiiiKiii"},"イソ"),false);
  assert.equal(matchesVideoQuery({title:"이솔",member:"이솔",group:"KiiiKiii"},"イソル"),true);
});

test("only unresolved Korean prose goes to the local translator",async()=>{
  const seen = [];
  const text = await translateRemainder("IVE '해야' 반가워 💕 #IVE 240101", async word => {seen.push(word);return "Hello";});
  assert.deepEqual(seen,["반가워"]);
  assert.equal(text,"IVE '해야' Hello 💕 #IVE 240101");
});
