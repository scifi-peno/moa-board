// Microsoft Clarity 방문자 분석. 실제 주소에서만 켜서 내 컴퓨터에서 시험한 기록은 섞이지 않는다.
// 카드·보드·이메일처럼 사람이 쓴 내용은 HTML의 data-clarity-mask="true"로 가린다.
if (location.hostname === "moa.scifi-peno.com") {
  window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
  const tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://www.clarity.ms/tag/zvf97bmv8v";
  document.head.append(tag);
}
