import { createFileRoute, redirect } from "@tanstack/react-router";

// Old/shared short shop links (/s/<shop>) open the real shop page.
export const Route = createFileRoute("/s/$slug")({
  loader: async ({ params }) => {
    throw redirect({ to: "/store/$slug", params: { slug: params.slug }, replace: true });
  },
});
