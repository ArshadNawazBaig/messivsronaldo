// This line stays with the illustration when the image is downloaded.
export function renderArtworkCredit(color: string, { compact = false, bottom = 10 } = {}) {
  return (
    <div
      style={{
        display: "flex",
        position: "absolute",
        bottom,
        left: compact ? 46 : 56,
        color,
        fontFamily: "Inter",
        fontWeight: 400,
        fontSize: compact ? 11 : 13,
      }}
    >
      Illustrations by The Rivalry with OpenAI ImageGen · messivsronaldo17.com/credits
    </div>
  );
}
