export function Footer() {
  return (
    <footer className="site-footer">
      <p>
        Movie data and posters from{" "}
        <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a>.
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </p>
      <p>
        Game data from{" "}
        <a href="https://rawg.io/" target="_blank" rel="noreferrer">RAWG</a>. Book data from{" "}
        <a href="https://openlibrary.org/" target="_blank" rel="noreferrer">Open Library</a>. Nutrition data from{" "}
        <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noreferrer">USDA FoodData Central</a>.
      </p>
    </footer>
  );
}
