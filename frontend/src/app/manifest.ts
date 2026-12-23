import type { MetadataRoute } from "next";
import { app } from "@/lib/config";

/** Lets phones and computers install the site as an app with its own icon and window. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: app.name,
    short_name: "Tasks",
    description: app.description,
    start_url: "/tasks",
    display: "standalone",
    background_color: "#fbf8f4",
    theme_color: "#fbf8f4",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Papers", url: "/papers" }, { name: "Focus", url: "/focus" }],
  };
}
