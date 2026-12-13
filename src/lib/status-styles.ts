// System screens must work without the main layout or its fonts.
export const statusStyles = `
@font-face{font-family:"Exo 2";src:url("/fonts/exo-2-numbers.woff2") format("woff2");font-weight:100 900;font-display:swap;unicode-range:U+0030-0039}
@font-face{font-family:RivalryHeading;src:url("/fonts/og/barlow-condensed-800-italic.woff") format("woff");font-style:italic;font-weight:800;font-display:swap}
.rivalry-status{--status-text:var(--text,#f6f8fc);--status-muted:var(--muted,#9ca9be);--status-line:var(--border,#2a313d);color:var(--status-text);font-family:"Exo 2",var(--font-body,Arial),sans-serif;max-width:var(--page-max-width,1280px);margin:0 auto;padding:64px var(--page-gutter,32px) 72px;box-sizing:border-box}
.rivalry-status *{box-sizing:border-box}
.rivalry-status-header{max-width:var(--page-max-width,1280px);margin:auto;padding:28px var(--page-gutter,32px);border-bottom:1px solid #2a313d;font:italic 800 22px "Exo 2",var(--font-headline,RivalryHeading),sans-serif;letter-spacing:-.7px}
.rivalry-status-header a{color:inherit;text-decoration:none;display:inline-flex;gap:12px;align-items:center}
.rivalry-status-header img{display:block;width:38px;height:38px;border-radius:0;background:none;opacity:1;filter:none}
.rivalry-status-layout{display:grid;grid-template-columns:1.2fr 1fr;gap:64px;align-items:center;min-height:340px}
.rivalry-status-kicker{display:block;font-size:11px;letter-spacing:2px;font-weight:700;color:var(--status-muted)}
.rivalry-status h1{font-family:"Exo 2",var(--font-headline,RivalryHeading),sans-serif;font-style:italic;text-transform:uppercase;font-size:clamp(36px,5vw,64px);font-weight:800;letter-spacing:-.025em;line-height:1.08;margin:23px 0}
.rivalry-status p{font-size:14px;line-height:1.8;max-width:490px;margin:0;color:var(--status-muted)}
.rivalry-status-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
:where(.rivalry-status-actions) :is(a,button){display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:46px;padding:12px 18px;border:1px solid #354152;background:#1c2430;color:var(--status-text);box-shadow:inset 0 1px 0 #ffffff09,0 2px 3px #0002;text-decoration:none;font:600 13px "Exo 2",var(--font-body,Arial),sans-serif;cursor:pointer;border-radius:10px}
.rivalry-status-actions .action-button{border-radius:var(--pill-radius,100px);min-height:44px}
.rivalry-status-actions svg{color:#d1fe17}
:where(.rivalry-status-actions) :is(a,button):hover{border-color:#516077;background:#252f3e}
.rivalry-status-actions .rivalry-status-secondary{background:transparent;color:var(--status-text);border-color:var(--status-line)}
.rivalry-status a:focus-visible,.rivalry-status button:focus-visible,.rivalry-status-header a:focus-visible{outline:2px solid #d1fe17;outline-offset:4px}
.rivalry-status-pitch{aspect-ratio:2;position:relative;border-radius:14px;display:grid;place-items:center;overflow:hidden;container-type:inline-size;background:radial-gradient(ellipse 38% 80% at 10% 50%,#00dcd429,transparent),radial-gradient(ellipse 38% 80% at 90% 50%,#ff256729,transparent),#0d131e}
.rivalry-status-pitch:before,.rivalry-status-pitch:after{content:'';position:absolute;inset:0 auto 0 2%;width:28%;background:url('/_next/image?url=%2Fimages%2Fbrand%2Frivalry-duo.png&w=640&q=85') left center/200% auto no-repeat}
.rivalry-status-pitch:after{left:auto;right:2%;background-position:right center}
.rivalry-status-pitch span{font:italic 800 19cqw/1 "Exo 2",var(--font-headline,RivalryHeading),sans-serif;letter-spacing:-.04em;color:#f6f8fc;z-index:1}
.rivalry-status-links{display:flex;flex-wrap:wrap;gap:14px 28px;margin-top:48px;border-top:1px solid var(--status-line);padding-top:22px;font-size:12px;color:var(--status-muted)}
.rivalry-status-links a{color:var(--status-text);text-underline-offset:4px}
.rivalry-status-standalone{--text:#f6f8fc;--muted:#9ca9be;--border:#2a313d;--accent:#d1fe17;margin:0;background:#0a0d12;color:var(--text);min-height:100vh;color-scheme:dark}
.rivalry-status-standalone .rivalry-status-header{border-color:var(--border,#2a313d)}
footer.rivalry-status{padding-top:0}
footer.rivalry-status .rivalry-status-links{margin-top:0}
@media(max-width:650px){.rivalry-status{padding:36px var(--page-gutter,20px) 48px}.rivalry-status-header{padding:22px 20px}.rivalry-status-layout{grid-template-columns:1fr;gap:32px}.rivalry-status-pitch{aspect-ratio:2.2;grid-row:1}.rivalry-status h1{letter-spacing:-1px}.rivalry-status p{font-size:14px}.rivalry-status-links{margin-top:32px}}
`;
