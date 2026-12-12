// System screens must work without the main layout or its fonts.
const standaloneDarkColors = "--status-bg:#0a0d12;--text:#f6f8fc;--muted:#9ca9be;--border:#2a313d;--accent:#d1fe17;--status-button-text:#0a0d12;color-scheme:dark";
export const statusStyles = `
.rivalry-status{--status-text:var(--text,#141924);--status-muted:var(--muted,#4f6073);--status-line:var(--border,#d6dde5);color:var(--status-text);font-family:var(--font-inter,Arial),sans-serif;max-width:var(--page-max-width,1280px);margin:0 auto;padding:64px var(--page-gutter,32px) 72px;box-sizing:border-box}
.rivalry-status *{box-sizing:border-box}
.rivalry-status-header{max-width:var(--page-max-width,1280px);margin:auto;padding:28px var(--page-gutter,32px);border-bottom:1px solid #d6dde5;font:italic 800 22px var(--font-headline,Arial),sans-serif;letter-spacing:-.7px}
.rivalry-status-header a{color:inherit;text-decoration:none;display:inline-flex;gap:12px;align-items:center}
.rivalry-status-header img{display:block;width:38px;height:38px;border-radius:0;background:none;opacity:1;filter:none}
.rivalry-status-layout{display:grid;grid-template-columns:1.2fr 1fr;gap:64px;align-items:center;min-height:340px}
.rivalry-status-kicker{display:block;font-size:11px;letter-spacing:2px;font-weight:700;color:var(--status-muted)}
.rivalry-status h1{font-family:var(--font-headline,Arial),sans-serif;font-style:italic;text-transform:uppercase;font-size:clamp(36px,5vw,64px);font-weight:800;letter-spacing:-.025em;line-height:1.08;margin:23px 0}
.rivalry-status p{font-size:14px;line-height:1.8;max-width:490px;margin:0;color:var(--status-muted)}
.rivalry-status-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.rivalry-status-actions a,.rivalry-status-actions button{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:46px;padding:12px 18px;border:1px solid #d1fe17;background:#d1fe17;color:#0a0d12;text-decoration:none;font:600 13px var(--font-inter,Arial),sans-serif;cursor:pointer;border-radius:9px}
.rivalry-status-actions .rivalry-status-secondary{background:transparent;color:var(--status-text);border-color:var(--status-line)}
.rivalry-status a:focus-visible,.rivalry-status button:focus-visible,.rivalry-status-header a:focus-visible{outline:3px solid #008b88;outline-offset:4px}
.rivalry-status-pitch{aspect-ratio:2;position:relative;border-radius:14px;display:grid;place-items:center;overflow:hidden;container-type:inline-size;background:radial-gradient(ellipse 38% 80% at 10% 50%,#00dcd429,transparent),radial-gradient(ellipse 38% 80% at 90% 50%,#ff256729,transparent),#0d131e}
.rivalry-status-pitch:before,.rivalry-status-pitch:after{content:'';position:absolute;inset:0 auto 0 2%;width:28%;background:url('/images/brand/rivalry-duo.png') left center/200% auto no-repeat}
.rivalry-status-pitch:after{left:auto;right:2%;background-position:right center}
.rivalry-status-pitch span{font:italic 800 19cqw/1 var(--font-headline,Arial),sans-serif;letter-spacing:-.04em;color:#f6f8fc;z-index:1}
.rivalry-status-links{display:flex;flex-wrap:wrap;gap:14px 28px;margin-top:48px;border-top:1px solid var(--status-line);padding-top:22px;font-size:12px;color:var(--status-muted)}
.rivalry-status-links a{color:var(--status-text);text-underline-offset:4px}
.rivalry-status-standalone{margin:0;background:var(--status-bg,#fff);color:var(--text,#141924);min-height:100vh;color-scheme:light}
.rivalry-status-standalone .rivalry-status-header{border-color:var(--border,#d6dde5)}
.rivalry-status-standalone .rivalry-status-actions :is(a,button){color:var(--status-button-text,#0a0d12)}
.rivalry-status-standalone .rivalry-status-actions .rivalry-status-secondary{color:var(--status-text)}
[data-theme=dark] .rivalry-status-standalone{${standaloneDarkColors}}
@media(prefers-color-scheme:dark){html:not([data-theme]) .rivalry-status-standalone{${standaloneDarkColors}}}
[data-theme=dark] .rivalry-status-actions a,[data-theme=dark] .rivalry-status-actions button{color:#0a0d12}
[data-theme=dark] .rivalry-status-actions .rivalry-status-secondary{color:var(--status-text)}
@media(max-width:650px){.rivalry-status{padding:36px var(--page-gutter,20px) 48px}.rivalry-status-header{padding:22px 20px}.rivalry-status-layout{grid-template-columns:1fr;gap:32px}.rivalry-status-pitch{aspect-ratio:2.2;grid-row:1}.rivalry-status h1{letter-spacing:-1px}.rivalry-status p{font-size:14px}.rivalry-status-links{margin-top:32px}}
`;
