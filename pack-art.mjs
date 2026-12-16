// Celery card artwork, adapted from the project renderer. See LICENSE.
const skins=[
  ".b{fill:#fff0dd}.o{fill:#714129}.s{fill:#dc9556}.h{fill:#ffe1a8}.l{fill:#c67a3d}.v{fill:#98522e}",
  ".b{fill:#edf2fa}.o{fill:#465369}.s{fill:#bfcbd9}.h{fill:#f8fcff}.l{fill:#99aabd}.v{fill:#687c94}",
  ".b{fill:#fff6cf}.o{fill:#79551d}.s{fill:#f5c948}.h{fill:#fff4a4}.l{fill:#dfac28}.v{fill:#ad781b}",
  ".b{fill:#e5fbf5}.o{fill:#376b70}.s{fill:#c9eee7}.h{fill:#f7fffc}.l{fill:#a5d7d6}.v{fill:#659eaa}",
  ".b{fill:#efedff}.o{fill:#54517f}.s{fill:#b9b7f4}.h{fill:#edfaff}.l{fill:#9aa7ed}.v{fill:#727fc3}"
]
const base="</style><path class=\"b\" d=\"M0 0h32v32H0z\"/><path fill=\"#fff\" opacity=\".7\" d=\"M2 15h3v1H2zm1-1h1v3H3zm24 6h3v1h-3zm1-1h1v3h-1z\"/><path class=\"o\" opacity=\".12\" d=\"M8 29h16v1H8z\"/><path class=\"o\" d=\"M10 11h12v15h-2v2h-8v-2h-2z\"/><path class=\"s\" d=\"M11 11h10v14h-2v2h-6v-2h-2z\"/><path class=\"h\" d=\"M13 12h2v13h-2zm4 0h2v14h-2z\"/><path class=\"v\" d=\"M4 6h4V4h4V3h3v4h2V3h4v2h4v2h3v4h-3v3h-6v-2h-6v2H7v-3H4z\"/><path class=\"l\" d=\"M5 7h4V5h3V4h2v5h-2v3H8v-2H5zm13-3h2v2h4v2h3v2h-3v3h-4v-3h-2z\"/><path class=\"h\" d=\"M9 6h2v2H9zm11 1h3v1h-3z\"/><path fill=\"#263449\" d=\"M12 17h2v2h-2zm6 0h2v2h-2zm-4 4h4v1h-4zm1 1h2v1h-2z\"/><path fill=\"#ed9d98\" d=\"M11 20h2v1h-2zm8 0h2v1h-2z\"/>"
const hats=[
  "<path class=\"v\" d=\"M10 24h12v2H10zm3 2h2v3h-2zm4 0h2v3h-2z\"/><path class=\"h\" d=\"M14 24h4v2h-4z\"/>",
  "<path fill=\"#263449\" d=\"M9 16h14v1H9zm1 1h5v3h-5zm7 0h5v3h-5zm-2 0h2v1h-2z\"/><path fill=\"#baf4ff\" d=\"M11 17h2v1h-2zm7 0h2v1h-2z\"/><path class=\"v\" d=\"M10 24h12v2H10zm9 2h3v2h-3z\"/>",
  "<path class=\"o\" d=\"M10 16h5v4h-5zm7 0h5v4h-5zm-2 1h2v1h-2zM7 23h7v1h4v-1h7v6h-7v1h-4v-1H7z\"/><path class=\"h\" d=\"M11 17h3v2h-3zm7 0h3v2h-3zM8 24h5v1h2v3h-2v-1H8zm11 0h5v3h-5v1h-2v-3h2z\"/><path fill=\"#263449\" d=\"M12 17h1v2h-1zm7 0h1v2h-1z\"/><path class=\"s\" d=\"M15 25h2v4h-2z\"/>",
  "<path class=\"h\" d=\"M9 2h14v1H9zM7 3h2v2H7zm16 0h2v2h-2zM6 5h1v18H6zm19 0h1v18h-1zM7 23h2v2H7zm16 0h2v2h-2zM9 25h14v1H9z\"/><path class=\"v\" d=\"M4 14h3v7H4zm21 0h3v7h-3zM11 25h10v3H11z\"/><path fill=\"#8cecff\" d=\"M7 7h1v5H7zm17 0h1v3h-1zM12 26h3v1h-3z\"/><path fill=\"#fa9b89\" d=\"M18 26h2v1h-2z\"/>",
  "<path class=\"o\" d=\"M11 2h9v1h3v5h-2v3H11V8H9V3h2z\"/><path fill=\"#fffdf5\" d=\"M12 3h7v1h3v3h-2v3h-8V7h-2V4h2zM12 23h8v4h-8z\"/><path class=\"s\" d=\"M12 8h8v1h-8zm2 16h4v1h-4z\"/><path fill=\"#a86839\" d=\"M25 17h3v4h-1v7h-1v-7h-1z\"/>",
  "<path fill=\"#263449\" d=\"M8 13h16v3H8zm2 7h12v4H10zM24 14h3v2h-3zm2 2h3v2h-3zm-2 0h2v3h-2z\"/><path class=\"h\" d=\"M14 13h4v3h-4z\"/><path class=\"v\" d=\"M15 14h2v1h-2zm-3 7h8v1h-8z\"/>",
  "<path class=\"o\" d=\"M10 2h3v2h2V1h3v3h2V2h3v8H10z\"/><path class=\"s\" d=\"M11 3h1v2h4V2h1v3h4V3h1v6H11z\"/><path class=\"h\" d=\"M11 7h11v1H11z\"/><path fill=\"#e977a3\" d=\"M15 6h3v2h-3z\"/><path fill=\"#fffdf5\" d=\"M10 24h4v1h4v-1h4v2h-4v1h-4v-1h-4z\"/>",
  "<path class=\"o\" d=\"M15 1h3v3h2v3h2v3h2v2H8v-2h3V7h2V4h2z\"/><path class=\"v\" d=\"M16 2h1v3h2v3h2v2h-9V8h2V5h2z\"/><path class=\"h\" d=\"M9 10h14v1H9zm7-4h2v2h-2z\"/><path class=\"o\" d=\"M26 19h1v9h-1z\"/><path fill=\"#9defff\" d=\"M25 14h3v2h2v3h-2v2h-3v-2h-2v-3h2z\"/><path fill=\"#fff\" d=\"M26 16h1v3h-1zm-1 1h3v1h-3z\"/>"
]
export function picture(quality,position){
  const art="<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" shape-rendering=\"crispEdges\"><style>"+skins[quality]+base+hats[position]+"</svg>"
  return "data:image/svg+xml,"+encodeURIComponent(art)
}
