import Link from "@/components/public-link";

export function ArtworkCredits() {
  return (
    <div className="prose panel">
      <h2>Player illustrations</h2>
      <p>
        We created the teal <Link href="/players/messi">Lionel Messi</Link> and pink{" "}
        <Link href="/players/ronaldo">Cristiano Ronaldo</Link> portraits for The Rivalry with OpenAI ImageGen.
        The same illustrations appear in comparisons, player profiles and graphics shared from the site.
      </p>
      <h2>Typography and icons</h2>
      <p>
        We use Plus Jakarta Sans for body text, Barlow Condensed for headlines and Exo 2 for numbers.
        Roboto Condensed appears in labels, and Inter appears in share images.
        We host these fonts locally under the SIL Open Font License. Lucide provides the
        interface icons under the ISC license. The social sharing icons come from{" "}
        <a href="https://fontawesome.com/license/free">Font Awesome Free</a> by Fonticons, Inc., under{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
      </p>
      <h2>Earlier editions</h2>
      <p>
        Older graphics featuring photography by Bryan Berlin / WikiPortraits retain their original attribution
        and CC BY-SA 4.0 terms. The <a href="/images/players/licenses.json">archived credits</a> identify the
        original sources and crop authors.
      </p>
    </div>
  );
}
