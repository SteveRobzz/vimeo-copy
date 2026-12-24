/**
 * Append the stream token to every file an HLS playlist points at.
 *
 * Players resolve relative URLs without the parent's query string, so a token on
 * the master playlist would be lost on the next request. hls.js can be patched to
 * add it back, but Safari's built-in player can't. Rewriting here covers both.
 */
export function tokenizePlaylist(playlist: string, token: string): string {
  return playlist
    .split("\n")
    .map((line) => {
      const uri = line.trim();
      if (!uri || uri.startsWith("#")) return line;
      return `${uri}${uri.includes("?") ? "&" : "?"}t=${token}`;
    })
    .join("\n");
}
