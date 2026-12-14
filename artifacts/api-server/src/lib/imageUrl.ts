/** A cover image link: a full http(s) URL, or a path on this site such as "/course-covers/x.jpg" (not "//host"). */
export function isValidImageUrl(v: string): boolean {
  return v.length <= 2000 && !/\s/.test(v) && /^(https?:\/\/|\/(?!\/))/i.test(v);
}
