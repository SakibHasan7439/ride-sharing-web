/** Public origin used for canonical URLs, Open Graph and the sitemap (optional). */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") || undefined;

export const siteName = "Jatriya";
export const siteDescription =
  "Jatriya connects Dhaka commuters with drivers already making the same trip. Request a ride or join a weekly ride package with a fixed price.";
