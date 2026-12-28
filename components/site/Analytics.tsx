/** The Google Analytics property all of zeikar.dev shares. Off anywhere else: dev, previews, forks. */
const SNIPPET = `
if (location.hostname === "zeikar.dev") {
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=G-TL9N5ZKRN2";
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date());
  var config = {};
  try { if (localStorage.getItem("ga_internal") === "1") config.traffic_type = "internal"; } catch (e) {}
  gtag("config", "G-TL9N5ZKRN2", config);
}
`;

export function Analytics() {
  return <script dangerouslySetInnerHTML={{ __html: SNIPPET }} />;
}
